import 'package:flutter/material.dart';
import 'package:flutter_bloc/flutter_bloc.dart';
import 'package:go_router/go_router.dart';
import 'package:google_fonts/google_fonts.dart';
import '../../../core/theme/app_theme.dart';
import '../bloc/sibling_selector_bloc.dart';
import '../bloc/sibling_selector_event.dart';
import '../bloc/sibling_selector_state.dart';
import '../data/models/child_summary.dart';

/// Unified Parent Dashboard Screen
/// Features:
/// - Top-level Sibling Selector BLoC with smooth animated chip selector
/// - Dynamic curriculum morphing (IGCSE Cambridge, National MoE, American GPA)
/// - High-contrast Fintech visual aesthetics (Stripe/Paymob style, >= 48px touch targets)
/// - Native RTL layout with Cairo for Arabic and Inter for numeric / currency data
class DashboardScreen extends StatelessWidget {
  const DashboardScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return BlocProvider(
      create: (_) => SiblingSelectorBloc()..add(const LoadSiblingsEvent()),
      child: const _DashboardView(),
    );
  }
}

class _DashboardView extends StatelessWidget {
  const _DashboardView();

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppTheme.background,
      appBar: _buildAppBar(context),
      body: BlocBuilder<SiblingSelectorBloc, SiblingSelectorState>(
        builder: (context, state) {
          if (state is SiblingSelectorLoading) {
            return const Center(
              child: CircularProgressIndicator(
                color: AppTheme.primaryDark,
                strokeWidth: 2.5,
              ),
            );
          }

          if (state is SiblingSelectorLoaded) {
            final child = state.selectedChild;

            return CustomScrollView(
              physics: const BouncingScrollPhysics(),
              slivers: [
                // ── 1. Sibling Selector Horizontal Chip Bar ─────────────
                SliverToBoxAdapter(
                  child: _SiblingSelectorBar(
                    children: state.children,
                    selectedChildId: child.id,
                    onChildSelected: (childId) {
                      context
                          .read<SiblingSelectorBloc>()
                          .add(SelectChildEvent(childId));
                    },
                  ),
                ),

                // ── 2. Active Student Identity Header ───────────────────
                SliverToBoxAdapter(
                  child: Padding(
                    padding: const EdgeInsetsDirectional.fromSTEB(
                      16.0,
                      8.0,
                      16.0,
                      12.0,
                    ),
                    child: _StudentProfileCard(child: child),
                  ),
                ),

                // ── 3. Quick Action Cards (Wallet & Logistics) ──────────
                SliverToBoxAdapter(
                  child: Padding(
                    padding: const EdgeInsetsDirectional.symmetric(
                      horizontal: 16.0,
                    ),
                    child: _QuickActionMetrics(child: child),
                  ),
                ),

                const SliverToBoxAdapter(child: SizedBox(height: 16)),

                // ── 4. Dynamic Curriculum Gradebook (Morphs by Track) ───
                SliverToBoxAdapter(
                  child: Padding(
                    padding: const EdgeInsetsDirectional.symmetric(
                      horizontal: 16.0,
                    ),
                    child: _CurriculumGradebookSection(child: child),
                  ),
                ),

                const SliverToBoxAdapter(child: SizedBox(height: 24)),
              ],
            );
          }

          return const Center(child: Text('حدث خطأ في تحميل البيانات'));
        },
      ),
    );
  }

  PreferredSizeWidget _buildAppBar(BuildContext context) {
    return AppBar(
      title: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            'مرحباً، أ. هشام بركات',
            style: GoogleFonts.cairo(
              fontSize: 16,
              fontWeight: FontWeight.w700,
              color: AppTheme.textPrimary,
            ),
          ),
          Text(
            'بوابة أولياء الأمور — مدارس صفوة الدولية',
            style: GoogleFonts.cairo(
              fontSize: 12,
              fontWeight: FontWeight.w400,
              color: AppTheme.textSecondary,
            ),
          ),
        ],
      ),
      actions: [
        IconButton(
          icon: const Icon(
            Icons.video_library_outlined,
            color: AppTheme.primaryDark,
            size: 21,
          ),
          constraints: AppTheme.touchTargetConstraints,
          tooltip: 'المركز التعليمي والمكتبة',
          onPressed: () => context.push('/content'),
        ),
        IconButton(
          icon: const Icon(
            Icons.chat_bubble_outline_rounded,
            color: AppTheme.accentGreen,
            size: 21,
          ),
          constraints: AppTheme.touchTargetConstraints,
          tooltip: 'مركز التذاكر والتواصل',
          onPressed: () => context.push('/inbox'),
        ),
        IconButton(
          icon: const Icon(
            Icons.calendar_month_outlined,
            color: AppTheme.primaryDark,
            size: 21,
          ),
          constraints: AppTheme.touchTargetConstraints,
          tooltip: 'حجز مؤتمر المعلمين (PTM)',
          onPressed: () => context.push('/ptm'),
        ),
        IconButton(
          icon: const Icon(
            Icons.map_outlined,
            color: AppTheme.textSecondary,
            size: 21,
          ),
          constraints: AppTheme.touchTargetConstraints,
          tooltip: 'تتبع الحافلة المباشر',
          onPressed: () => context.push('/tracking'),
        ),
        IconButton(
          icon: const Icon(
            Icons.point_of_sale_rounded,
            color: AppTheme.textSecondary,
            size: 21,
          ),
          constraints: AppTheme.touchTargetConstraints,
          tooltip: 'نقطة بيع الكانتين (POS)',
          onPressed: () => context.push('/canteen-pos'),
        ),
        const SizedBox(width: 4),
      ],
    );
  }
}

