import 'package:go_router/go_router.dart';
import '../../features/parent/presentation/dashboard_screen.dart';
import '../../features/logistics/presentation/matron_scan_screen.dart';
import '../../features/auth/presentation/login_screen.dart';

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
