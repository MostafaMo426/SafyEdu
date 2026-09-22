import 'dart:async';
import 'package:equatable/equatable.dart';
import 'package:flutter_bloc/flutter_bloc.dart';
import 'package:latlong2/latlong.dart';
import '../../../core/network/socket_service.dart';

// ── Events ───────────────────────────────────────────────────────────────────
abstract class BusTrackingEvent extends Equatable {
  const BusTrackingEvent();

  @override
  List<Object?> get props => [];
}

class StartBusTrackingEvent extends BusTrackingEvent {
  final String busId;
  final String routeName;

  const StartBusTrackingEvent({
    required this.busId,
    required this.routeName,
  });

  @override
  List<Object?> get props => [busId, routeName];
}

class TelemetryReceivedEvent extends BusTrackingEvent {
  final Map<String, dynamic> data;

  const TelemetryReceivedEvent(this.data);

  @override
  List<Object?> get props => [data];
}

class StopBusTrackingEvent extends BusTrackingEvent {}

// ── State ────────────────────────────────────────────────────────────────────
class BusTrackingState extends Equatable {
  final String busId;
  final String routeName;
  final LatLng currentLocation;
  final LatLng schoolLocation;
  final List<LatLng> pathHistory;
  final double speed;
  final double heading;
  final int etaMinutes;
  final String driverName;
  final String driverPhone;
  final String plateNumber;
  final bool isLive;
  final DateTime lastUpdate;

  const BusTrackingState({
    required this.busId,
    required this.routeName,
    required this.currentLocation,
    required this.schoolLocation,
    required this.pathHistory,
    required this.speed,
    required this.heading,
    required this.etaMinutes,
    required this.driverName,
    required this.driverPhone,
    required this.plateNumber,
    required this.isLive,
    required this.lastUpdate,
  });

  factory BusTrackingState.initial({
    String busId = 'bus-004-cairo',
    String routeName = 'حافلة رقم ٤ — التجمع الخامس',
  }) {
    // Default initial location: South 90th St, New Cairo
    final initialPos = const LatLng(30.0131, 31.4320);
    final schoolPos = const LatLng(30.0245, 31.4485);

    return BusTrackingState(
      busId: busId,
      routeName: routeName,
      currentLocation: initialPos,
      schoolLocation: schoolPos,
      pathHistory: [initialPos],
      speed: 42.5,
      heading: 45.0,
      etaMinutes: 8,
      driverName: 'عم إبراهيم الشناوي',
      driverPhone: '+201012345678',
      plateNumber: 'ب ر ق ٤ ٩ ٢',
      isLive: true,
      lastUpdate: DateTime.now(),
    );
  }

  BusTrackingState copyWith({
    String? busId,
    String? routeName,
    LatLng? currentLocation,
    LatLng? schoolLocation,
    List<LatLng>? pathHistory,
    double? speed,
    double? heading,
    int? etaMinutes,
    String? driverName,
    String? driverPhone,
    String? plateNumber,
    bool? isLive,
    DateTime? lastUpdate,
  }) {
    return BusTrackingState(
      busId: busId ?? this.busId,
      routeName: routeName ?? this.routeName,
      currentLocation: currentLocation ?? this.currentLocation,
      schoolLocation: schoolLocation ?? this.schoolLocation,
      pathHistory: pathHistory ?? this.pathHistory,
      speed: speed ?? this.speed,
      heading: heading ?? this.heading,
      etaMinutes: etaMinutes ?? this.etaMinutes,
      driverName: driverName ?? this.driverName,
      driverPhone: driverPhone ?? this.driverPhone,
      plateNumber: plateNumber ?? this.plateNumber,
      isLive: isLive ?? this.isLive,
      lastUpdate: lastUpdate ?? this.lastUpdate,
    );
  }

  @override
  List<Object?> get props => [
        busId,
        routeName,
        currentLocation,
        schoolLocation,
        pathHistory,
        speed,
        heading,
        etaMinutes,
        driverName,
        driverPhone,
        plateNumber,
        isLive,
        lastUpdate,
      ];
}

// ── BLoC Implementation ──────────────────────────────────────────────────────
class BusTrackingBloc extends Bloc<BusTrackingEvent, BusTrackingState> {
  final SocketService socketService;
  StreamSubscription<Map<String, dynamic>>? _telemetrySub;

  BusTrackingBloc({
    required this.socketService,
    String initialBusId = 'bus-004-cairo',
    String initialRouteName = 'حافلة رقم ٤ — التجمع الخامس',
  }) : super(BusTrackingState.initial(
          busId: initialBusId,
          routeName: initialRouteName,
        )) {
    on<StartBusTrackingEvent>(_onStartTracking);
    on<TelemetryReceivedEvent>(_onTelemetryReceived);
    on<StopBusTrackingEvent>(_onStopTracking);
  }

  Future<void> _onStartTracking(
    StartBusTrackingEvent event,
    Emitter<BusTrackingState> emit,
  ) async {
    emit(state.copyWith(
      busId: event.busId,
      routeName: event.routeName,
      isLive: true,
    ));

    // Connect to WebSocket gateway and join the route room
    await socketService.connect();
    socketService.joinBusRouteRoom(event.busId);

    // Cancel any previous subscription
    await _telemetrySub?.cancel();

    // Listen to real-time telemetry stream
    _telemetrySub = socketService.telemetryStream.listen((data) {
      add(TelemetryReceivedEvent(data));
    });
  }

  void _onTelemetryReceived(
    TelemetryReceivedEvent event,
    Emitter<BusTrackingState> emit,
  ) {
    final data = event.data;

    // Filter if data belongs to a specific bus and matches
    if (data.containsKey('busId') && data['busId'] != state.busId) {
      return;
    }

    final lat = (data['lat'] as num?)?.toDouble() ??
        (data['latitude'] as num?)?.toDouble();
    final lng = (data['lng'] as num?)?.toDouble() ??
        (data['longitude'] as num?)?.toDouble();
    final speed = (data['speed'] as num?)?.toDouble() ?? state.speed;
    final heading = (data['heading'] as num?)?.toDouble() ?? state.heading;
    final eta = (data['etaMinutes'] as num?)?.toInt() ?? state.etaMinutes;

    if (lat != null && lng != null) {
      final newPoint = LatLng(lat, lng);
      final updatedHistory = List<LatLng>.from(state.pathHistory)..add(newPoint);

      emit(state.copyWith(
        currentLocation: newPoint,
        pathHistory: updatedHistory,
        speed: speed,
        heading: heading,
        etaMinutes: eta,
        isLive: true,
        lastUpdate: DateTime.now(),
      ));
    }
  }

  void _onStopTracking(
    StopBusTrackingEvent event,
    Emitter<BusTrackingState> emit,
  ) {
    _telemetrySub?.cancel();
    socketService.leaveBusRouteRoom(state.busId);
    emit(state.copyWith(isLive: false));
  }

  @override
  Future<void> close() {
    _telemetrySub?.cancel();
    return super.close();
  }
}
