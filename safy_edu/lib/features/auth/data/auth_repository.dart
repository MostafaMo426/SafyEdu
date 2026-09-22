import 'dart:convert';
import 'package:dio/dio.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import '../../../core/network/api_client.dart';

/// User representation returned by the backend authentication endpoints
class AuthUser {
  final String id;
  final String email;
  final String firstNameAr;
  final String lastNameAr;
  final String? firstNameEn;
  final String? lastNameEn;
  final String? tenantId;
  final List<String> roles;

  const AuthUser({
    required this.id,
    required this.email,
    required this.firstNameAr,
    required this.lastNameAr,
    this.firstNameEn,
    this.lastNameEn,
    this.tenantId,
    required this.roles,
  });

  String get fullNameAr => '$firstNameAr $lastNameAr';
  String get fullNameEn => '${firstNameEn ?? ''} ${lastNameEn ?? ''}'.trim();

  factory AuthUser.fromJson(Map<String, dynamic> json) {
    return AuthUser(
      id: json['id'] as String? ?? '',
      email: json['email'] as String? ?? '',
      firstNameAr: json['firstNameAr'] as String? ?? '',
      lastNameAr: json['lastNameAr'] as String? ?? '',
      firstNameEn: json['firstNameEn'] as String?,
      lastNameEn: json['lastNameEn'] as String?,
      tenantId: json['tenantId'] as String?,
      roles: (json['roles'] as List<dynamic>?)
              ?.map((e) => e.toString())
              .toList() ??
          [],
    );
  }

  Map<String, dynamic> toJson() => {
        'id': id,
        'email': email,
        'firstNameAr': firstNameAr,
        'lastNameAr': lastNameAr,
        'firstNameEn': firstNameEn,
        'lastNameEn': lastNameEn,
        'tenantId': tenantId,
        'roles': roles,
      };
}

/// Authentication Repository handling login, token rotation, logout,
/// and secure persistence via flutter_secure_storage.
class AuthRepository {
  final ApiClient apiClient;
  final FlutterSecureStorage secureStorage;

  static const String _keyUser = 'safy_auth_user';

  AuthRepository({
    required this.apiClient,
    required this.secureStorage,
  });

  Dio get _dio => apiClient.dio;

  /// Authenticate with email & password against NestJS backend (/api/v1/auth/login)
  Future<AuthUser> login({
    required String email,
    required String password,
  }) async {
    try {
      final response = await _dio.post(
        '/auth/login',
        data: {
          'email': email.trim().toLowerCase(),
          'password': password,
        },
      );

      final data = response.data as Map<String, dynamic>;
      final accessToken = data['accessToken'] as String;
      final refreshToken = data['refreshToken'] as String;
      final userJson = data['user'] as Map<String, dynamic>;
      final user = AuthUser.fromJson(userJson);

      // Persist credentials securely
      await secureStorage.write(
        key: AuthInterceptor.keyAccessToken,
        value: accessToken,
      );
      await secureStorage.write(
        key: AuthInterceptor.keyRefreshToken,
        value: refreshToken,
      );
      if (user.tenantId != null) {
        await secureStorage.write(
          key: AuthInterceptor.keyTenantId,
          value: user.tenantId,
        );
      }
      await secureStorage.write(
        key: _keyUser,
        value: jsonEncode(user.toJson()),
      );

      return user;
    } on DioException catch (dioErr) {
      final message = dioErr.response?.data?['message'] ?? 'فشل تسجيل الدخول';
      throw Exception(message.toString());
    }
  }

  /// Manually trigger token refresh
  Future<bool> refreshToken() async {
    final refreshToken =
        await secureStorage.read(key: AuthInterceptor.keyRefreshToken);
    if (refreshToken == null || refreshToken.isEmpty) return false;

    try {
      final response = await _dio.post(
        '/auth/refresh',
        data: {'refreshToken': refreshToken},
      );

      if (response.statusCode == 200 || response.statusCode == 201) {
        final data = response.data as Map<String, dynamic>;
        final newAccessToken = data['accessToken'] as String?;
        final newRefreshToken = data['refreshToken'] as String?;

        if (newAccessToken != null) {
          await secureStorage.write(
            key: AuthInterceptor.keyAccessToken,
            value: newAccessToken,
          );
        }
        if (newRefreshToken != null) {
          await secureStorage.write(
            key: AuthInterceptor.keyRefreshToken,
            value: newRefreshToken,
          );
        }
        return true;
      }
    } catch (_) {
      await logout();
    }
    return false;
  }

  /// Sign out: purge local storage and optional remote session termination
  Future<void> logout() async {
    try {
      final refreshToken =
          await secureStorage.read(key: AuthInterceptor.keyRefreshToken);
      if (refreshToken != null) {
        await _dio.post(
          '/auth/logout',
          data: {'refreshToken': refreshToken},
        );
      }
    } catch (_) {
      // Best-effort remote logout
    } finally {
      await secureStorage.delete(key: AuthInterceptor.keyAccessToken);
      await secureStorage.delete(key: AuthInterceptor.keyRefreshToken);
      await secureStorage.delete(key: AuthInterceptor.keyTenantId);
      await secureStorage.delete(key: _keyUser);
    }
  }

  /// Verify if an authenticated session exists
  Future<bool> isAuthenticated() async {
    final token =
        await secureStorage.read(key: AuthInterceptor.keyAccessToken);
    return token != null && token.isNotEmpty;
  }

  /// Retrieve currently persisted user
  Future<AuthUser?> getCurrentUser() async {
    final raw = await secureStorage.read(key: _keyUser);
    if (raw == null || raw.isEmpty) return null;
    try {
      return AuthUser.fromJson(jsonDecode(raw) as Map<String, dynamic>);
    } catch (_) {
      return null;
    }
  }

  Future<String?> getAccessToken() =>
      secureStorage.read(key: AuthInterceptor.keyAccessToken);

  Future<String?> getTenantId() =>
      secureStorage.read(key: AuthInterceptor.keyTenantId);
}
