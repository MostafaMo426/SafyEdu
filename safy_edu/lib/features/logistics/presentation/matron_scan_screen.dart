import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';
import '../../../core/di/injection.dart';
import '../../../core/theme/app_theme.dart';
import '../data/nfc_service.dart';

/// Bus Matron NFC Boarding Scanner Screen
/// Utilizes NfcService to scan student physical NFC cards (Mifare Classic / NTAG215)
/// and trigger the backend Phase 2 boarding engine (POST /api/v1/logistics/board).
class MatronScanScreen extends StatefulWidget {
  final String busId;
  final String routeName;

  const MatronScanScreen({
    super.key,
    this.busId = 'bus-route-004-cairo',
    this.routeName = 'حافلة رقم ٤ — التجمع الخامس',
  });

  @override
  State<MatronScanScreen> createState() => _MatronScanScreenState();
}

class _MatronScanScreenState extends State<MatronScanScreen> {
  final NfcService _nfcService = getIt<NfcService>();

  bool _isScanning = false;
  bool _nfcSupported = true;
  BoardingResult? _lastResult;
  String? _errorMessage;

  // Real-time bus GPS coordinates simulation for Cairo
  final double _lat = 30.0131;
  final double _lng = 31.4913;

  @override
  void initState() {
    super.initState();
    _checkHardwareAndStart();
  }

  Future<void> _checkHardwareAndStart() async {
    final available = await _nfcService.isNfcAvailable();
    if (!mounted) return;
    setState(() {
      _nfcSupported = available;
    });

    if (available) {
      _toggleScanning();
    }
  }

  Future<void> _toggleScanning() async {
    if (_isScanning) {
      await _nfcService.stopScanner();
      setState(() => _isScanning = false);
    } else {
      setState(() {
        _isScanning = true;
        _errorMessage = null;
      });

      await _nfcService.startBoardingScanner(
        busId: widget.busId,
        currentLatitude: _lat,
        currentLongitude: _lng,
        onBoardingSuccess: (result) {
          if (!mounted) return;
          setState(() {
            _lastResult = result;
            _errorMessage = null;
          });
        },
        onError: (err) {
          if (!mounted) return;
          setState(() {
            _errorMessage = err;
          });
        },
      );
    }
  }

  @override
  void dispose() {
    _nfcService.stopScanner();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppTheme.background,
      appBar: AppBar(
        title: Text(
          'تسجيل صعود الطلاب (NFC)',
          style: GoogleFonts.cairo(
            fontSize: 17,
            fontWeight: FontWeight.w700,
          ),
        ),
      ),
      body: Padding(
        padding: const EdgeInsetsDirectional.all(20.0),
        child: Column(
          children: [
            // Bus Route Info Card
            Container(
              padding: const EdgeInsetsDirectional.all(16),
              decoration: BoxDecoration(
                color: AppTheme.surface,
                borderRadius: BorderRadius.circular(16),
                border: Border.all(color: AppTheme.border),
              ),
              child: Row(
                children: [
                  const CircleAvatar(
                    radius: 22,
                    backgroundColor: Color(0xFFEFF6FF),
                    child: Icon(
                      Icons.directions_bus,
                      color: AppTheme.statusInfo,
                    ),
                  ),
                  const SizedBox(width: 14),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          widget.routeName,
                          style: GoogleFonts.cairo(
                            fontSize: 14.5,
                            fontWeight: FontWeight.w700,
                            color: AppTheme.textPrimary,
                          ),
                        ),
                        Text(
                          'معرف الرحلة: ${widget.busId}',
                          style: GoogleFonts.inter(
                            fontSize: 11,
                            color: AppTheme.textMuted,
                          ),
                        ),
                      ],
                    ),
                  ),
                ],
              ),
            ),

            const SizedBox(height: 32),

