import 'package:flutter/material.dart';
import 'package:flutter_bloc/flutter_bloc.dart';
import 'package:google_fonts/google_fonts.dart';
import '../../../core/di/injection.dart';
import '../../../core/network/api_client.dart';
import '../../../core/network/socket_service.dart';
import '../../../core/theme/app_theme.dart';
import '../bloc/communication_bloc.dart';
import '../data/models/ticket_models.dart';

/// Interactive Chat-Like Ticket Thread Screen
/// Allows parent to review staff replies, submit updates, and morphs state to OPEN
class TicketThreadScreen extends StatelessWidget {
  final String ticketId;

  const TicketThreadScreen({
    super.key,
    required this.ticketId,
  });

  @override
  Widget build(BuildContext context) {
    return BlocProvider(
      create: (_) => CommunicationBloc(
        apiClient: getIt<ApiClient>(),
        socketService: getIt<SocketService>(),
      )..add(SelectTicketEvent(ticketId)),
      child: _TicketThreadView(ticketId: ticketId),
    );
  }
}

class _TicketThreadView extends StatefulWidget {
  final String ticketId;

  const _TicketThreadView({required this.ticketId});

  @override
  State<_TicketThreadView> createState() => _TicketThreadViewState();
}

class _TicketThreadViewState extends State<_TicketThreadView> {
  final _messageController = TextEditingController();
  final _scrollController = ScrollController();

  @override
  void dispose() {
    _messageController.dispose();
    _scrollController.dispose();
    super.dispose();
  }

  void _sendMessage(BuildContext context) {
    final text = _messageController.text.trim();
    if (text.isEmpty) return;

    context.read<CommunicationBloc>().add(
          AddTicketReplyEvent(
            ticketId: widget.ticketId,
            content: text,
          ),
        );

    _messageController.clear();
    FocusScope.of(context).unfocus();

    // Scroll to bottom
    Future.delayed(const Duration(milliseconds: 200), () {
      if (_scrollController.hasClients) {
        _scrollController.animateTo(
          _scrollController.position.maxScrollExtent,
          duration: const Duration(milliseconds: 300),
          curve: Curves.easeOut,
        );
      }
    });
  }