// ─────────────────────────────────────────────────────────────────────────────
//  1. Sibling Selector Bar
// ─────────────────────────────────────────────────────────────────────────────
class _SiblingSelectorBar extends StatelessWidget {
  final List<ChildSummary> children;
  final String selectedChildId;
  final ValueChanged<String> onChildSelected;

  const _SiblingSelectorBar({
    required this.children,
    required this.selectedChildId,
    required this.onChildSelected,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      height: 72,
      padding: const EdgeInsetsDirectional.symmetric(vertical: 8),
      child: ListView.separated(
        scrollDirection: Axis.horizontal,
        physics: const BouncingScrollPhysics(),
        padding: const EdgeInsetsDirectional.symmetric(horizontal: 16),
        itemCount: children.length,
        separatorBuilder: (context, index) => const SizedBox(width: 12),
        itemBuilder: (context, index) {
          final child = children[index];
          final isSelected = child.id == selectedChildId;

          return _SiblingChip(
            child: child,
            isSelected: isSelected,
            onTap: () => onChildSelected(child.id),
          );
        },
      ),
    );
  }
}

class _SiblingChip extends StatelessWidget {
  final ChildSummary child;
  final bool isSelected;
  final VoidCallback onTap;

  const _SiblingChip({
    required this.child,
    required this.isSelected,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return InkWell(
      onTap: onTap,
      borderRadius: BorderRadius.circular(32),
      child: AnimatedContainer(
        duration: const Duration(milliseconds: 220),
        curve: Curves.easeOutCubic,
        padding: const EdgeInsetsDirectional.fromSTEB(6, 6, 16, 6),
        decoration: BoxDecoration(
          color: isSelected ? AppTheme.primaryDark : AppTheme.surface,
          borderRadius: BorderRadius.circular(32),
          border: Border.all(
            color: isSelected ? AppTheme.primaryDark : AppTheme.border,
            width: 1.5,
          ),
          boxShadow: isSelected
              ? [
                  BoxShadow(
                    color: AppTheme.primaryDark.withValues(alpha: 0.12),
                    blurRadius: 10,
                    offset: const Offset(0, 4),
                  ),
                ]
              : null,
        ),
        child: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            // Student Avatar Initial
            CircleAvatar(
              radius: 18,
              backgroundColor: isSelected
                  ? AppTheme.accentGreen
                  : AppTheme.borderSubtle,
              child: Text(
                child.nameAr.isNotEmpty ? child.nameAr[0] : 'ط',
                style: GoogleFonts.cairo(
                  fontSize: 14,
                  fontWeight: FontWeight.w700,
                  color: isSelected ? Colors.white : AppTheme.primaryDark,
                ),
              ),
            ),
            const SizedBox(width: 10),
            Column(
              mainAxisAlignment: MainAxisAlignment.center,
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  child.nameAr,
                  style: GoogleFonts.cairo(
                    fontSize: 13,
                    fontWeight: FontWeight.w700,
                    color: isSelected ? Colors.white : AppTheme.textPrimary,
                    height: 1.2,
                  ),
                ),
                Text(
                  child.curriculumTrack.badgeLabel,
                  style: GoogleFonts.inter(
                    fontSize: 10.5,
                    fontWeight: FontWeight.w500,
                    color: isSelected
                        ? Colors.white.withValues(alpha: 0.8)
                        : AppTheme.textSecondary,
                    height: 1.2,
                  ),
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }
}

// ─────────────────────────────────────────────────────────────────────────────
//  2. Student Profile Card
// ─────────────────────────────────────────────────────────────────────────────
class _StudentProfileCard extends StatelessWidget {
  final ChildSummary child;

  const _StudentProfileCard({required this.child});

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsetsDirectional.all(18),
      decoration: BoxDecoration(
        color: AppTheme.surface,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: AppTheme.border),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    child.nameAr,
                    style: GoogleFonts.cairo(
                      fontSize: 18,
                      fontWeight: FontWeight.w700,
                      color: AppTheme.textPrimary,
                    ),
                  ),
                  const SizedBox(height: 2),
                  Text(
                    '${child.gradeNameAr} • الشعبة ${child.section}',
                    style: GoogleFonts.cairo(
                      fontSize: 13,
                      fontWeight: FontWeight.w500,
                      color: AppTheme.textSecondary,
                    ),
                  ),
                ],
              ),
              _TrackBadge(track: child.curriculumTrack),
            ],
          ),
          const SizedBox(height: 14),
          const Divider(),
          const SizedBox(height: 12),
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              _MetaItem(
                label: 'كود الطالب',
                value: child.studentCode,
                isNumeric: true,
              ),
              _MetaItem(
                label: 'نسبة الحضور',
                value: '${child.attendanceRate}%',
                isNumeric: true,
                valueColor: AppTheme.statusSuccess,
              ),
              _MetaItem(
                label: 'حالة الحافلة',
                value: child.busStatus,
                isNumeric: false,
              ),
            ],
          ),
        ],
      ),
    );
  }
}

