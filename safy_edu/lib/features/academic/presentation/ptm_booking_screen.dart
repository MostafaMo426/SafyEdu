import 'package:flutter/material.dart';
import 'package:flutter_bloc/flutter_bloc.dart';
import 'package:google_fonts/google_fonts.dart';
import '../../../core/di/injection.dart';
import '../../../core/network/api_client.dart';
import '../../../core/theme/app_theme.dart';
import '../bloc/ptm_bloc.dart';
import '../data/models/ptm_models.dart';

/// Parent-Teacher Meeting (PTM) 10-minute slot booking screen
/// Handles race-condition 409 Conflict rejection cleanly with localized Arabic feedback
class PtmBookingScreen extends StatelessWidget {
  final String teacherName;
  final String subject;
  final String studentName;
  final String studentId;

  const PtmBookingScreen({
    super.key,
    this.teacherName = 'أ. طارق جلال',
    this.subject = 'الفيزياء المتقدمة (Physics 0625)',
    this.studentName = 'عمر بركات',
    this.studentId = 'child-igcse-001',
  });

  @override
  Widget build(BuildContext context) {
    return BlocProvider(
      create: (_) => PtmBloc(apiClient: getIt<ApiClient>()),
      child: _PtmBookingView(
        teacherName: teacherName,
        subject: subject,
        studentName: studentName,
        studentId: studentId,
      ),
    );
  }
}

class _PtmBookingView extends StatelessWidget {
  final String teacherName;
  final String subject;
  final String studentName;
  final String studentId;

  const _PtmBookingView({
    required this.teacherName,
    required this.subject,
    required this.studentName,
    required this.studentId,
  });

