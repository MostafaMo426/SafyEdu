import 'package:go_router/go_router.dart';
import '../../features/parent/presentation/dashboard_screen.dart';
import '../../features/logistics/presentation/matron_scan_screen.dart';
import '../../features/logistics/presentation/live_tracking_map.dart';
import '../../features/auth/presentation/login_screen.dart';
import '../../features/canteen/presentation/pos_screen.dart';
import '../../features/content/presentation/content_hub_screen.dart';
import '../../features/content/presentation/vod_player_screen.dart';
import '../../features/content/presentation/pdf_viewer_screen.dart';
import '../../features/communication/presentation/inbox_screen.dart';
import '../../features/communication/presentation/ticket_thread_screen.dart';
import '../../features/academic/presentation/ptm_booking_screen.dart';

/// Declarative App Routing using GoRouter with deep-linking support
final GoRouter appRouter = GoRouter(
  initialLocation: '/',
  routes: [
    GoRoute(
      path: '/',
      name: 'dashboard',
      builder: (context, state) => const DashboardScreen(),
    ),
    GoRoute(
      path: '/login',
      name: 'login',
      builder: (context, state) => const LoginScreen(),
    ),
    GoRoute(
      path: '/tracking',
      name: 'live-tracking',
      builder: (context, state) {
        final busId =
            state.uri.queryParameters['busId'] ?? 'bus-004-cairo';
        final routeName = state.uri.queryParameters['routeName'] ??
            'حافلة رقم ٤ — التجمع الخامس';
        return LiveTrackingMap(
          busId: busId,
          routeName: routeName,
        );
      },
    ),
    GoRoute(
      path: '/canteen-pos',
      name: 'canteen-pos',
      builder: (context, state) => const PosScreen(),
    ),
    GoRoute(
      path: '/content',
      name: 'content-hub',
      builder: (context, state) => const ContentHubScreen(),
    ),
    GoRoute(
      path: '/vod-player',
      name: 'vod-player',
      builder: (context, state) {
        final videoId = state.uri.queryParameters['videoId'] ?? 'vid-001';
        final title = state.uri.queryParameters['title'] ??
            'الفيزياء: الحركة والقوى والتسارع';
        final subject = state.uri.queryParameters['subject'] ??
            'الفيزياء المتقدمة (Physics 0625)';
        final teacherName =
            state.uri.queryParameters['teacherName'] ?? 'أ. طارق جلال';
        return VodPlayerScreen(
          videoId: videoId,
          title: title,
          subject: subject,
          teacherName: teacherName,
        );
      },
    ),
    GoRoute(
      path: '/pdf-viewer',
      name: 'pdf-viewer',
      builder: (context, state) {
        final docId = state.uri.queryParameters['docId'] ?? 'doc-001';
        final title = state.uri.queryParameters['title'] ??
            'كتاب الفيزياء المعتمد (نسخة مائية)';
        return PdfViewerScreen(
          docId: docId,
          title: title,
        );
      },
    ),
    GoRoute(
      path: '/inbox',
      name: 'inbox',
      builder: (context, state) => const InboxScreen(),
    ),
    GoRoute(
      path: '/ticket/:ticketId',
      name: 'ticket-thread',
      builder: (context, state) {
        final ticketId = state.pathParameters['ticketId'] ?? 'ticket-001';
        return TicketThreadScreen(ticketId: ticketId);
      },
    ),
    GoRoute(
      path: '/ptm',
      name: 'ptm-booking',
      builder: (context, state) => const PtmBookingScreen(),
    ),
    GoRoute(
      path: '/matron/scan',
      name: 'matron-scan',
      builder: (context, state) {
        final busId = state.uri.queryParameters['busId'] ?? 'bus-route-004-cairo';
        final routeName = state.uri.queryParameters['routeName'] ??
            'حافلة رقم ٤ — التجمع الخامس';
        return MatronScanScreen(
          busId: busId,
          routeName: routeName,
        );
      },
    ),
  ],
);
