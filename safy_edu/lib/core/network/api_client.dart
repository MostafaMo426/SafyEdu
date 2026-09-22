import 'dart:async';
import 'package:dio/dio.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';

/// Central API Client configured with Dio, automatic JWT injection,
/// and automated 401 Unauthorized token rotation + request replay.
class ApiClient {
  static const String defaultBaseUrl = 'http://10.0.2.2:3000/api/v1';

  final Dio dio;
  final FlutterSecureStorage secureStorage;

  ApiClient({
    required this.secureStorage,
    String? baseUrl,
  }) : dio = Dio(
          BaseOptions(
            baseUrl: baseUrl ?? defaultBaseUrl,
            connectTimeout: const Duration(seconds: 15),
            receiveTimeout: const Duration(seconds: 15),
            headers: const {
              'Accept': 'application/json',
              'Content-Type': 'application/json',
            },
          ),
        ) {
    dio.interceptors.add(AuthInterceptor(
      dio: dio,
      secureStorage: secureStorage,
    ));
  }
}

/// Dio Interceptor handling:
/// 1. Pre-flight Bearer JWT injection and Tenant header
/// 2. Post-flight 401 interception: calls refresh endpoint, updates secure storage,
///    and automatically replays the original failed request seamlessly.
class AuthInterceptor extends QueuedInterceptor {
  final Dio dio;
  final FlutterSecureStorage secureStorage;

  static const String keyAccessToken = 'safy_access_token';
  static const String keyRefreshToken = 'safy_refresh_token';
  static const String keyTenantId = 'safy_tenant_id';

  AuthInterceptor({
    required this.dio,
    required this.secureStorage,
  });

  @override
  Future<void> onRequest(
    RequestOptions options,
    RequestInterceptorHandler handler,
  ) async {
    // Skip token injection for unauthenticated endpoints
    final isAuthRoute = options.path.contains('/auth/login') ||
        options.path.contains('/auth/refresh');

    if (!isAuthRoute) {
      final token = await secureStorage.read(key: keyAccessToken);
      final tenantId = await secureStorage.read(key: keyTenantId);

      if (token != null && token.isNotEmpty) {
        options.headers['Authorization'] = 'Bearer $token';
      }
      if (tenantId != null && tenantId.isNotEmpty) {
        options.headers['x-tenant-id'] = tenantId;
      }
    }

    return handler.next(options);
  }

  @override
  Future<void> onError(
    DioException err,
    ErrorInterceptorHandler handler,
  ) async {
    final response = err.response;
    final is401 = response?.statusCode == 401;
    final isRefreshRoute = err.requestOptions.path.contains('/auth/refresh');

    // If 401 is detected on a non-refresh route, attempt automatic token rotation
    if (is401 && !isRefreshRoute) {
      final refreshToken = await secureStorage.read(key: keyRefreshToken);

      if (refreshToken != null && refreshToken.isNotEmpty) {
        try {
          // Perform refresh using an isolated Dio instance to avoid recursive interceptor loops
          final refreshDio = Dio(
            BaseOptions(
              baseUrl: dio.options.baseUrl,
              connectTimeout: const Duration(seconds: 10),
              receiveTimeout: const Duration(seconds: 10),
            ),
          );

          final refreshResponse = await refreshDio.post(
            '/auth/refresh',
            data: {'refreshToken': refreshToken},
          );

          if (refreshResponse.statusCode == 200 ||
              refreshResponse.statusCode == 201) {
            final data = refreshResponse.data as Map<String, dynamic>;
            final newAccessToken = data['accessToken'] as String?;
            final newRefreshToken = data['refreshToken'] as String?;

            if (newAccessToken != null) {
              await secureStorage.write(
                key: keyAccessToken,
                value: newAccessToken,
              );
              if (newRefreshToken != null) {
                await secureStorage.write(
                  key: keyRefreshToken,
                  value: newRefreshToken,
                );
              }

              // Clone original request and replay with new access token
              final requestOptions = err.requestOptions;
              requestOptions.headers['Authorization'] = 'Bearer $newAccessToken';

              final retryResponse = await dio.fetch(requestOptions);
              return handler.resolve(retryResponse);
            }
          }
        } catch (_) {
          // Token refresh failed or expired — purge secure session
          await secureStorage.delete(key: keyAccessToken);
          await secureStorage.delete(key: keyRefreshToken);
        }
      }
    }

    return handler.next(err);
  }
}
