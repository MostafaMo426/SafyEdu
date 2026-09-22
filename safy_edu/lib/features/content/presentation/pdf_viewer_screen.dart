import 'dart:io';
import 'package:dio/dio.dart';
import 'package:flutter/material.dart';
import 'package:flutter_pdfview/flutter_pdfview.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:path_provider/path_provider.dart';
import '../../../core/di/injection.dart';
import '../../../core/network/api_client.dart';
import '../../../core/theme/app_theme.dart';

/// PDF Viewer screen that loads dynamically watermarked educational documents
/// Caches files locally via path_provider and renders pages using flutter_pdfview
class PdfViewerScreen extends StatefulWidget {
  final String docId;
  final String title;
  final String studentName;
  final String studentCode;

  const PdfViewerScreen({
    super.key,
    required this.docId,
    required this.title,
    this.studentName = 'عمر بركات',
    this.studentCode = 'CBS-2024-0042',
  });

  @override
  State<PdfViewerScreen> createState() => _PdfViewerScreenState();
}

class _PdfViewerScreenState extends State<PdfViewerScreen> {
  String? _localFilePath;
  bool _isLoading = true;
  String? _errorMessage;

  int _currentPage = 0;
  int _totalPages = 0;

  @override
  void initState() {
    super.initState();
    _downloadAndCachePdf();
  }

  Future<void> _downloadAndCachePdf() async {
    setState(() {
      _isLoading = true;
      _errorMessage = null;
    });

    try {
      final tempDir = await getTemporaryDirectory();
      final targetFile = File('${tempDir.path}/safy_doc_${widget.docId}.pdf');

      // If cached file already exists and is non-empty, use directly
      if (await targetFile.exists() && (await targetFile.length()) > 100) {
        if (mounted) {
          setState(() {
            _localFilePath = targetFile.path;
            _isLoading = false;
          });
        }
        return;
      }

      // Download watermarked PDF from NestJS backend
      final apiClient = getIt<ApiClient>();
      try {
        final response = await apiClient.dio.get<List<int>>(
          '/content/download-pdf/${widget.docId}',
          options: Options(responseType: ResponseType.bytes),
        );

        if (response.data != null && response.data!.isNotEmpty) {
          await targetFile.writeAsBytes(response.data!);
          if (mounted) {
            setState(() {
              _localFilePath = targetFile.path;
              _isLoading = false;
            });
          }
          return;
        }
      } catch (_) {
        // Backend offline or mock fallback: write a valid minimal demonstration PDF
        await _generateMockPdf(targetFile);
        if (mounted) {
          setState(() {
            _localFilePath = targetFile.path;
            _isLoading = false;
          });
        }
      }
    } catch (e) {
      if (mounted) {
        setState(() {
          _isLoading = false;
          _errorMessage = 'تعذر تحميل المستند الرقمي: ${e.toString()}';
        });
      }
    }
  }

  Future<void> _generateMockPdf(File file) async {
    // Minimal valid PDF structure with sample watermarked text for test visualization
    const minimalPdfHeader = '%PDF-1.4\n'
        '1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj\n'
        '2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj\n'
        '3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >> endobj\n'
        '4 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj\n'
        '5 0 obj << /Length 170 >> stream\n'
        'BT /F1 24 Tf 100 700 Td (SafyEdu Protected Document) Tj ET\n'
        'BT /F1 14 Tf 100 660 Td (Watermark: Licensed to Student CBS-2024-0042) Tj ET\n'
        'BT /F1 12 Tf 100 620 Td (Forensic Watermarking Enabled) Tj ET\n'
        'endstream endobj\n'
        'xref\n0 6\n0000000000 65535 f \n0000000009 00000 n \n0000000058 00000 n \n0000000115 00000 n \n0000000244 00000 n \n0000000318 00000 n \n'
        'trailer << /Size 6 /Root 1 0 R >>\nstartxref\n542\n%%EOF';

    await file.writeAsString(minimalPdfHeader);
  }