class _MetaItem extends StatelessWidget {
  final String label;
  final String value;
  final bool isNumeric;
  final Color? valueColor;

  const _MetaItem({
    required this.label,
    required this.value,
    required this.isNumeric,
    this.valueColor,
  });

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          label,
          style: GoogleFonts.cairo(
            fontSize: 11.5,
            fontWeight: FontWeight.w500,
            color: AppTheme.textMuted,
          ),
        ),
        const SizedBox(height: 2),
        Text(
          value,
          style: isNumeric
              ? AppTheme.numericStyle(
                  fontSize: 13.5,
                  fontWeight: FontWeight.w600,
                  color: valueColor ?? AppTheme.textPrimary,
                )
              : GoogleFonts.cairo(
                  fontSize: 12,
                  fontWeight: FontWeight.w600,
                  color: valueColor ?? AppTheme.textPrimary,
                ),
        ),
      ],
    );
  }
}

class _TrackBadge extends StatelessWidget {
  final CurriculumTrack track;

  const _TrackBadge({required this.track});

  @override
  Widget build(BuildContext context) {
    Color bg;
    Color fg;

    switch (track) {
      case CurriculumTrack.igcse:
        bg = const Color(0xFFEFF6FF); // Blue 50
        fg = const Color(0xFF1D4ED8); // Blue 700
        break;
      case CurriculumTrack.national:
        bg = const Color(0xFFECFDF5); // Emerald 50
        fg = const Color(0xFF047857); // Emerald 700
        break;
      case CurriculumTrack.american:
        bg = const Color(0xFFFAF5FF); // Purple 50
        fg = const Color(0xFF6B21A8); // Purple 700
        break;
    }

    return Container(
      padding: const EdgeInsetsDirectional.symmetric(
        horizontal: 10,
        vertical: 4,
      ),
      decoration: BoxDecoration(
        color: bg,
        borderRadius: BorderRadius.circular(8),
      ),
      child: Text(
        track.badgeLabel,
        style: GoogleFonts.inter(
          fontSize: 11,
          fontWeight: FontWeight.w600,
          color: fg,
        ),
      ),
    );
  }
}

