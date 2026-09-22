import 'dart:math' as math;
import 'package:flutter/material.dart';
import 'package:flutter_bloc/flutter_bloc.dart';
import 'package:flutter_map/flutter_map.dart';
import 'package:google_fonts/google_fonts.dart';
import '../../../core/di/injection.dart';
import '../../../core/network/socket_service.dart';
import '../../../core/theme/app_theme.dart';
import '../bloc/bus_tracking_bloc.dart';

/// Live Bus Tracking Map Screen for Parents
/// Integrates OpenStreetMap tiles via flutter_map, real-time WebSocket telemetry,
/// and a high-contrast Fintech floating bottom sheet with Cairo typography.
class LiveTrackingMap extends StatelessWidget {
  final String busId;
  final String routeName;

  const LiveTrackingMap({
    super.key,
    this.busId = 'bus-004-cairo',
    this.routeName = 'حافلة رقم ٤ — التجمع الخامس',
  });

  @override
  Widget build(BuildContext context) {
    return BlocProvider(
      create: (_) => BusTrackingBloc(
        socketService: getIt<SocketService>(),
        initialBusId: busId,
        initialRouteName: routeName,
      )..add(StartBusTrackingEvent(busId: busId, routeName: routeName)),
      child: const _LiveTrackingMapView(),
    );
  }
}

class _LiveTrackingMapView extends StatefulWidget {
  const _LiveTrackingMapView();

  @override
  State<_LiveTrackingMapView> createState() => _LiveTrackingMapViewState();
}

class _LiveTrackingMapViewState extends State<_LiveTrackingMapView> {
  final MapController _mapController = MapController();
  bool _autoCenter = true;

