import 'dart:async';
import 'package:socket_io_client/socket_io_client.dart' as io;
import '../../features/auth/data/auth_repository.dart';

/// Real-Time WebSocket Service connecting to SafyEdu backend Redis-backed Gateway (/bus-tracking)
class SocketService {
  static const String defaultGatewayUrl = 'http://10.0.2.2:3000/bus-tracking';

  final AuthRepository authRepository;
  final String gatewayUrl;

  io.Socket? _socket;
  bool _isConnected = false;
  bool get isConnected => _isConnected;

  final _locationUpdateController =
      StreamController<Map<String, dynamic>>.broadcast();
  Stream<Map<String, dynamic>> get locationUpdates =>
      _locationUpdateController.stream;

  /// Alias for locationUpdates aligning with CTO directive naming
  Stream<Map<String, dynamic>> get telemetryStream =>
      _locationUpdateController.stream;

  final _notificationController =
      StreamController<Map<String, dynamic>>.broadcast();
  Stream<Map<String, dynamic>> get notifications =>
      _notificationController.stream;

  SocketService({
    required this.authRepository,
    this.gatewayUrl = defaultGatewayUrl,
  });

  /// Inject local telemetry update (useful for demo/simulation or testing)
  void emitLocalTelemetry(Map<String, dynamic> payload) {
    _locationUpdateController.add(payload);
  }

  /// Connect to the WebSocket gateway with JWT authentication
  Future<void> connect() async {
    if (_socket != null && _isConnected) return;

    final token = await authRepository.getAccessToken();

    _socket = io.io(
      gatewayUrl,
      io.OptionBuilder()
          .setTransports(['websocket', 'polling'])
          .enableAutoConnect()
          .enableReconnection()
          .setReconnectionDelay(2000)
          .setAuth({'token': token ?? ''})
          .build(),
    );

    _socket?.onConnect((_) {
      _isConnected = true;
    });

    _socket?.onDisconnect((_) {
      _isConnected = false;
    });

    // Listen for live bus location updates from driver
    _socket?.on('location_update', (data) {
      if (data is Map<String, dynamic>) {
        _locationUpdateController.add(data);
      }
    });

    _socket?.on('telemetry_update', (data) {
      if (data is Map<String, dynamic>) {
        _locationUpdateController.add(data);
      }
    });

    // Listen for parent alerts (boarding, announcements)
    _socket?.on('parent_notification', (data) {
      if (data is Map<String, dynamic>) {
        _notificationController.add(data);
      }
    });
  }

  /// Join a specific bus route tracking room (e.g., "bus_route_{routeId}")
  void joinBusRouteRoom(String routeId) {
    _socket?.emit('join_route', {'routeId': routeId});
  }

  /// Leave bus route room
  void leaveBusRouteRoom(String routeId) {
    _socket?.emit('leave_route', {'routeId': routeId});
  }

  /// Disconnect socket connection
  void disconnect() {
    _socket?.disconnect();
    _socket?.dispose();
    _socket = null;
    _isConnected = false;
  }

  void dispose() {
    disconnect();
    _locationUpdateController.close();
    _notificationController.close();
  }
}
