import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import 'package:google_fonts/google_fonts.dart';
import '../../../core/theme/app_theme.dart';
import '../data/models/content_item.dart';

/// Content Hub Screen displaying student's encrypted video lectures & watermarked books
class ContentHubScreen extends StatefulWidget {
  final String curriculumTrack;
  final String studentName;
  final String studentCode;

  const ContentHubScreen({
    super.key,
    this.curriculumTrack = 'IGCSE',
    this.studentName = 'عمر بركات',
    this.studentCode = 'CBS-2024-0042',
  });

  @override
  State<ContentHubScreen> createState() => _ContentHubScreenState();
}

class _ContentHubScreenState extends State<ContentHubScreen>
    with SingleTickerProviderStateMixin {
  late TabController _tabController;

  final List<VideoLecture> _lectures = const [
    VideoLecture(
      id: 'vid-phys-01',
      title: 'الفيزياء: الحركة والقوى والتسارع (Lecture 1)',
      subject: 'الفيزياء المتقدمة (Physics 0625)',
      teacherName: 'أ. طارق جلال',
      durationText: '42:15',
      playlistUrl:
          'https://flutter.github.io/assets-for-api-docs/assets/videos/butterfly.mp4',
    ),
    VideoLecture(
      id: 'vid-math-02',
      title: 'الرياضيات: المعادلات التفاضلية وحساب المثلثات',
      subject: 'الرياضيات البحتة (Math 0580)',
      teacherName: 'د. سامح عبد الفتاح',
      durationText: '55:30',
      playlistUrl:
          'https://flutter.github.io/assets-for-api-docs/assets/videos/butterfly.mp4',
    ),
    VideoLecture(
      id: 'vid-chem-03',
      title: 'الكيمياء: الروابط التساهمية والجدول الدوري',
      subject: 'الكيمياء (Chemistry 0620)',
      teacherName: 'أ. منى زهران',
      durationText: '38:40',
      playlistUrl:
          'https://flutter.github.io/assets-for-api-docs/assets/videos/butterfly.mp4',
    ),
  ];

  final List<DigitalBook> _books = const [
    DigitalBook(
      id: 'doc-phys-01',
      title: 'كتاب الطالب المعتمد — فيزياء كامبريدج ٠٦٢٥',
      subject: 'الفيزياء المتقدمة (Physics 0625)',
      authorOrPublisher: 'Cambridge University Press',
      fileSize: '4.8 MB',
      pageCount: 184,
      downloadPath: '/content/download-pdf/doc-phys-01',
    ),
    DigitalBook(
      id: 'doc-math-02',
      title: 'كراسة التمارين والامتحانات السابقة — Extended Math',
      subject: 'الرياضيات البحتة (Math 0580)',
      authorOrPublisher: 'Edexcel International',
      fileSize: '6.2 MB',
      pageCount: 220,
      downloadPath: '/content/download-pdf/doc-math-02',
    ),
    DigitalBook(
      id: 'doc-chem-03',
      title: 'دليل التجارب المعملية والملاحظات — IGCSE Chemistry',
      subject: 'الكيمياء (Chemistry 0620)',
      authorOrPublisher: 'Hodder Education',
      fileSize: '3.1 MB',
      pageCount: 96,
      downloadPath: '/content/download-pdf/doc-chem-03',
    ),
  ];

  @override
  void initState() {
    super.initState();
    _tabController = TabController(length: 2, vsync: this);
  }

  @override
  void dispose() {
    _tabController.dispose();
    super.dispose();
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
                'المركز التعليمي والمكتبة الرقمية',
                style: GoogleFonts.cairo(
                  fontSize: 16,
                  fontWeight: FontWeight.w700,
                  color: AppTheme.textPrimary,
                ),
              ),
              Text(
                'المقررات المشفرة — ${widget.curriculumTrack} (${widget.studentName})',
                style: GoogleFonts.cairo(
                  fontSize: 11,
                  color: AppTheme.textSecondary,
                ),
              ),
            ],
          ),
          bottom: TabBar(
            controller: _tabController,
            labelColor: AppTheme.primaryDark,
            unselectedLabelColor: AppTheme.textSecondary,
            indicatorColor: AppTheme.accentGreen,
            indicatorWeight: 3,
            labelStyle: GoogleFonts.cairo(
              fontSize: 13.5,
              fontWeight: FontWeight.w700,
            ),
            unselectedLabelStyle: GoogleFonts.cairo(
              fontSize: 13.5,
              fontWeight: FontWeight.w500,
            ),
            tabs: const [
              Tab(
                icon: Icon(Icons.video_library_rounded, size: 20),
                text: 'المحاضرات المرئية (VOD)',
              ),
              Tab(
                icon: Icon(Icons.menu_book_rounded, size: 20),
                text: 'الكتب المائية (PDF)',
              ),
            ],
          ),
        ),
        body: TabBarView(
          controller: _tabController,
          children: [
            _buildLecturesTab(),
            _buildBooksTab(),
          ],
        ),
      ),
    );
  }

  Widget _buildLecturesTab() {
    return ListView.builder(
      padding: const EdgeInsets.all(16),
      itemCount: _lectures.length,
      itemBuilder: (context, index) {
        final lecture = _lectures[index];
        return Card(
          elevation: 0,
          margin: const EdgeInsets.only(bottom: 14),
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(16),
            side: const BorderSide(color: AppTheme.border),
          ),
          child: InkWell(
            borderRadius: BorderRadius.circular(16),
            onTap: () {
              context.push(
                '/vod-player?videoId=${lecture.id}&title=${Uri.encodeComponent(lecture.title)}&subject=${Uri.encodeComponent(lecture.subject)}&teacherName=${Uri.encodeComponent(lecture.teacherName)}',
              );
            },
            child: Padding(
              padding: const EdgeInsets.all(16),
              child: Row(
                children: [
                  Container(
                    width: 54,
                    height: 54,
                    decoration: BoxDecoration(
                      color: AppTheme.primaryDark,
                      borderRadius: BorderRadius.circular(14),
                    ),
                    child: const Center(
                      child: Icon(
                        Icons.play_arrow_rounded,
                        color: AppTheme.accentGreen,
                        size: 32,
                      ),
                    ),
                  ),
                  const SizedBox(width: 14),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          lecture.subject,
                          style: GoogleFonts.cairo(
                            fontSize: 11,
                            fontWeight: FontWeight.w700,
                            color: AppTheme.accentGreen,
                          ),
                        ),
                        const SizedBox(height: 2),
                        Text(
                          lecture.title,
                          maxLines: 2,
                          overflow: TextOverflow.ellipsis,
                          style: GoogleFonts.cairo(
                            fontSize: 13.5,
                            fontWeight: FontWeight.w700,
                            color: AppTheme.textPrimary,
                          ),
                        ),
                        const SizedBox(height: 4),
                        Row(
                          children: [
                            Text(
                              lecture.teacherName,
                              style: GoogleFonts.cairo(
                                fontSize: 11,
                                color: AppTheme.textSecondary,
                              ),
                            ),
                            const Spacer(),
                            const Icon(
                              Icons.lock_outline_rounded,
                              size: 12,
                              color: AppTheme.accentGreen,
                            ),
                            const SizedBox(width: 4),
                            Text(
                              'مشفر AES-128',
                              style: GoogleFonts.cairo(
                                fontSize: 10,
                                fontWeight: FontWeight.w600,
                                color: AppTheme.accentGreen,
                              ),
                            ),
                          ],
                        ),
                      ],
                    ),
                  ),
                ],
              ),
            ),
          ),
        );
      },
    );
  }

  Widget _buildBooksTab() {
    return ListView.builder(
      padding: const EdgeInsets.all(16),
      itemCount: _books.length,
      itemBuilder: (context, index) {
        final book = _books[index];
        return Card(
          elevation: 0,
          margin: const EdgeInsets.only(bottom: 14),
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(16),
            side: const BorderSide(color: AppTheme.border),
          ),
          child: InkWell(
            borderRadius: BorderRadius.circular(16),
            onTap: () {
              context.push(
                '/pdf-viewer?docId=${book.id}&title=${Uri.encodeComponent(book.title)}',
              );
            },
            child: Padding(
              padding: const EdgeInsets.all(16),
              child: Row(
                children: [
                  Container(
                    width: 54,
                    height: 54,
                    decoration: BoxDecoration(
                      color: AppTheme.emeraldBg,
                      borderRadius: BorderRadius.circular(14),
                    ),
                    child: const Center(
                      child: Icon(
                        Icons.picture_as_pdf_rounded,
                        color: AppTheme.accentGreen,
                        size: 28,
                      ),
                    ),
                  ),
                  const SizedBox(width: 14),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          book.subject,
                          style: GoogleFonts.cairo(
                            fontSize: 11,
                            fontWeight: FontWeight.w700,
                            color: AppTheme.accentGreen,
                          ),
                        ),
                        const SizedBox(height: 2),
                        Text(
                          book.title,
                          maxLines: 2,
                          overflow: TextOverflow.ellipsis,
                          style: GoogleFonts.cairo(
                            fontSize: 13.5,
                            fontWeight: FontWeight.w700,
                            color: AppTheme.textPrimary,
                          ),
                        ),
                        const SizedBox(height: 4),
                        Row(
                          children: [
                            Text(
                              '${book.pageCount} صفحة • ${book.fileSize}',
                              style: AppTheme.numericStyle(
                                fontSize: 11,
                                color: AppTheme.textSecondary,
                              ),
                            ),
                            const Spacer(),
                            const Icon(
                              Icons.verified_user_rounded,
                              size: 12,
                              color: AppTheme.statusInfo,
                            ),
                            const SizedBox(width: 4),
                            Text(
                              'علامة مائية أمنية',
                              style: GoogleFonts.cairo(
                                fontSize: 10,
                                fontWeight: FontWeight.w600,
                                color: AppTheme.statusInfo,
                              ),
                            ),
                          ],
                        ),
                      ],
                    ),
                  ),
                ],
              ),
            ),
          ),
        );
      },
    );
  }
}
