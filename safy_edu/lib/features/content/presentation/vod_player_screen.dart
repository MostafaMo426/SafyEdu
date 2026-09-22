import 'dart:async';
import 'package:chewie/chewie.dart';
import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:video_player/video_player.dart';
import '../../../core/di/injection.dart';
import '../../../core/theme/app_theme.dart';
import '../../auth/data/auth_repository.dart';

/// Encrypted HLS Video Lecture Player with dynamic forensic watermark overlay
/// Injects JWT Authorization headers to allow backend AES-128 key retrieval
class VodPlayerScreen extends StatefulWidget {
  final String videoId;
  final String title;
  final String subject;
  final String teacherName;
  final String streamUrl;
  final String studentName;
  final String studentCode;

  const VodPlayerScreen({
    super.key,
    required this.videoId,
    required this.title,
    required this.subject,
    required this.teacherName,
    this.streamUrl = 'https://flutter.github.io/assets-for-api-docs/assets/videos/butterfly.mp4',
    this.studentName = 'عمر بركات',
    this.studentCode = 'CBS-2024-0042',
  });

  @override
  State<VodPlayerScreen> createState() => _VodPlayerScreenState();
}

class _VodPlayerScreenState extends State<VodPlayerScreen> {
  VideoPlayerController? _videoPlayerController;
  ChewieController? _chewieController;
  bool _isLoading = true;
  String? _errorMessage;

  // Forensic Watermark Animation Parameters
  double _watermarkX = 0.2;
  double _watermarkY = 0.3;
  Timer? _watermarkTimer;

  @override
  void initState() {
    super.initState();
    _initializePlayer();
    _startWatermarkJitter();
  }