// ─────────────────────────────────────────────────────────────────────────────
//  3. Quick Action Cards (Fintech Style)
// ─────────────────────────────────────────────────────────────────────────────
class _QuickActionMetrics extends StatelessWidget {
  final ChildSummary child;

  const _QuickActionMetrics({required this.child});

  @override
  Widget build(BuildContext context) {
    return Row(
      children: [
        // Canteen Digital Wallet Balance Card
        Expanded(
          child: Container(
            padding: const EdgeInsetsDirectional.all(16),
            decoration: BoxDecoration(
              color: AppTheme.surface,
              borderRadius: BorderRadius.circular(16),
              border: Border.all(color: AppTheme.border),
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Text(
                      'محفظة الكانتين (NFC)',
                      style: GoogleFonts.cairo(
                        fontSize: 12,
                        fontWeight: FontWeight.w500,
                        color: AppTheme.textSecondary,
                      ),
                    ),
                    const Icon(
                      Icons.nfc,
                      color: AppTheme.accentGreen,
                      size: 18,
                    ),
                  ],
                ),
                const SizedBox(height: 8),
                Row(
                  crossAxisAlignment: CrossAxisAlignment.baseline,
                  textBaseline: TextBaseline.alphabetic,
                  children: [
                    Text(
                      child.canteenBalanceEGP.toStringAsFixed(2),
                      style: AppTheme.numericStyle(
                        fontSize: 22,
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                    const SizedBox(width: 4),
                    Text(
                      'ج.م',
                      style: GoogleFonts.cairo(
                        fontSize: 12,
                        fontWeight: FontWeight.w600,
                        color: AppTheme.textSecondary,
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 12),
                SizedBox(
                  width: double.infinity,
                  height: 38,
                  child: ElevatedButton(
                    onPressed: () {
                      _showTopUpDialog(context, child);
                    },
                    style: ElevatedButton.styleFrom(
                      backgroundColor: AppTheme.primaryDark,
                      foregroundColor: Colors.white,
                      elevation: 0,
                      shape: RoundedRectangleBorder(
                        borderRadius: BorderRadius.circular(8),
                      ),
                      padding: EdgeInsets.zero,
                    ),
                    child: Text(
                      'شحن الرصيد',
                      style: GoogleFonts.cairo(
                        fontSize: 12.5,
                        fontWeight: FontWeight.w600,
                      ),
                    ),
                  ),
                ),
              ],
            ),
          ),
        ),
        const SizedBox(width: 12),
        // Live Bus Telemetry Card
        Expanded(
          child: Container(
            padding: const EdgeInsetsDirectional.all(16),
            decoration: BoxDecoration(
              color: AppTheme.surface,
              borderRadius: BorderRadius.circular(16),
              border: Border.all(color: AppTheme.border),
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Text(
                      'تتبع الحافلة مباشرة',
                      style: GoogleFonts.cairo(
                        fontSize: 12,
                        fontWeight: FontWeight.w500,
                        color: AppTheme.textSecondary,
                      ),
                    ),
                    const Icon(
                      Icons.directions_bus_outlined,
                      color: AppTheme.statusInfo,
                      size: 18,
                    ),
                  ],
                ),
                const SizedBox(height: 8),
                Text(
                  child.busRouteName ?? 'لا توجد حافلة',
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: GoogleFonts.cairo(
                    fontSize: 13.5,
                    fontWeight: FontWeight.w700,
                    color: AppTheme.textPrimary,
                  ),
                ),
                const SizedBox(height: 2),
                Text(
                  child.busStatus,
                  style: GoogleFonts.cairo(
                    fontSize: 11.5,
                    fontWeight: FontWeight.w500,
                    color: AppTheme.accentGreen,
                  ),
                ),
                const SizedBox(height: 12),
                SizedBox(
                  width: double.infinity,
                  height: 38,
                  child: OutlinedButton(
                    onPressed: () {
                      final routeTitle = child.busRouteName ?? 'حافلة رقم ٤ — التجمع الخامس';
                      context.push(
                        '/tracking?busId=bus-004-cairo&routeName=${Uri.encodeComponent(routeTitle)}',
                      );
                    },
                    style: OutlinedButton.styleFrom(
                      shape: RoundedRectangleBorder(
                        borderRadius: BorderRadius.circular(8),
                      ),
                      padding: EdgeInsets.zero,
                    ),
                    child: Text(
                      'عرض المسار',
                      style: GoogleFonts.cairo(
                        fontSize: 12.5,
                        fontWeight: FontWeight.w600,
                        color: AppTheme.primaryDark,
                      ),
                    ),
                  ),
                ),
              ],
            ),
          ),
        ),
      ],
    );
  }

  void _showTopUpDialog(BuildContext context, ChildSummary child) {
    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: AppTheme.surface,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
      ),
      builder: (ctx) => Padding(
        padding: EdgeInsets.only(
          left: 24,
          right: 24,
          top: 24,
          bottom: MediaQuery.of(ctx).viewInsets.bottom + 24,
        ),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              'شحن رصيد كانتين الطالب',
              style: GoogleFonts.cairo(
                fontSize: 18,
                fontWeight: FontWeight.w700,
              ),
            ),
            const SizedBox(height: 4),
            Text(
              'اختر المبلغ المطلوب شحنه لـ ${child.nameAr} (بوابة Paymob / Fawry)',
              style: GoogleFonts.cairo(
                fontSize: 13,
                color: AppTheme.textSecondary,
              ),
            ),
            const SizedBox(height: 20),
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceEvenly,
              children: [100, 250, 500].map((amount) {
                return OutlinedButton(
                  onPressed: () {
                    Navigator.pop(ctx);
                    ScaffoldMessenger.of(context).showSnackBar(
                      SnackBar(
                        content: Text('تم إنشاء طلب شحن بمبلغ $amount ج.م'),
                      ),
                    );
                  },
                  style: OutlinedButton.styleFrom(
                    minimumSize: const Size(90, 48),
                  ),
                  child: Text('$amount ج.م'),
                );
              }).toList(),
            ),
          ],
        ),
      ),
    );
  }
}

