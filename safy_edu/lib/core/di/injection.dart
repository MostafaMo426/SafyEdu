import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:get_it/get_it.dart';
import '../network/api_client.dart';
import '../network/socket_service.dart';
import '../../features/auth/data/auth_repository.dart';
import '../../features/logistics/data/nfc_service.dart';
import '../../features/parent/bloc/sibling_selector_bloc.dart';

final GetIt getIt = GetIt.instance;

/// Initialize and configure service locator dependencies
Future<void> configureDependencies() async {
  // 1. External & Storage Services
  const secureStorage = FlutterSecureStorage();
  getIt.registerLazySingleton<FlutterSecureStorage>(() => secureStorage);

  // 2. Core Network Client (Dio + AuthInterceptor)
  getIt.registerLazySingleton<ApiClient>(
    () => ApiClient(secureStorage: getIt<FlutterSecureStorage>()),
  );

  // 3. Feature Repositories & Services
  getIt.registerLazySingleton<AuthRepository>(
    () => AuthRepository(
      apiClient: getIt<ApiClient>(),
      secureStorage: getIt<FlutterSecureStorage>(),
    ),
  );

  getIt.registerLazySingleton<SocketService>(
    () => SocketService(authRepository: getIt<AuthRepository>()),
  );

  getIt.registerLazySingleton<NfcService>(
    () => NfcService(apiClient: getIt<ApiClient>()),
  );

  // 4. Feature BLoCs
  getIt.registerFactory<SiblingSelectorBloc>(
    () => SiblingSelectorBloc(),
  );
}