  Future<void> _initializePlayer() async {
    try {
      final authRepo = getIt<AuthRepository>();
      final token = await authRepo.getAccessToken();
      final tenantId = await authRepo.getTenantId() ?? 'tenant_cairo_british';

      // Crucial Security Step: Pass JWT headers for HLS .m3u8 & AES key requests
      final headers = <String, String>{
        if (token != null && token.isNotEmpty) 'Authorization': 'Bearer $token',
        'x-tenant-id': tenantId,
      };

      _videoPlayerController = VideoPlayerController.networkUrl(
        Uri.parse(widget.streamUrl),
        httpHeaders: headers,
      );

      await _videoPlayerController!.initialize();

      _chewieController = ChewieController(
        videoPlayerController: _videoPlayerController!,
        autoPlay: true,
        looping: false,
        aspectRatio: _videoPlayerController!.value.aspectRatio > 0
            ? _videoPlayerController!.value.aspectRatio
            : 16 / 9,
        materialProgressColors: ChewieProgressColors(
          playedColor: AppTheme.accentGreen,
          handleColor: AppTheme.accentGreen,
          backgroundColor: AppTheme.border,
          bufferedColor: AppTheme.emeraldBg,
        ),
        errorBuilder: (context, errorMessage) {
          return Center(
            child: Padding(
              padding: const EdgeInsets.all(16.0),
              child: Column(
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  const Icon(
                    Icons.error_outline_rounded,
                    color: AppTheme.statusDanger,
                    size: 42,
                  ),
                  const SizedBox(height: 10),
                  Text(
                    'تعذر تشغيل الفيديو المشفر (AES-128)',
                    style: GoogleFonts.cairo(
                      color: Colors.white,
                      fontSize: 14,
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                  Text(
                    errorMessage,
                    style: GoogleFonts.inter(
                      color: Colors.white70,
                      fontSize: 11,
                    ),
                  ),
                ],
              ),
            ),
          );
        },
      );

      if (mounted) {
        setState(() {
          _isLoading = false;
        });
      }
    } catch (e) {
      if (mounted) {
        setState(() {
          _isLoading = false;
          _errorMessage =
              'فشل تحميل البث المشفر. يرجى التحقق من اتصال الإنترنت وصلاحيات الطالب.';
        });
      }
    }
  }

  void _startWatermarkJitter() {
    // Drifts watermark every 6 seconds to prevent static camera recording
    _watermarkTimer = Timer.periodic(const Duration(seconds: 6), (_) {
      if (!mounted) return;
      setState(() {
        _watermarkX = (_watermarkX + 0.25) % 0.8;
        _watermarkY = (_watermarkY + 0.3) % 0.7;
      });
    });
  }

  @override
  void dispose() {
    _watermarkTimer?.cancel();
    _chewieController?.dispose();
    _videoPlayerController?.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return Directionality(
      textDirection: TextDirection.rtl,
      child: Scaffold(
        backgroundColor: AppTheme.primaryDark,
        appBar: AppBar(
          backgroundColor: AppTheme.primaryDark,
          foregroundColor: Colors.white,
          elevation: 0,
          title: Text(
            widget.title,
            style: GoogleFonts.cairo(
              fontSize: 16,
              fontWeight: FontWeight.w700,
              color: Colors.white,
            ),
          ),
          leading: IconButton(
            icon: const Icon(Icons.arrow_back_rounded, color: Colors.white),
            onPressed: () => Navigator.of(context).pop(),
          ),
          actions: [
            Container(
              margin: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
              padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
              decoration: BoxDecoration(
                color: AppTheme.accentGreen.withValues(alpha: 0.2),
                borderRadius: BorderRadius.circular(8),
                border: Border.all(
                  color: AppTheme.accentGreen.withValues(alpha: 0.4),
                ),
              ),
              child: Row(
                children: [
                  const Icon(
                    Icons.lock_outline_rounded,
                    color: AppTheme.accentGreen,
                    size: 14,
                  ),
                  const SizedBox(width: 4),
                  Text(
                    'تشفير HLS AES-128',
                    style: GoogleFonts.cairo(
                      fontSize: 11,
                      fontWeight: FontWeight.w600,
                      color: AppTheme.accentGreen,
                    ),
                  ),
                ],
              ),
            ),
          ],
        ),
        body: Column(
          children: [
            // ── 1. Video Player Area with Watermark Overlay ──────────────
            AspectRatio(
              aspectRatio: 16 / 9,
              child: Container(
                color: Colors.black,
                child: _isLoading
                    ? const Center(
                        child: CircularProgressIndicator(
                          color: AppTheme.accentGreen,
                          strokeWidth: 2.5,
                        ),
                      )
                    : _errorMessage != null
                        ? Center(
                            child: Padding(
                              padding: const EdgeInsets.all(20.0),
                              child: Text(
                                _errorMessage!,
                                textAlign: TextAlign.center,
                                style: GoogleFonts.cairo(
                                  color: Colors.white70,
                                  fontSize: 13,
                                ),
                              ),
                            ),
                          )
                        : Stack(
                            children: [
                              // Chewie Video Player
                              if (_chewieController != null)
                                Chewie(controller: _chewieController!),

                              // Forensic Anti-Piracy Watermark Overlay
                              Positioned.fill(
                                child: IgnorePointer(
                                  child: AnimatedAlign(
                                    duration: const Duration(seconds: 4),
                                    curve: Curves.easeInOut,
                                    alignment: FractionalOffset(
                                      _watermarkX,
                                      _watermarkY,
                                    ),
                                    child: Container(
                                      padding: const EdgeInsets.symmetric(
                                        horizontal: 10,
                                        vertical: 4,
                                      ),
                                      decoration: BoxDecoration(
                                        color: Colors.black.withValues(alpha: 0.2),
                                        borderRadius: BorderRadius.circular(6),
                                      ),
                                      child: Text(
                                        '${widget.studentName} • ${widget.studentCode} • SafyEdu DRM',
                                        style: GoogleFonts.inter(
                                          color: Colors.white.withValues(alpha: 0.35),
                                          fontSize: 11,
                                          fontWeight: FontWeight.w600,
                                          letterSpacing: 0.5,
                                        ),
                                      ),
                                    ),
                                  ),
                                ),
                              ),
                            ],
                          ),
              ),
            ),

            // ── 2. Lesson Details & Anti-Piracy Info ──────────────────────
            Expanded(
              child: Container(
                color: AppTheme.surface,
                child: ListView(
                  padding: const EdgeInsets.all(20),
                  children: [
                    // Subject and Instructor
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Container(
                          padding: const EdgeInsets.symmetric(
                            horizontal: 10,
                            vertical: 4,
                          ),
                          decoration: BoxDecoration(
                            color: AppTheme.emeraldBg,
                            borderRadius: BorderRadius.circular(8),
                          ),
                          child: Text(
                            widget.subject,
                            style: GoogleFonts.cairo(
                              fontSize: 12,
                              fontWeight: FontWeight.w700,
                              color: AppTheme.accentGreen,
                            ),
                          ),
                        ),
                        Text(
                          'المحاضر: ${widget.teacherName}',
                          style: GoogleFonts.cairo(
                            fontSize: 13,
                            fontWeight: FontWeight.w600,
                            color: AppTheme.textSecondary,
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 14),

                    // Lesson Title
                    Text(
                      widget.title,
                      style: GoogleFonts.cairo(
                        fontSize: 18,
                        fontWeight: FontWeight.w800,
                        color: AppTheme.textPrimary,
                      ),
                    ),
                    const SizedBox(height: 16),
                    const Divider(height: 1, color: AppTheme.border),
                    const SizedBox(height: 16),

                    // Security Anti-Piracy Policy Notice
                    Container(
                      padding: const EdgeInsets.all(14),
                      decoration: BoxDecoration(
                        color: AppTheme.background,
                        borderRadius: BorderRadius.circular(12),
                        border: Border.all(color: AppTheme.border),
                      ),
                      child: Row(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          const Icon(
                            Icons.security_rounded,
                            color: AppTheme.statusInfo,
                            size: 22,
                          ),
                          const SizedBox(width: 10),
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(
                                  'حماية المحتوى التعليمي ضد القرصنة',
                                  style: GoogleFonts.cairo(
                                    fontSize: 13,
                                    fontWeight: FontWeight.w700,
                                    color: AppTheme.textPrimary,
                                  ),
                                ),
                                const SizedBox(height: 2),
                                Text(
                                  'يتم تشفير هذا الدرس بتقنية AES-128. البث المباشر مرخص حصرياً لـ ${widget.studentName} (${widget.studentCode}). محاولات تصوير الشاشة أو إعادة البث تعرض الحساب للمساءلة القانونية.',
                                  style: GoogleFonts.cairo(
                                    fontSize: 11.5,
                                    color: AppTheme.textSecondary,
                                    height: 1.5,
                                  ),
                                ),
                              ],
                            ),
                          ),
                        ],
                      ),
                    ),
                    const SizedBox(height: 20),

                    // Lesson Resources
                    Text(
                      'المرفقات والكتب المرتبطة:',
                      style: GoogleFonts.cairo(
                        fontSize: 14,
                        fontWeight: FontWeight.w700,
                        color: AppTheme.textPrimary,
                      ),
                    ),
                    const SizedBox(height: 10),
                    _ResourceTile(
                      title: 'ملخص الدرس وكتاب الطالب (PDF مائي)',
                      fileSize: '3.4 MB',
                      icon: Icons.picture_as_pdf_rounded,
                      onTap: () {
                        Navigator.of(context).pushNamed(
                          '/pdf-viewer',
                          arguments: {
                            'docId': 'doc-physics-001',
                            'title': 'كتاب الفيزياء المتقدمة — الفصل الأول',
                            'studentName': widget.studentName,
                            'studentCode': widget.studentCode,
                          },
                        );
                      },
                    ),
                  ],
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _ResourceTile extends StatelessWidget {
  final String title;
  final String fileSize;
  final IconData icon;
  final VoidCallback onTap;

  const _ResourceTile({
    required this.title,
    required this.fileSize,
    required this.icon,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      decoration: BoxDecoration(
        color: AppTheme.surface,
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: AppTheme.border),
      ),
      child: ListTile(
        leading: Container(
          width: 40,
          height: 40,
          decoration: BoxDecoration(
            color: AppTheme.emeraldBg,
            borderRadius: BorderRadius.circular(10),
          ),
          child: Icon(icon, color: AppTheme.accentGreen, size: 22),
        ),
        title: Text(
          title,
          style: GoogleFonts.cairo(
            fontSize: 13,
            fontWeight: FontWeight.w600,
            color: AppTheme.textPrimary,
          ),
        ),
        subtitle: Text(
          fileSize,
          style: AppTheme.numericStyle(fontSize: 11, color: AppTheme.textMuted),
        ),
        trailing: const Icon(
          Icons.arrow_forward_ios_rounded,
          size: 14,
          color: AppTheme.textSecondary,
        ),
        onTap: onTap,
      ),
    );
  }
}
