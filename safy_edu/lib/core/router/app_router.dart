import 'package:go_router/go_router.dart';
import '../../features/parent/presentation/dashboard_screen.dart';
import '../../features/logistics/presentation/matron_scan_screen.dart';
import '../../features/logistics/presentation/live_tracking_map.dart';
import '../../features/auth/presentation/login_screen.dart';
import '../../features/canteen/presentation/pos_screen.dart';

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