  @override
  Widget build(BuildContext context) {
    return Directionality(
      textDirection: TextDirection.rtl,
      child: Scaffold(
        backgroundColor: AppTheme.background,
        appBar: _buildAppBar(context),
        body: BlocConsumer<BusTrackingBloc, BusTrackingState>(
          listener: (context, state) {
            if (_autoCenter) {
              _mapController.move(state.currentLocation, _mapController.camera.zoom);
            }
          },
          builder: (context, state) {
            return Stack(
              children: [
                // ── 1. OpenStreetMap Tile Engine ───────────────────────────
                FlutterMap(
                  mapController: _mapController,
                  options: MapOptions(
                    initialCenter: state.currentLocation,
                    initialZoom: 15.0,
                    minZoom: 8.0,
                    maxZoom: 18.0,
                    onPositionChanged: (camera, hasGesture) {
                      if (hasGesture && _autoCenter) {
                        setState(() => _autoCenter = false);
                      }
                    },
                  ),
                  children: [
                    TileLayer(
                      urlTemplate: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
                      userAgentPackageName: 'com.safyedu.safy_edu',
                      maxZoom: 19,
                    ),

                    // Route lines (History + Projected)
                    PolylineLayer(
                      polylines: [
                        Polyline(
                          points: state.pathHistory,
                          strokeWidth: 4.0,
                          color: AppTheme.accentGreen,
                        ),
                        Polyline(
                          points: [state.currentLocation, state.schoolLocation],
                          strokeWidth: 2.5,
                          color: AppTheme.primaryDark.withValues(alpha: 0.45),
                          pattern: const StrokePattern.dotted(),
                        ),
                      ],
                    ),

                    // Markers
                    MarkerLayer(
                      markers: [
                        // School Destination Marker
                        Marker(
                          point: state.schoolLocation,
                          width: 48,
                          height: 48,
                          child: _buildSchoolMarker(),
                        ),

                        // Real-time Bus Vehicle Marker
                        Marker(
                          point: state.currentLocation,
                          width: 56,
                          height: 56,
                          child: _buildBusMarker(state.heading),
                        ),
                      ],
                    ),
                  ],
                ),

                // ── 2. Floating Map Action Buttons ──────────────────────────
                Positioned(
                  top: 16,
                  left: 16,
                  child: Column(
                    children: [
                      // Re-center on Bus Button
                      FloatingActionButton.small(
                        heroTag: 'recenter_btn',
                        backgroundColor: AppTheme.surface,
                        foregroundColor: _autoCenter
                            ? AppTheme.accentGreen
                            : AppTheme.primaryDark,
                        elevation: 2,
                        shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(12),
                          side: BorderSide(
                            color: _autoCenter
                                ? AppTheme.accentGreen
                                : AppTheme.border,
                            width: 1.5,
                          ),
                        ),
                        onPressed: () {
                          setState(() => _autoCenter = true);
                          _mapController.move(
                            state.currentLocation,
                            15.5,
                          );
                        },
                        child: const Icon(Icons.my_location_rounded, size: 20),
                      ),
                      const SizedBox(height: 10),

                      // Simulate Movement Button (For local interactive verification)
                      FloatingActionButton.small(
                        heroTag: 'simulate_btn',
                        backgroundColor: AppTheme.surface,
                        foregroundColor: AppTheme.primaryDark,
                        elevation: 2,
                        shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(12),
                          side: const BorderSide(color: AppTheme.border),
                        ),
                        tooltip: 'محاكاة حركة الحافلة',
                        onPressed: () => _simulateMovement(context, state),
                        child: const Icon(Icons.play_arrow_rounded, size: 22),
                      ),
                    ],
                  ),
                ),

                // ── 3. Live Telemetry Badge (Top Center) ───────────────────
                Positioned(
                  top: 16,
                  right: 16,
                  child: Container(
                    padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
                    decoration: BoxDecoration(
                      color: AppTheme.surface,
                      borderRadius: BorderRadius.circular(20),
                      border: Border.all(color: AppTheme.border),
                      boxShadow: [
                        BoxShadow(
                          color: Colors.black.withValues(alpha: 0.06),
                          blurRadius: 10,
                          offset: const Offset(0, 4),
                        ),
                      ],
                    ),
                    child: Row(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        Container(
                          width: 8,
                          height: 8,
                          decoration: const BoxDecoration(
                            color: AppTheme.accentGreen,
                            shape: BoxShape.circle,
                          ),
                        ),
                        const SizedBox(width: 8),
                        Text(
                          'تتبع حي ومباشر',
                          style: GoogleFonts.cairo(
                            fontSize: 12,
                            fontWeight: FontWeight.w600,
                            color: AppTheme.textPrimary,
                          ),
                        ),
                        const SizedBox(width: 6),
                        Text(
                          '${state.speed.toStringAsFixed(0)} كم/س',
                          style: AppTheme.numericStyle(
                            fontSize: 12,
                            fontWeight: FontWeight.w700,
                            color: AppTheme.accentGreen,
                          ),
                        ),
                      ],
                    ),
                  ),
                ),

                // ── 4. Floating Fintech Bottom Sheet ───────────────────────
                Positioned(
                  bottom: 16,
                  left: 16,
                  right: 16,
                  child: _buildFintechBottomSheet(context, state),
                ),
              ],
            );
          },
        ),
      ),
    );
  }

  PreferredSizeWidget _buildAppBar(BuildContext context) {
    return AppBar(
      backgroundColor: AppTheme.surface,
      surfaceTintColor: Colors.transparent,
      elevation: 0,
      title: Text(
        'تتبع مسار الحافلة',
        style: GoogleFonts.cairo(
          fontSize: 18,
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
    );
  }

  Widget _buildBusMarker(double heading) {
    return Transform.rotate(
      angle: heading * (math.pi / 180),
      child: Container(
        decoration: BoxDecoration(
          color: AppTheme.primaryDark,
          shape: BoxShape.circle,
          border: Border.all(color: Colors.white, width: 3),
          boxShadow: [
            BoxShadow(
              color: AppTheme.accentGreen.withValues(alpha: 0.4),
              blurRadius: 14,
              spreadRadius: 2,
            ),
          ],
        ),
        child: const Center(
          child: Icon(
            Icons.directions_bus_rounded,
            color: Colors.white,
            size: 26,
          ),
        ),
      ),
    );
  }

  Widget _buildSchoolMarker() {
    return Container(
      decoration: BoxDecoration(
        color: AppTheme.accentGreen,
        shape: BoxShape.circle,
        border: Border.all(color: Colors.white, width: 2.5),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: 0.2),
            blurRadius: 8,
            offset: const Offset(0, 3),
          ),
        ],
      ),
      child: const Center(
        child: Icon(
          Icons.school_rounded,
          color: Colors.white,
          size: 22,
        ),
      ),
    );
  }

  Widget _buildFintechBottomSheet(BuildContext context, BusTrackingState state) {
    return Container(
      padding: const EdgeInsets.all(20),
      decoration: BoxDecoration(
        color: AppTheme.surface,
        borderRadius: BorderRadius.circular(20),
        border: Border.all(color: AppTheme.border),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: 0.08),
            blurRadius: 20,
            offset: const Offset(0, 6),
          ),
        ],
      ),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          // Header: Route title & Arriving Soon ETA chip
          Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      state.routeName,
                      style: GoogleFonts.cairo(
                        fontSize: 16,
                        fontWeight: FontWeight.w700,
                        color: AppTheme.textPrimary,
                      ),
                    ),
                    const SizedBox(height: 2),
                    Row(
                      children: [
                        const Icon(
                          Icons.pin_drop_outlined,
                          size: 14,
                          color: AppTheme.textSecondary,
                        ),
                        const SizedBox(width: 4),
                        Text(
                          'المدرسة: أكاديمية صافي للتعليم الدولي',
                          style: GoogleFonts.cairo(
                            fontSize: 12,
                            color: AppTheme.textSecondary,
                          ),
                        ),
                      ],
                    ),
                  ],
                ),
              ),
              const SizedBox(width: 12),

              // ETA Indicator Badge (Fintech High-Contrast)
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 8),
                decoration: BoxDecoration(
                  color: AppTheme.emeraldBg,
                  borderRadius: BorderRadius.circular(12),
                  border: Border.all(
                    color: AppTheme.accentGreen.withValues(alpha: 0.3),
                  ),
                ),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.end,
                  children: [
                    Text(
                      'الوصول المتوقع',
                      style: GoogleFonts.cairo(
                        fontSize: 10,
                        fontWeight: FontWeight.w600,
                        color: AppTheme.accentGreen,
                      ),
                    ),
                    Row(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        Text(
                          '${state.etaMinutes}',
                          style: AppTheme.numericStyle(
                            fontSize: 18,
                            fontWeight: FontWeight.w800,
                            color: AppTheme.accentGreen,
                          ),
                        ),
                        const SizedBox(width: 3),
                        Text(
                          'دقائق',
                          style: GoogleFonts.cairo(
                            fontSize: 12,
                            fontWeight: FontWeight.w700,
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

          const SizedBox(height: 16),
          const Divider(height: 1, color: AppTheme.border),
          const SizedBox(height: 16),

          // Driver & Plate Info Row
          Row(
            children: [
              // Driver Avatar
              Container(
                width: 44,
                height: 44,
                decoration: BoxDecoration(
                  color: AppTheme.primaryDark,
                  borderRadius: BorderRadius.circular(12),
                ),
                child: const Center(
                  child: Icon(
                    Icons.person_rounded,
                    color: Colors.white,
                    size: 24,
                  ),
                ),
              ),
              const SizedBox(width: 12),

              // Driver Details
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      state.driverName,
                      style: GoogleFonts.cairo(
                        fontSize: 14,
                        fontWeight: FontWeight.w700,
                        color: AppTheme.textPrimary,
                      ),
                    ),
                    Row(
                      children: [
                        Text(
                          'لوحة الحافلة: ',
                          style: GoogleFonts.cairo(
                            fontSize: 12,
                            color: AppTheme.textSecondary,
                          ),
                        ),
                        Text(
                          state.plateNumber,
                          style: AppTheme.numericStyle(
                            fontSize: 13,
                            fontWeight: FontWeight.w700,
                            color: AppTheme.primaryDark,
                          ),
                        ),
                      ],
                    ),
                  ],
                ),
              ),

              // Driver Call Button (Minimum 48px touch target)
              Container(
                decoration: BoxDecoration(
                  color: AppTheme.surface,
                  borderRadius: BorderRadius.circular(12),
                  border: Border.all(color: AppTheme.border),
                ),
                child: IconButton(
                  icon: const Icon(
                    Icons.phone_outlined,
                    color: AppTheme.accentGreen,
                    size: 22,
                  ),
                  tooltip: 'اتصال بالسائق',
                  onPressed: () {
                    ScaffoldMessenger.of(context).showSnackBar(
                      SnackBar(
                        content: Text(
                          'جاري الاتصال بالسائق: ${state.driverPhone}',
                          style: GoogleFonts.cairo(),
                        ),
                        backgroundColor: AppTheme.primaryDark,
                      ),
                    );
                  },
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }

  void _simulateMovement(BuildContext context, BusTrackingState state) {
    // Generate next step towards school destination
    final currentLat = state.currentLocation.latitude;
    final currentLng = state.currentLocation.longitude;
    final targetLat = state.schoolLocation.latitude;
    final targetLng = state.schoolLocation.longitude;

    final nextLat = currentLat + (targetLat - currentLat) * 0.15;
    final nextLng = currentLng + (targetLng - currentLng) * 0.15;
    final newEta = math.max(1, state.etaMinutes - 1);

    context.read<BusTrackingBloc>().add(
          TelemetryReceivedEvent({
            'busId': state.busId,
            'lat': nextLat,
            'lng': nextLng,
            'speed': 48.0,
            'heading': 35.0,
            'etaMinutes': newEta,
          }),
        );
  }
}
