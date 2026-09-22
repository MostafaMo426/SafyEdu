import 'dart:typed_data';
import 'package:dio/dio.dart';
import 'package:nfc_manager/nfc_manager.dart';
import 'package:nfc_manager/nfc_manager_android.dart';
import 'package:nfc_manager/nfc_manager_ios.dart';
import '../../../core/network/api_client.dart';

/// Boarding status enumeration aligning with SafyEdu Phase 2 Logistics Engine
enum BoardingActionStatus {
  boardedPickup,
  boardedDropoff,
  alreadyBoarded,
  wrongBus,
  unrecognizedTag,
  error,
}

/// Boarding response data structure
class BoardingResult {
  final BoardingActionStatus status;
  final String? studentId;
  final String? studentName;
  final String? studentCode;
  final String message;
  final DateTime timestamp;

  const BoardingResult({
    required this.status,
    this.studentId,
    this.studentName,
    this.studentCode,
    required this.message,
    required this.timestamp,
  });

  factory BoardingResult.fromJson(Map<String, dynamic> json) {
    final statusStr = json['status'] as String? ?? '';
    BoardingActionStatus status;
    switch (statusStr.toUpperCase()) {
      case 'BOARDED_PICKUP':
      case 'PICKUP_TO_SCHOOL':
        status = BoardingActionStatus.boardedPickup;
        break;
      case 'BOARDED_DROPOFF':
      case 'DROPOFF_TO_HOME':
        status = BoardingActionStatus.boardedDropoff;
        break;
      case 'ALREADY_BOARDED':
        status = BoardingActionStatus.alreadyBoarded;
        break;
      case 'WRONG_BUS':
        status = BoardingActionStatus.wrongBus;
        break;
      default:
        status = BoardingActionStatus.boardedPickup;
    }

    return BoardingResult(
      status: status,
      studentId: json['studentId'] as String?,
      studentName: json['studentName'] as String?,
      studentCode: json['studentCode'] as String?,
      message: json['message'] as String? ?? 'تم تسجيل الصعود بنجاح',
      timestamp: json['timestamp'] != null
          ? DateTime.tryParse(json['timestamp'].toString()) ?? DateTime.now()
          : DateTime.now(),
    );
  }
}

/// Matron NFC Service utilizing nfc_manager to scan student physical NFC tags
/// (Mifare Classic, Mifare Ultralight, NTAG215) and trigger POST /api/v1/logistics/board
class NfcService {
  final ApiClient apiClient;
  final NfcManager _nfcManager;

  bool _isSessionActive = false;
  bool get isSessionActive => _isSessionActive;

  NfcService({
    required this.apiClient,
    NfcManager? nfcManager,
  }) : _nfcManager = nfcManager ?? NfcManager.instance;

  Dio get _dio => apiClient.dio;

  /// Check hardware availability on device
  Future<bool> isNfcAvailable() async {
    try {
      final availability = await _nfcManager.checkAvailability();
      return availability == NfcAvailability.enabled;
    } catch (_) {
      return false;
    }
  }

  /// Start reading NFC tags continuously for bus boarding
  Future<void> startBoardingScanner({
    required String busId,
    required double currentLatitude,
    required double currentLongitude,
    required Function(BoardingResult result) onBoardingSuccess,
    required Function(String errorMessage) onError,
  }) async {
    final available = await isNfcAvailable();
    if (!available) {
      onError('خاصية NFC غير متوفرة أو معطلة في هذا الهاتف');
      return;
    }

    if (_isSessionActive) {
      await stopScanner();
    }

    _isSessionActive = true;

    await _nfcManager.startSession(
      pollingOptions: {
        NfcPollingOption.iso14443,
        NfcPollingOption.iso15693,
        NfcPollingOption.iso18092,
      },
      onDiscovered: (NfcTag tag) async {
        try {
          final tagUid = extractTagUid(tag);
          if (tagUid == null || tagUid.isEmpty) {
            onError('تعذر قراءة معرف بطاقة الطالب');
            return;
          }

          // Trigger backend boarding endpoint
          final result = await processStudentBoarding(
            studentNfcUid: tagUid,
            busId: busId,
            latitude: currentLatitude,
            longitude: currentLongitude,
          );

          onBoardingSuccess(result);
        } catch (e) {
          onError(e.toString());
        }
      },
    );
  }