  @override
  Widget build(BuildContext context) {
    return Directionality(
      textDirection: TextDirection.rtl,
      child: BlocConsumer<PtmBloc, PtmState>(
        listener: (context, state) {
          if (state.status == PtmStateStatus.conflictError) {
            ScaffoldMessenger.of(context).showSnackBar(
              SnackBar(
                content: Row(
                  children: [
                    const Icon(Icons.warning_amber_rounded, color: Colors.white),
                    const SizedBox(width: 10),
                    Expanded(
                      child: Text(
                        state.errorMessage ??
                            'تم حجز هذا الموعد بواسطة ولي أمر آخر منذ لحظات، يرجى اختيار موعد بديل',
                        style: GoogleFonts.cairo(
                          fontSize: 13,
                          fontWeight: FontWeight.w600,
                        ),
                      ),
                    ),
                  ],
                ),
                backgroundColor: AppTheme.statusDanger,
                behavior: SnackBarBehavior.floating,
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(10),
                ),
                duration: const Duration(seconds: 4),
              ),
            );
          } else if (state.status == PtmStateStatus.bookingSuccess) {
            _showBookingSuccessDialog(context, state.confirmedSlot!);
          }
        },
        builder: (context, state) {
          return Scaffold(
            backgroundColor: AppTheme.background,
            appBar: AppBar(
              backgroundColor: AppTheme.surface,
              elevation: 0,
              title: Text(
                'حجز موعد لقاء المعلم (PTM)',
                style: GoogleFonts.cairo(
                  fontSize: 16,
                  fontWeight: FontWeight.w700,
                  color: AppTheme.textPrimary,
                ),
              ),
              leading: IconButton(
                icon: const Icon(Icons.arrow_back_rounded, color: AppTheme.textPrimary),
                onPressed: () => Navigator.of(context).pop(),
              ),
              bottom: PreferredSize(
                preferredSize: const Size.fromHeight(1),
                child: Container(color: AppTheme.border, height: 1),
              ),
            ),
            body: SingleChildScrollView(
              padding: const EdgeInsets.all(20),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  // ── Teacher Profile Card ──────────────────────────────
                  Container(
                    padding: const EdgeInsets.all(18),
                    decoration: BoxDecoration(
                      color: AppTheme.surface,
                      borderRadius: BorderRadius.circular(16),
                      border: Border.all(color: AppTheme.border),
                    ),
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
                              Icons.person_rounded,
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
                                teacherName,
                                style: GoogleFonts.cairo(
                                  fontSize: 15,
                                  fontWeight: FontWeight.w700,
                                  color: AppTheme.textPrimary,
                                ),
                              ),
                              Text(
                                subject,
                                style: GoogleFonts.cairo(
                                  fontSize: 12,
                                  color: AppTheme.accentGreen,
                                  fontWeight: FontWeight.w600,
                                ),
                              ),
                              const SizedBox(height: 2),
                              Text(
                                'مؤتمر متابعة أداء الطالب: $studentName',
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
                  const SizedBox(height: 20),

                  // ── Session Guidelines Info ───────────────────────────
                  Container(
                    padding: const EdgeInsets.all(14),
                    decoration: BoxDecoration(
                      color: AppTheme.emeraldBg,
                      borderRadius: BorderRadius.circular(12),
                      border: Border.all(
                        color: AppTheme.accentGreen.withValues(alpha: 0.25),
                      ),
                    ),
                    child: Row(
                      children: [
                        const Icon(
                          Icons.timer_outlined,
                          color: AppTheme.accentGreen,
                          size: 20,
                        ),
                        const SizedBox(width: 10),
                        Expanded(
                          child: Text(
                            'مدة الجلسة ١٠ دقائق مخصصة لمناقشة المستوى الأكاديمي والواجبات.',
                            style: GoogleFonts.cairo(
                              fontSize: 12,
                              fontWeight: FontWeight.w600,
                              color: AppTheme.accentGreen,
                            ),
                          ),
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(height: 24),

                  // ── Slots Section Title ───────────────────────────────
                  Text(
                    'اختر التوقيت المناسب (جلسات اليوم):',
                    style: GoogleFonts.cairo(
                      fontSize: 14,
                      fontWeight: FontWeight.w700,
                      color: AppTheme.textPrimary,
                    ),
                  ),
                  const SizedBox(height: 12),

                  // ── 10-Minute Slot Grid ───────────────────────────────
                  GridView.builder(
                    shrinkWrap: true,
                    physics: const NeverScrollableScrollPhysics(),
                    gridDelegate:
                        const SliverGridDelegateWithFixedCrossAxisCount(
                      crossAxisCount: 2,
                      crossAxisSpacing: 12,
                      mainAxisSpacing: 12,
                      childAspectRatio: 2.2,
                    ),
                    itemCount: state.slots.length,
                    itemBuilder: (context, index) {
                      final slot = state.slots[index];
                      final isSelected = state.selectedSlotId == slot.id;
                      final isAvailable = slot.isAvailable;

                      return _SlotTile(
                        slot: slot,
                        isSelected: isSelected,
                        onTap: isAvailable
                            ? () {
                                context
                                    .read<PtmBloc>()
                                    .add(SelectSlotEvent(slot.id));
                              }
                            : null,
                      );
                    },
                  ),
                  const SizedBox(height: 28),

                  // ── Confirm Booking Button ────────────────────────────
                  SizedBox(
                    height: 52,
                    child: ElevatedButton(
                      style: ElevatedButton.styleFrom(
                        backgroundColor: state.selectedSlot == null
                            ? AppTheme.border
                            : AppTheme.primaryDark,
                        foregroundColor: Colors.white,
                        elevation: 0,
                        shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(12),
                        ),
                      ),
                      onPressed: state.selectedSlot == null ||
                              state.status == PtmStateStatus.bookingInProgress
                          ? null
                          : () {
                              context.read<PtmBloc>().add(
                                    ConfirmBookingEvent(
                                      slotId: state.selectedSlotId!,
                                      studentId: studentId,
                                    ),
                                  );
                            },
                      child: state.status == PtmStateStatus.bookingInProgress
                          ? const SizedBox(
                              width: 22,
                              height: 22,
                              child: CircularProgressIndicator(
                                strokeWidth: 2,
                                color: Colors.white,
                              ),
                            )
                          : Text(
                              'تأكيد حجز الموعد (${state.selectedSlot?.timeLabel ?? ""})',
                              style: GoogleFonts.cairo(
                                fontSize: 15,
                                fontWeight: FontWeight.w700,
                              ),
                            ),
                    ),
                  ),
                ],
              ),
            ),
          );
        },
      ),
    );
  }

  void _showBookingSuccessDialog(BuildContext context, PtmSlot slot) {
    showDialog(
      context: context,
      barrierDismissible: false,
      builder: (dialogCtx) => Directionality(
        textDirection: TextDirection.rtl,
        child: AlertDialog(
          backgroundColor: AppTheme.surface,
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(20),
          ),
          contentPadding: const EdgeInsets.all(24),
          content: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              Container(
                width: 68,
                height: 68,
                decoration: const BoxDecoration(
                  color: AppTheme.emeraldBg,
                  shape: BoxShape.circle,
                ),
                child: const Center(
                  child: Icon(
                    Icons.check_circle_rounded,
                    color: AppTheme.accentGreen,
                    size: 42,
                  ),
                ),
              ),
              const SizedBox(height: 18),
              Text(
                'تم تأكيد موعدك بنجاح!',
                style: GoogleFonts.cairo(
                  fontSize: 18,
                  fontWeight: FontWeight.w800,
                  color: AppTheme.accentGreen,
                ),
              ),
              const SizedBox(height: 8),
              Text(
                'تم قفل الفترة الزمنية في جدول المعلم وتثبيت اللقاء.',
                textAlign: TextAlign.center,
                style: GoogleFonts.cairo(
                  fontSize: 13,
                  color: AppTheme.textSecondary,
                ),
              ),
              const SizedBox(height: 16),
              Container(
                padding: const EdgeInsets.all(14),
                decoration: BoxDecoration(
                  color: AppTheme.background,
                  borderRadius: BorderRadius.circular(12),
                  border: Border.all(color: AppTheme.border),
                ),
                child: Column(
                  children: [
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Text(
                          'المعلم:',
                          style: GoogleFonts.cairo(
                            fontSize: 12,
                            color: AppTheme.textSecondary,
                          ),
                        ),
                        Text(
                          slot.teacherName,
                          style: GoogleFonts.cairo(
                            fontSize: 13,
                            fontWeight: FontWeight.w700,
                          ),
                        ),
                      ],
                    ),
                    const Divider(height: 14, color: AppTheme.border),
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Text(
                          'التوقيت:',
                          style: GoogleFonts.cairo(
                            fontSize: 12,
                            color: AppTheme.textSecondary,
                          ),
                        ),
                        Text(
                          slot.timeLabel,
                          style: AppTheme.numericStyle(
                            fontSize: 13,
                            fontWeight: FontWeight.w800,
                            color: AppTheme.primaryDark,
                          ),
                        ),
                      ],
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 20),
              SizedBox(
                width: double.infinity,
                height: 46,
                child: ElevatedButton(
                  style: ElevatedButton.styleFrom(
                    backgroundColor: AppTheme.primaryDark,
                    foregroundColor: Colors.white,
                    shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(10),
                    ),
                  ),
                  onPressed: () {
                    Navigator.of(dialogCtx).pop();
                    Navigator.of(context).pop();
                  },
                  child: Text(
                    'تم',
                    style: GoogleFonts.cairo(
                      fontSize: 14,
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _SlotTile extends StatelessWidget {
  final PtmSlot slot;
  final bool isSelected;
  final VoidCallback? onTap;

  const _SlotTile({
    required this.slot,
    required this.isSelected,
    this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    final isAvailable = slot.isAvailable;

    Color bg;
    Color border;
    Color textCol;

    if (!isAvailable) {
      bg = const Color(0xFFF1F5F9);
      border = AppTheme.border;
      textCol = AppTheme.textMuted;
    } else if (isSelected) {
      bg = AppTheme.primaryDark;
      border = AppTheme.primaryDark;
      textCol = Colors.white;
    } else {
      bg = AppTheme.surface;
      border = AppTheme.border;
      textCol = AppTheme.textPrimary;
    }

    return Material(
      color: Colors.transparent,
      child: InkWell(
        borderRadius: BorderRadius.circular(12),
        onTap: onTap,
        child: Container(
          padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
          decoration: BoxDecoration(
            color: bg,
            borderRadius: BorderRadius.circular(12),
            border: Border.all(color: border, width: isSelected ? 1.5 : 1.0),
          ),
          child: Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Text(
                slot.timeLabel,
                style: AppTheme.numericStyle(
                  fontSize: 12.5,
                  fontWeight: FontWeight.w700,
                  color: textCol,
                ),
              ),
              if (!isAvailable)
                Container(
                  padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                  decoration: BoxDecoration(
                    color: Colors.black.withValues(alpha: 0.05),
                    borderRadius: BorderRadius.circular(4),
                  ),
                  child: Text(
                    'محجوز',
                    style: GoogleFonts.cairo(
                      fontSize: 10,
                      fontWeight: FontWeight.w600,
                      color: AppTheme.textMuted,
                    ),
                  ),
                )
              else if (isSelected)
                const Icon(
                  Icons.check_circle_rounded,
                  color: AppTheme.accentGreen,
                  size: 18,
                ),
            ],
          ),
        ),
      ),
    );
  }
}
