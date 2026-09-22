import 'package:flutter/material.dart';
import 'package:flutter_bloc/flutter_bloc.dart';
import 'package:go_router/go_router.dart';
import 'package:google_fonts/google_fonts.dart';
import '../../../core/di/injection.dart';
import '../../../core/network/api_client.dart';
import '../../../core/network/socket_service.dart';
import '../../../core/theme/app_theme.dart';
import '../bloc/communication_bloc.dart';
import '../data/models/ticket_models.dart';

/// Communication Inbox Screen containing Support Tickets & School Announcements
class InboxScreen extends StatelessWidget {
  const InboxScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return BlocProvider(
      create: (_) => CommunicationBloc(
        apiClient: getIt<ApiClient>(),
        socketService: getIt<SocketService>(),
      ),
      child: const _InboxView(),
    );
  }
}

class _InboxView extends StatefulWidget {
  const _InboxView();

  @override
  State<_InboxView> createState() => _InboxViewState();
}

class _InboxViewState extends State<_InboxView>
    with SingleTickerProviderStateMixin {
  late TabController _tabController;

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
          title: Text(
            'مركز التواصل والتذاكر المدرسية',
            style: GoogleFonts.cairo(
              fontSize: 16,
              fontWeight: FontWeight.w700,
              color: AppTheme.textPrimary,
            ),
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
                icon: Icon(Icons.confirmation_number_outlined, size: 20),
                text: 'تذاكر الدعم والمتابعة',
              ),
              Tab(
                icon: Icon(Icons.campaign_outlined, size: 20),
                text: 'التعميمات والإعلانات',
              ),
            ],
          ),
        ),
        body: BlocBuilder<CommunicationBloc, CommunicationState>(
          builder: (context, state) {
            return TabBarView(
              controller: _tabController,
              children: [
                _buildTicketsTab(context, state),
                _buildAnnouncementsTab(context, state),
              ],
            );
          },
        ),
        floatingActionButton: FloatingActionButton.extended(
          backgroundColor: AppTheme.primaryDark,
          foregroundColor: Colors.white,
          elevation: 2,
          icon: const Icon(Icons.add_comment_rounded, size: 20),
          label: Text(
            'تذكرة جديدة',
            style: GoogleFonts.cairo(
              fontSize: 13,
              fontWeight: FontWeight.w700,
            ),
          ),
          onPressed: () => _showCreateTicketModal(context),
        ),
      ),
    );
  }

  Widget _buildTicketsTab(BuildContext context, CommunicationState state) {
    if (state.tickets.isEmpty) {
      return Center(
        child: Text(
          'لا توجد تذاكر دعم مسجلة',
          style: GoogleFonts.cairo(color: AppTheme.textSecondary),
        ),
      );
    }

    return ListView.separated(
      padding: const EdgeInsets.fromLTRB(16, 16, 16, 80),
      itemCount: state.tickets.length,
      separatorBuilder: (_, _) => const SizedBox(height: 12),
      itemBuilder: (context, index) {
        final ticket = state.tickets[index];
        return _TicketCard(
          ticket: ticket,
          onTap: () {
            context.read<CommunicationBloc>().add(SelectTicketEvent(ticket.id));
            context.push('/ticket/${ticket.id}');
          },
        );
      },
    );
  }

  Widget _buildAnnouncementsTab(
      BuildContext context, CommunicationState state) {
    if (state.announcements.isEmpty) {
      return Center(
        child: Text(
          'لا توجد تعميمات جديدة',
          style: GoogleFonts.cairo(color: AppTheme.textSecondary),
        ),
      );
    }

    return ListView.separated(
      padding: const EdgeInsets.all(16),
      itemCount: state.announcements.length,
      separatorBuilder: (_, _) => const SizedBox(height: 12),
      itemBuilder: (context, index) {
        final announcement = state.announcements[index];
        return _AnnouncementCard(announcement: announcement);
      },
    );
  }

  void _showCreateTicketModal(BuildContext context) {
    final formKey = GlobalKey<FormState>();
    final subjectController = TextEditingController();
    final descriptionController = TextEditingController();
    String selectedCategory = 'ACADEMIC';

    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: AppTheme.surface,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(20)),
      ),
      builder: (modalCtx) => Directionality(
        textDirection: TextDirection.rtl,
        child: Padding(
          padding: EdgeInsets.only(
            bottom: MediaQuery.of(modalCtx).viewInsets.bottom,
            top: 24,
            left: 20,
            right: 20,
          ),
          child: Form(
            key: formKey,
            child: SingleChildScrollView(
              child: Column(
                mainAxisSize: MainAxisSize.min,
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Text(
                        'فتح تذكرة دعم إداري أو أكاديمي',
                        style: GoogleFonts.cairo(
                          fontSize: 16,
                          fontWeight: FontWeight.w700,
                          color: AppTheme.textPrimary,
                        ),
                      ),
                      IconButton(
                        icon: const Icon(Icons.close_rounded),
                        onPressed: () => Navigator.of(modalCtx).pop(),
                      ),
                    ],
                  ),
                  const SizedBox(height: 14),

                  // Category Dropdown
                  Text(
                    'القسم المختص:',
                    style: GoogleFonts.cairo(
                      fontSize: 12.5,
                      fontWeight: FontWeight.w600,
                    ),
                  ),
                  const SizedBox(height: 6),
                  DropdownButtonFormField<String>(
                    initialValue: selectedCategory,
                    decoration: InputDecoration(
                      contentPadding: const EdgeInsets.symmetric(
                        horizontal: 14,
                        vertical: 12,
                      ),
                      border: OutlineInputBorder(
                        borderRadius: BorderRadius.circular(10),
                      ),
                    ),
                    items: const [
                      DropdownMenuItem(
                        value: 'ACADEMIC',
                        child: Text('القسم الأكاديمي والتعليمي (المناهج والامتحانات)'),
                      ),
                      DropdownMenuItem(
                        value: 'TRANSPORT',
                        child: Text('إدارة النقل والحافلات المدرسية'),
                      ),
                      DropdownMenuItem(
                        value: 'FINANCE',
                        child: Text('الإدارة المالية والمصروفات'),
                      ),
                      DropdownMenuItem(
                        value: 'CLINIC',
                        child: Text('العيادة والرعاية الطبية'),
                      ),
                    ],
                    onChanged: (val) {
                      if (val != null) selectedCategory = val;
                    },
                  ),
                  const SizedBox(height: 14),

                  // Subject Input
                  Text(
                    'عنوان التذكرة:',
                    style: GoogleFonts.cairo(
                      fontSize: 12.5,
                      fontWeight: FontWeight.w600,
                    ),
                  ),
                  const SizedBox(height: 6),
                  TextFormField(
                    controller: subjectController,
                    decoration: InputDecoration(
                      hintText: 'مثال: طلب تعديل مسار الحافلة الصباحية',
                      hintStyle: GoogleFonts.cairo(
                        fontSize: 13,
                        color: AppTheme.textMuted,
                      ),
                      contentPadding: const EdgeInsets.symmetric(
                        horizontal: 14,
                        vertical: 12,
                      ),
                      border: OutlineInputBorder(
                        borderRadius: BorderRadius.circular(10),
                      ),
                    ),
                    validator: (v) =>
                        (v == null || v.trim().isEmpty) ? 'يرجى إدخال العنوان' : null,
                  ),
                  const SizedBox(height: 14),

                  // Description Input
                  Text(
                    'تفاصيل الموضوع:',
                    style: GoogleFonts.cairo(
                      fontSize: 12.5,
                      fontWeight: FontWeight.w600,
                    ),
                  ),
                  const SizedBox(height: 6),
                  TextFormField(
                    controller: descriptionController,
                    maxLines: 4,
                    decoration: InputDecoration(
                      hintText: 'اكتب استفسارك أو طلبك بالتفصيل لتوجيهه للمختصين...',
                      hintStyle: GoogleFonts.cairo(
                        fontSize: 13,
                        color: AppTheme.textMuted,
                      ),
                      contentPadding: const EdgeInsets.all(14),
                      border: OutlineInputBorder(
                        borderRadius: BorderRadius.circular(10),
                      ),
                    ),
                    validator: (v) =>
                        (v == null || v.trim().isEmpty) ? 'يرجى كتابة التفاصيل' : null,
                  ),
                  const SizedBox(height: 20),

                  // Submit Button
                  SizedBox(
                    height: 48,
                    child: ElevatedButton(
                      style: ElevatedButton.styleFrom(
                        backgroundColor: AppTheme.primaryDark,
                        foregroundColor: Colors.white,
                        shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(12),
                        ),
                      ),
                      onPressed: () {
                        if (!formKey.currentState!.validate()) return;
                        context.read<CommunicationBloc>().add(
                              CreateTicketEvent(
                                subject: subjectController.text.trim(),
                                description: descriptionController.text.trim(),
                                category: selectedCategory,
                                studentId: 'child-igcse-001',
                              ),
                            );
                        Navigator.of(modalCtx).pop();
                        ScaffoldMessenger.of(context).showSnackBar(
                          SnackBar(
                            content: Text(
                              'تم فتح التذكرة وتوجيهها للقسم المختص بنجاح',
                              style: GoogleFonts.cairo(),
                            ),
                            backgroundColor: AppTheme.accentGreen,
                          ),
                        );
                      },
                      child: Text(
                        'إرسال التذكرة',
                        style: GoogleFonts.cairo(
                          fontSize: 15,
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                    ),
                  ),
                  const SizedBox(height: 24),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }
}

// ── Ticket List Card ─────────────────────────────────────────────────────────
class _TicketCard extends StatelessWidget {
  final SupportTicket ticket;
  final VoidCallback onTap;

  const _TicketCard({
    required this.ticket,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return Card(
      elevation: 0,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(16),
        side: const BorderSide(color: AppTheme.border),
      ),
      child: InkWell(
        borderRadius: BorderRadius.circular(16),
        onTap: onTap,
        child: Padding(
          padding: const EdgeInsets.all(16.0),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              // Ticket Header: Number, Category, Status Badge
              Row(
                children: [
                  Container(
                    padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                    decoration: BoxDecoration(
                      color: AppTheme.background,
                      borderRadius: BorderRadius.circular(6),
                    ),
                    child: Text(
                      ticket.ticketNumber,
                      style: AppTheme.numericStyle(
                        fontSize: 11,
                        fontWeight: FontWeight.w700,
                        color: AppTheme.textSecondary,
                      ),
                    ),
                  ),
                  const SizedBox(width: 8),
                  Text(
                    ticket.queueName ?? ticket.category,
                    style: GoogleFonts.cairo(
                      fontSize: 11.5,
                      fontWeight: FontWeight.w600,
                      color: AppTheme.textSecondary,
                    ),
                  ),
                  const Spacer(),
                  _buildStatusBadge(ticket.status),
                ],
              ),
              const SizedBox(height: 10),

              // Subject
              Text(
                ticket.subject,
                maxLines: 2,
                overflow: TextOverflow.ellipsis,
                style: GoogleFonts.cairo(
                  fontSize: 14,
                  fontWeight: FontWeight.w700,
                  color: AppTheme.textPrimary,
                ),
              ),
              const SizedBox(height: 8),

              // Latest reply or description
              Text(
                ticket.messages.isNotEmpty
                    ? ticket.messages.last.content
                    : ticket.description,
                maxLines: 2,
                overflow: TextOverflow.ellipsis,
                style: GoogleFonts.cairo(
                  fontSize: 12,
                  color: AppTheme.textSecondary,
                  height: 1.4,
                ),
              ),
              const SizedBox(height: 12),

              // Footer: Student tag & message count
              Row(
                children: [
                  if (ticket.studentName != null) ...[
                    const Icon(Icons.school_outlined, size: 14, color: AppTheme.textMuted),
                    const SizedBox(width: 4),
                    Text(
                      ticket.studentName!,
                      style: GoogleFonts.cairo(fontSize: 11, color: AppTheme.textMuted),
                    ),
                  ],
                  const Spacer(),
                  const Icon(Icons.chat_bubble_outline_rounded, size: 14, color: AppTheme.textMuted),
                  const SizedBox(width: 4),
                  Text(
                    '${ticket.messages.length} رسائل',
                    style: AppTheme.numericStyle(fontSize: 11, color: AppTheme.textMuted),
                  ),
                ],
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildStatusBadge(String status) {
    Color bg;
    Color fg;
    String label;

    switch (status) {
      case 'WAITING_ON_PARENT':
        bg = const Color(0xFFFEF3C7); // Amber 100
        fg = const Color(0xFFB45309); // Amber 700
        label = 'في انتظار ردك';
        break;
      case 'OPEN':
        bg = AppTheme.emeraldBg;
        fg = AppTheme.accentGreen;
        label = 'مفتوحة للمتابعة';
        break;
      case 'RESOLVED':
        bg = const Color(0xFFF1F5F9);
        fg = AppTheme.textSecondary;
        label = 'تم الحل';
        break;
      default:
        bg = const Color(0xFFF1F5F9);
        fg = AppTheme.textSecondary;
        label = status;
    }

    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
      decoration: BoxDecoration(
        color: bg,
        borderRadius: BorderRadius.circular(8),
      ),
      child: Text(
        label,
        style: GoogleFonts.cairo(
          fontSize: 11,
          fontWeight: FontWeight.w700,
          color: fg,
        ),
      ),
    );
  }
}

// ── Announcement Broadcast Card ──────────────────────────────────────────────
class _AnnouncementCard extends StatelessWidget {
  final Announcement announcement;

  const _AnnouncementCard({required this.announcement});

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: AppTheme.surface,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: AppTheme.border),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                decoration: BoxDecoration(
                  color: AppTheme.emeraldBg,
                  borderRadius: BorderRadius.circular(6),
                ),
                child: Row(
                  children: [
                    const Icon(
                      Icons.campaign_rounded,
                      size: 14,
                      color: AppTheme.accentGreen,
                    ),
                    const SizedBox(width: 4),
                    Text(
                      'تعميم رسمي',
                      style: GoogleFonts.cairo(
                        fontSize: 11,
                        fontWeight: FontWeight.w700,
                        color: AppTheme.accentGreen,
                      ),
                    ),
                  ],
                ),
              ),
              const Spacer(),
              Text(
                announcement.authorName,
                style: GoogleFonts.cairo(
                  fontSize: 11,
                  color: AppTheme.textMuted,
                ),
              ),
            ],
          ),
          const SizedBox(height: 12),
          Text(
            announcement.title,
            style: GoogleFonts.cairo(
              fontSize: 14.5,
              fontWeight: FontWeight.w700,
              color: AppTheme.textPrimary,
            ),
          ),
          const SizedBox(height: 6),
          Text(
            announcement.content,
            style: GoogleFonts.cairo(
              fontSize: 12.5,
              color: AppTheme.textSecondary,
              height: 1.5,
            ),
          ),
        ],
      ),
    );
  }
}