// ─────────────────────────────────────────────────────────────────────────────
//  4. Dynamic Curriculum Gradebook (Morphs based on Curriculum Track)
// ─────────────────────────────────────────────────────────────────────────────
class _CurriculumGradebookSection extends StatelessWidget {
  final ChildSummary child;

  const _CurriculumGradebookSection({required this.child});

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsetsDirectional.all(18),
      decoration: BoxDecoration(
        color: AppTheme.surface,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: AppTheme.border),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    'كشف الدرجات والتقييم الأكاديمي',
                    style: GoogleFonts.cairo(
                      fontSize: 16,
                      fontWeight: FontWeight.w700,
                      color: AppTheme.textPrimary,
                    ),
                  ),
                  Text(
                    _getTrackSubtitle(child.curriculumTrack),
                    style: GoogleFonts.cairo(
                      fontSize: 12,
                      color: AppTheme.textSecondary,
                    ),
                  ),
                ],
              ),
              _getCurriculumBadgeWidget(child.curriculumTrack),
            ],
          ),
          const SizedBox(height: 16),
          const Divider(),
          const SizedBox(height: 12),

          // Dynamically rendered subjects table
          ListView.separated(
            shrinkWrap: true,
            physics: const NeverScrollableScrollPhysics(),
            itemCount: child.grades.length,
            separatorBuilder: (context, index) => const Padding(
              padding: EdgeInsetsDirectional.symmetric(vertical: 8),
              child: Divider(color: AppTheme.borderSubtle),
            ),
            itemBuilder: (context, index) {
              final subject = child.grades[index];
              return _SubjectGradeRow(
                subject: subject,
                track: child.curriculumTrack,
              );
            },
          ),
        ],
      ),
    );
  }

  String _getTrackSubtitle(CurriculumTrack track) {
    switch (track) {
      case CurriculumTrack.igcse:
        return 'نظام كامبريدج البريطاني (حدود الدرجات A* إلى U)';
      case CurriculumTrack.national:
        return 'المنهج الوطني المصري للغات (تقديرات الوزارة الرسمية)';
      case CurriculumTrack.american:
        return 'نظام الدبلومة الأمريكية (معدل GPA من 4.0 ودرجات AP)';
    }
  }

  Widget _getCurriculumBadgeWidget(CurriculumTrack track) {
    switch (track) {
      case CurriculumTrack.igcse:
        return Container(
          padding: const EdgeInsetsDirectional.symmetric(
            horizontal: 8,
            vertical: 4,
          ),
          decoration: BoxDecoration(
            color: const Color(0xFFEFF6FF),
            borderRadius: BorderRadius.circular(6),
          ),
          child: Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              const Icon(Icons.verified, size: 14, color: Color(0xFF1D4ED8)),
              const SizedBox(width: 4),
              Text(
                'Cambridge Certified',
                style: GoogleFonts.inter(
                  fontSize: 10,
                  fontWeight: FontWeight.w600,
                  color: const Color(0xFF1D4ED8),
                ),
              ),
            ],
          ),
        );
      case CurriculumTrack.national:
        return Container(
          padding: const EdgeInsetsDirectional.symmetric(
            horizontal: 8,
            vertical: 4,
          ),
          decoration: BoxDecoration(
            color: const Color(0xFFECFDF5),
            borderRadius: BorderRadius.circular(6),
          ),
          child: Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              const Icon(Icons.school, size: 14, color: Color(0xFF047857)),
              const SizedBox(width: 4),
              Text(
                'معتمد وزارة التربية والتعليم',
                style: GoogleFonts.cairo(
                  fontSize: 10,
                  fontWeight: FontWeight.w600,
                  color: const Color(0xFF047857),
                ),
              ),
            ],
          ),
        );
      case CurriculumTrack.american:
        return Container(
          padding: const EdgeInsetsDirectional.symmetric(
            horizontal: 8,
            vertical: 4,
          ),
          decoration: BoxDecoration(
            color: const Color(0xFFFAF5FF),
            borderRadius: BorderRadius.circular(6),
          ),
          child: Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              const Icon(Icons.stars, size: 14, color: Color(0xFF6B21A8)),
              const SizedBox(width: 4),
              Text(
                'GPA 4.0 Scale',
                style: GoogleFonts.inter(
                  fontSize: 10,
                  fontWeight: FontWeight.w600,
                  color: const Color(0xFF6B21A8),
                ),
              ),
            ],
          ),
        );
    }
  }
}