  @override
  Widget build(BuildContext context) {
    return Directionality(
      textDirection: TextDirection.rtl,
      child: BlocBuilder<CommunicationBloc, CommunicationState>(
        builder: (context, state) {
          final ticket = state.tickets.firstWhere(
            (t) => t.id == widget.ticketId,
            orElse: () => state.selectedTicket ?? state.tickets.first,
          );

          return Scaffold(
            backgroundColor: AppTheme.background,
            appBar: AppBar(
              backgroundColor: AppTheme.surface,
              elevation: 0,
              title: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    ticket.ticketNumber,
                    style: AppTheme.numericStyle(
                      fontSize: 14,
                      fontWeight: FontWeight.w700,
                      color: AppTheme.textPrimary,
                    ),
                  ),
                  Text(
                    ticket.queueName ?? 'تذكرة دعم',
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
                Center(
                  child: Padding(
                    padding: const EdgeInsets.symmetric(horizontal: 16),
                    child: _buildStatusBadge(ticket.status),
                  ),
                ),
              ],
              bottom: PreferredSize(
                preferredSize: const Size.fromHeight(1),
                child: Container(color: AppTheme.border, height: 1),
              ),
            ),
            body: Column(
              children: [
                // ── Ticket Header Overview Banner ─────────────────────────
                Container(
                  padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
                  color: AppTheme.surface,
                  child: Row(
                    children: [
                      Container(
                        padding: const EdgeInsets.all(8),
                        decoration: BoxDecoration(
                          color: AppTheme.emeraldBg,
                          borderRadius: BorderRadius.circular(8),
                        ),
                        child: const Icon(
                          Icons.info_outline_rounded,
                          color: AppTheme.accentGreen,
                          size: 20,
                        ),
                      ),
                      const SizedBox(width: 12),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              ticket.subject,
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                              style: GoogleFonts.cairo(
                                fontSize: 13,
                                fontWeight: FontWeight.w700,
                                color: AppTheme.textPrimary,
                              ),
                            ),
                            Text(
                              'الطالب: ${ticket.studentName ?? "عام"}',
                              style: GoogleFonts.cairo(
                                fontSize: 11,
                                color: AppTheme.textSecondary,
                              ),
                            ),
                          ],
                        ),
                      ),
                    ],
                  ),
                ),
                Container(color: AppTheme.border, height: 1),

                // ── Chat Messages Stream ──────────────────────────────────
                Expanded(
                  child: ListView.separated(
                    controller: _scrollController,
                    padding: const EdgeInsets.all(16),
                    itemCount: ticket.messages.length,
                    separatorBuilder: (_, _) => const SizedBox(height: 14),
                    itemBuilder: (context, index) {
                      final msg = ticket.messages[index];
                      final isParent = msg.senderRole == 'PARENT';
                      return _MessageBubble(message: msg, isParent: isParent);
                    },
                  ),
                ),

                // ── Input Message Bar ─────────────────────────────────────
                Container(
                  padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
                  decoration: const BoxDecoration(
                    color: AppTheme.surface,
                    border: Border(top: BorderSide(color: AppTheme.border)),
                  ),
                  child: SafeArea(
                    child: Row(
                      children: [
                        Expanded(
                          child: TextFormField(
                            controller: _messageController,
                            textInputAction: TextInputAction.send,
                            onFieldSubmitted: (_) => _sendMessage(context),
                            style: GoogleFonts.cairo(fontSize: 14),
                            decoration: InputDecoration(
                              hintText: 'اكتب ردك أو استفسارك هنا...',
                              hintStyle: GoogleFonts.cairo(
                                fontSize: 13,
                                color: AppTheme.textMuted,
                              ),
                              contentPadding: const EdgeInsets.symmetric(
                                horizontal: 16,
                                vertical: 12,
                              ),
                              filled: true,
                              fillColor: AppTheme.background,
                              border: OutlineInputBorder(
                                borderRadius: BorderRadius.circular(24),
                                borderSide: const BorderSide(color: AppTheme.border),
                              ),
                              enabledBorder: OutlineInputBorder(
                                borderRadius: BorderRadius.circular(24),
                                borderSide: const BorderSide(color: AppTheme.border),
                              ),
                              focusedBorder: OutlineInputBorder(
                                borderRadius: BorderRadius.circular(24),
                                borderSide: const BorderSide(
                                  color: AppTheme.primaryDark,
                                  width: 1.5,
                                ),
                              ),
                            ),
                          ),
                        ),
                        const SizedBox(width: 10),
                        Container(
                          width: 48,
                          height: 48,
                          decoration: const BoxDecoration(
                            color: AppTheme.primaryDark,
                            shape: BoxShape.circle,
                          ),
                          child: IconButton(
                            icon: const Icon(
                              Icons.send_rounded,
                              color: Colors.white,
                              size: 20,
                            ),
                            onPressed: () => _sendMessage(context),
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
              ],
            ),
          );
        },
      ),
    );
  }

  Widget _buildStatusBadge(String status) {
    Color bg;
    Color fg;
    String label;

    switch (status) {
      case 'WAITING_ON_PARENT':
        bg = const Color(0xFFFEF3C7);
        fg = const Color(0xFFB45309);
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

class _MessageBubble extends StatelessWidget {
  final TicketMessage message;
  final bool isParent;

  const _MessageBubble({
    required this.message,
    required this.isParent,
  });

  @override
  Widget build(BuildContext context) {
    return Align(
      alignment: isParent ? Alignment.centerRight : Alignment.centerLeft,
      child: ConstrainedBox(
        constraints: BoxConstraints(
          maxWidth: MediaQuery.of(context).size.width * 0.78,
        ),
        child: Container(
          padding: const EdgeInsets.all(14),
          decoration: BoxDecoration(
            color: isParent ? AppTheme.primaryDark : AppTheme.surface,
            borderRadius: BorderRadius.only(
              topLeft: const Radius.circular(16),
              topRight: const Radius.circular(16),
              bottomLeft: Radius.circular(isParent ? 16 : 4),
              bottomRight: Radius.circular(isParent ? 4 : 16),
            ),
            border: Border.all(
              color: isParent ? AppTheme.primaryDark : AppTheme.border,
            ),
            boxShadow: [
              BoxShadow(
                color: Colors.black.withValues(alpha: 0.03),
                blurRadius: 6,
                offset: const Offset(0, 2),
              ),
            ],
          ),
          child: Column(
            crossAxisAlignment:
                isParent ? CrossAxisAlignment.start : CrossAxisAlignment.start,
            children: [
              // Sender Name & Role
              Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  Text(
                    message.senderName,
                    style: GoogleFonts.cairo(
                      fontSize: 11,
                      fontWeight: FontWeight.w700,
                      color: isParent ? Colors.white70 : AppTheme.accentGreen,
                    ),
                  ),
                  if (!isParent) ...[
                    const SizedBox(width: 6),
                    Container(
                      padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 1),
                      decoration: BoxDecoration(
                        color: AppTheme.emeraldBg,
                        borderRadius: BorderRadius.circular(4),
                      ),
                      child: Text(
                        'إدارة المدرسة',
                        style: GoogleFonts.cairo(
                          fontSize: 9,
                          fontWeight: FontWeight.w700,
                          color: AppTheme.accentGreen,
                        ),
                      ),
                    ),
                  ],
                ],
              ),
              const SizedBox(height: 6),

              // Message Content
              Text(
                message.content,
                style: GoogleFonts.cairo(
                  fontSize: 13.5,
                  color: isParent ? Colors.white : AppTheme.textPrimary,
                  height: 1.4,
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