  /// Stop active NFC scanning session
  Future<void> stopScanner() async {
    if (_isSessionActive) {
      try {
        await _nfcManager.stopSession();
      } catch (_) {}
      _isSessionActive = false;
    }
  }

  /// Call backend POST /api/v1/logistics/board
  Future<BoardingResult> processStudentBoarding({
    required String studentNfcUid,
    required String busId,
    required double latitude,
    required double longitude,
  }) async {
    try {
      final response = await _dio.post(
        '/logistics/board',
        data: {
          'studentNfcUid': studentNfcUid,
          'busId': busId,
          'lat': latitude,
          'lng': longitude,
        },
      );

      final data = response.data as Map<String, dynamic>;
      return BoardingResult.fromJson(data);
    } on DioException catch (dioErr) {
      final status = dioErr.response?.statusCode;
      final errorMsg = dioErr.response?.data?['message']?.toString() ??
          'فشل تسجيل صعود الطالب';

      if (status == 400 || status == 404) {
        return BoardingResult(
          status: BoardingActionStatus.wrongBus,
          message: errorMsg,
          timestamp: DateTime.now(),
        );
      } else if (status == 409) {
        return BoardingResult(
          status: BoardingActionStatus.alreadyBoarded,
          message: errorMsg,
          timestamp: DateTime.now(),
        );
      }

      throw Exception(errorMsg);
    }
  }

  /// Extract hex UID from cross-platform NFC tag instances
  static String? extractTagUid(NfcTag tag) {
    // 1. Android Tag identification (NfcTagAndroid contains raw byte id)
    final androidTag = NfcTagAndroid.from(tag);
    if (androidTag != null && androidTag.id.isNotEmpty) {
      return _bytesToHex(androidTag.id);
    }

    // 2. iOS Tag identification (MiFare, ISO 7816, ISO 15693)
    final miFareIos = MiFareIos.from(tag);
    if (miFareIos != null && miFareIos.identifier.isNotEmpty) {
      return _bytesToHex(miFareIos.identifier);
    }

    final iso7816Ios = Iso7816Ios.from(tag);
    if (iso7816Ios != null && iso7816Ios.identifier.isNotEmpty) {
      return _bytesToHex(iso7816Ios.identifier);
    }

    final iso15693Ios = Iso15693Ios.from(tag);
    if (iso15693Ios != null && iso15693Ios.identifier.isNotEmpty) {
      return _bytesToHex(iso15693Ios.identifier);
    }

    return null;
  }

  /// Start a single tag read session (used for Canteen POS checkout)
  Future<void> scanSingleTag({
    required Function(String nfcUid) onTagScanned,
    required Function(String errorMessage) onError,
  }) async {
    final available = await isNfcAvailable();
    if (!available) {
      onError('خاصية NFC غير متوفرة أو معطلة في هذا الجهاز');
      return;
    }

    try {
      _isSessionActive = true;
      await _nfcManager.startSession(
        pollingOptions: {
          NfcPollingOption.iso14443,
          NfcPollingOption.iso15693,
        },
        onDiscovered: (NfcTag tag) async {
          final uid = extractTagUid(tag);
          if (uid != null && uid.isNotEmpty) {
            await stopScanner();
            onTagScanned(uid);
          } else {
            onError('تعذر قراءة معرف البطاقة، يرجى المحاولة مجدداً');
          }
        },
      );
    } catch (e) {
      _isSessionActive = false;
      onError('حدث خطأ أثناء قراءة الشريحة: ${e.toString()}');
    }
  }

  static String _bytesToHex(Uint8List bytes) {
    return bytes
        .map((b) => b.toRadixString(16).padLeft(2, '0').toUpperCase())
        .join(':');
  }
}