class _SubjectGradeRow extends StatelessWidget {
  final AcademicSubjectGrade subject;
  final CurriculumTrack track;

  const _SubjectGradeRow({
    required this.subject,
    required this.track,
  });

  @override
  Widget build(BuildContext context) {
    return Row(
      mainAxisAlignment: MainAxisAlignment.spaceBetween,
      children: [
        // Subject Name
        Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                subject.subjectNameAr,
                style: GoogleFonts.cairo(
                  fontSize: 13.5,
                  fontWeight: FontWeight.w600,
                  color: AppTheme.textPrimary,
                ),
              ),
              Text(
                subject.subjectNameEn,
                style: GoogleFonts.inter(
                  fontSize: 11,
                  color: AppTheme.textMuted,
                ),
              ),
            ],
          ),
        ),

        // Track-specific score display
        _buildTrackGradeBadge(),
      ],
    );
  }

  Widget _buildTrackGradeBadge() {
    switch (track) {
      // 1. IGCSE: Cambridge Letter Grade (A*, A, B)
      case CurriculumTrack.igcse:
        final letter = subject.letterGrade ?? 'A';
        final isAStar = letter == 'A*';
        return Row(
          children: [
            Text(
              '${subject.score.toInt()}%',
              style: AppTheme.numericStyle(
                fontSize: 14,
                fontWeight: FontWeight.w500,
                color: AppTheme.textSecondary,
              ),
            ),
            const SizedBox(width: 8),
            Container(
              width: 38,
              height: 38,
              alignment: Alignment.center,
              decoration: BoxDecoration(
                color: isAStar
                    ? AppTheme.accentGreen
                    : AppTheme.primaryDark,
                borderRadius: BorderRadius.circular(8),
              ),
              child: Text(
                letter,
                style: GoogleFonts.inter(
                  fontSize: 14,
                  fontWeight: FontWeight.w800,
                  color: Colors.white,
                ),
              ),
            ),
          ],
        );

      // 2. Egyptian National: Egyptian MoE Official Appreciation (ممتاز، جيد جداً)
      case CurriculumTrack.national:
        final appreciation = subject.appreciationAr ?? 'ممتاز';
        final isMumtaz = appreciation == 'ممتاز';
        return Row(
          children: [
            Text(
              '${subject.score.toInt()} / ${subject.maxScore.toInt()}',
              style: AppTheme.numericStyle(
                fontSize: 14,
                fontWeight: FontWeight.w600,
                color: AppTheme.textPrimary,
              ),
            ),
            const SizedBox(width: 8),
            Container(
              padding: const EdgeInsetsDirectional.symmetric(
                horizontal: 8,
                vertical: 6,
              ),
              decoration: BoxDecoration(
                color: isMumtaz ? AppTheme.emeraldBg : AppTheme.borderSubtle,
                borderRadius: BorderRadius.circular(8),
                border: Border.all(
                  color: isMumtaz
                      ? AppTheme.accentGreen.withValues(alpha: 0.3)
                      : AppTheme.border,
                ),
              ),
              child: Text(
                appreciation,
                style: GoogleFonts.cairo(
                  fontSize: 11.5,
                  fontWeight: FontWeight.w700,
                  color: isMumtaz
                      ? AppTheme.accentGreen
                      : AppTheme.textSecondary,
                ),
              ),
            ),
          ],
        );

      // 3. American Track: 4.0 GPA Points + Letter
      case CurriculumTrack.american:
        return Row(
          children: [
            Column(
              crossAxisAlignment: CrossAxisAlignment.end,
              children: [
                Text(
                  'GPA ${subject.gpaPoints?.toStringAsFixed(1) ?? "4.0"}',
                  style: AppTheme.numericStyle(
                    fontSize: 13.5,
                    fontWeight: FontWeight.w700,
                    color: AppTheme.primaryDark,
                  ),
                ),
                Text(
                  '${subject.score.toInt()}%',
                  style: AppTheme.numericStyle(
                    fontSize: 11,
                    color: AppTheme.textMuted,
                  ),
                ),
              ],
            ),
            const SizedBox(width: 8),
            Container(
              width: 38,
              height: 38,
              alignment: Alignment.center,
              decoration: BoxDecoration(
                color: const Color(0xFF6B21A8),
                borderRadius: BorderRadius.circular(8),
              ),
              child: Text(
                subject.letterGrade ?? 'A',
                style: GoogleFonts.inter(
                  fontSize: 14,
                  fontWeight: FontWeight.w800,
                  color: Colors.white,
                ),
              ),
            ),
          ],
        );
    }
  }
}