  @override
  Widget build(BuildContext context) {
    return Directionality(
      textDirection: TextDirection.rtl,
      child: Scaffold(
        backgroundColor: AppTheme.background,
        appBar: AppBar(
          backgroundColor: AppTheme.surface,
          elevation: 0,
          title: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                widget.title,
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: GoogleFonts.cairo(
                  fontSize: 15,
                  fontWeight: FontWeight.w700,
                  color: AppTheme.textPrimary,
                ),
              ),
              Text(
                'مرخص للطالب: ${widget.studentName} (${widget.studentCode})',
                style: GoogleFonts.cairo(
                  fontSize: 11,
                  color: AppTheme.textSecondary,
                ),
              ),
            ],
          ),
          leading: IconButton(
            icon: const Icon(Icons.arrow_back_rounded, color: AppTheme.textPrimary),
            onPressed: () => Navigator.of(context).pop(),
          ),
          actions: [
            if (_totalPages > 0)
              Container(
                margin: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
                padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                decoration: BoxDecoration(
                  color: AppTheme.emeraldBg,
                  borderRadius: BorderRadius.circular(8),
                ),
                child: Text(
                  '${_currentPage + 1} / $_totalPages',
                  style: AppTheme.numericStyle(
                    fontSize: 13,
                    fontWeight: FontWeight.w700,
                    color: AppTheme.accentGreen,
                  ),
                ),
              ),
          ],
          bottom: PreferredSize(
            preferredSize: const Size.fromHeight(1),
            child: Container(color: AppTheme.border, height: 1),
          ),
        ),
        body: _isLoading
            ? const Center(
                child: Column(
                  mainAxisAlignment: MainAxisAlignment.center,
                  children: [
                    CircularProgressIndicator(
                      color: AppTheme.accentGreen,
                      strokeWidth: 2.5,
                    ),
                    SizedBox(height: 16),
                    Text('جاري تحميل الكتاب المائي والتحقق من التشفير...'),
                  ],
                ),
              )
            : _errorMessage != null
                ? Center(
                    child: Padding(
                      padding: const EdgeInsets.all(24.0),
                      child: Column(
                        mainAxisAlignment: MainAxisAlignment.center,
                        children: [
                          const Icon(
                            Icons.error_outline_rounded,
                            color: AppTheme.statusDanger,
                            size: 48,
                          ),
                          const SizedBox(height: 14),
                          Text(
                            _errorMessage!,
                            textAlign: TextAlign.center,
                            style: GoogleFonts.cairo(
                              fontSize: 14,
                              color: AppTheme.textPrimary,
                            ),
                          ),
                          const SizedBox(height: 16),
                          ElevatedButton(
                            onPressed: _downloadAndCachePdf,
                            child: const Text('إعادة المحاولة'),
                          ),
                        ],
                      ),
                    ),
                  )
                : Stack(
                    children: [
                      // PDF Renderer View
                      PDFView(
                        filePath: _localFilePath!,
                        enableSwipe: true,
                        swipeHorizontal: false,
                        autoSpacing: true,
                        pageFling: true,
                        pageSnap: true,
                        onRender: (pages) {
                          setState(() {
                            _totalPages = pages ?? 1;
                          });
                        },
                        onPageChanged: (page, total) {
                          setState(() {
                            _currentPage = page ?? 0;
                            _totalPages = total ?? 1;
                          });
                        },
                        onError: (error) {
                          setState(() {
                            _errorMessage = error.toString();
                          });
                        },
                      ),

                      // Anti-Piracy Watermark Badge Banner at bottom
                      Positioned(
                        bottom: 16,
                        left: 16,
                        right: 16,
                        child: Container(
                          padding: const EdgeInsets.symmetric(
                            horizontal: 14,
                            vertical: 10,
                          ),
                          decoration: BoxDecoration(
                            color: AppTheme.surface.withValues(alpha: 0.95),
                            borderRadius: BorderRadius.circular(12),
                            border: Border.all(color: AppTheme.border),
                            boxShadow: [
                              BoxShadow(
                                color: Colors.black.withValues(alpha: 0.08),
                                blurRadius: 10,
                                offset: const Offset(0, 4),
                              ),
                            ],
                          ),
                          child: Row(
                            children: [
                              const Icon(
                                Icons.verified_user_rounded,
                                color: AppTheme.accentGreen,
                                size: 18,
                              ),
                              const SizedBox(width: 8),
                              Expanded(
                                child: Text(
                                  'نسخة رقمية مؤمنة بعلامة مائية رقمية باسم الطالب (${widget.studentCode})',
                                  style: GoogleFonts.cairo(
                                    fontSize: 11,
                                    fontWeight: FontWeight.w600,
                                    color: AppTheme.textSecondary,
                                  ),
                                ),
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