            // NFC Tap Target Pulse Graphic
            Expanded(
              child: Center(
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    AnimatedContainer(
                      duration: const Duration(milliseconds: 300),
                      width: 150,
                      height: 150,
                      decoration: BoxDecoration(
                        shape: BoxShape.circle,
                        color: _isScanning
                            ? AppTheme.accentGreen.withValues(alpha: 0.1)
                            : AppTheme.borderSubtle,
                        border: Border.all(
                          color: _isScanning
                              ? AppTheme.accentGreen
                              : AppTheme.border,
                          width: 3,
                        ),
                      ),
                      child: Icon(
                        Icons.contactless,
                        size: 72,
                        color: _isScanning
                            ? AppTheme.accentGreen
                            : AppTheme.textMuted,
                      ),
                    ),
                    const SizedBox(height: 24),
                    Text(
                      _isScanning
                          ? 'قرب بطاقة الطالب من ظهر الهاتف'
                          : 'الماسح الضوئي متوقف',
                      style: GoogleFonts.cairo(
                        fontSize: 16,
                        fontWeight: FontWeight.w700,
                        color: AppTheme.textPrimary,
                      ),
                    ),
                    const SizedBox(height: 6),
                    Text(
                      'يدعم بطاقات Mifare Classic و NTAG215',
                      style: GoogleFonts.cairo(
                        fontSize: 12.5,
                        color: AppTheme.textSecondary,
                      ),
                    ),
                  ],
                ),
              ),
            ),

            // Status feedback banner
            if (_lastResult != null) ...[
              _buildResultBanner(_lastResult!),
              const SizedBox(height: 16),
            ] else if (_errorMessage != null) ...[
              Container(
                width: double.infinity,
                padding: const EdgeInsetsDirectional.all(14),
                decoration: BoxDecoration(
                  color: const Color(0xFFFEF2F2),
                  borderRadius: BorderRadius.circular(12),
                  border: Border.all(color: AppTheme.statusDanger),
                ),
                child: Text(
                  _errorMessage!,
                  style: GoogleFonts.cairo(
                    fontSize: 13,
                    fontWeight: FontWeight.w600,
                    color: AppTheme.statusDanger,
                  ),
                ),
              ),
              const SizedBox(height: 16),
            ],

            // Scanner Control Button
            SizedBox(
              width: double.infinity,
              height: 52,
              child: ElevatedButton.icon(
                onPressed: _nfcSupported ? _toggleScanning : null,
                icon: Icon(_isScanning ? Icons.stop : Icons.play_arrow),
                label: Text(
                  _isScanning ? 'إيقاف المسح' : 'تشغيل المسح التلقائي',
                  style: GoogleFonts.cairo(
                    fontSize: 15,
                    fontWeight: FontWeight.w700,
                  ),
                ),
                style: ElevatedButton.styleFrom(
                  backgroundColor: _isScanning
                      ? AppTheme.statusDanger
                      : AppTheme.primaryDark,
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildResultBanner(BoardingResult result) {
    Color bg;
    Color fg;
    IconData icon;

    switch (result.status) {
      case BoardingActionStatus.boardedPickup:
      case BoardingActionStatus.boardedDropoff:
        bg = AppTheme.emeraldBg;
        fg = AppTheme.statusSuccess;
        icon = Icons.check_circle;
        break;
      case BoardingActionStatus.alreadyBoarded:
        bg = const Color(0xFFFEF3C7);
        fg = AppTheme.statusWarning;
        icon = Icons.info;
        break;
      case BoardingActionStatus.wrongBus:
      case BoardingActionStatus.unrecognizedTag:
      case BoardingActionStatus.error:
        bg = const Color(0xFFFEF2F2);
        fg = AppTheme.statusDanger;
        icon = Icons.cancel;
        break;
    }

    return Container(
      width: double.infinity,
      padding: const EdgeInsetsDirectional.all(14),
      decoration: BoxDecoration(
        color: bg,
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: fg.withValues(alpha: 0.4)),
      ),
      child: Row(
        children: [
          Icon(icon, color: fg, size: 24),
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  result.studentName ?? 'طالب مسجل',
                  style: GoogleFonts.cairo(
                    fontSize: 14,
                    fontWeight: FontWeight.w700,
                    color: fg,
                  ),
                ),
                Text(
                  result.message,
                  style: GoogleFonts.cairo(
                    fontSize: 12,
                    color: AppTheme.textSecondary,
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}
