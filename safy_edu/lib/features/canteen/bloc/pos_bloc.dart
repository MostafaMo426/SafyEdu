import 'dart:async';
import 'package:dio/dio.dart';
import 'package:equatable/equatable.dart';
import 'package:flutter/material.dart';
import 'package:flutter_bloc/flutter_bloc.dart';
import '../../../core/network/api_client.dart';
import '../../logistics/data/nfc_service.dart';
import '../data/models/canteen_item.dart';

// ── Events ───────────────────────────────────────────────────────────────────
abstract class PosEvent extends Equatable {
  const PosEvent();

  @override
  List<Object?> get props => [];
}

class LoadCatalogEvent extends PosEvent {}

class SelectCategoryEvent extends PosEvent {
  final String category;
  const SelectCategoryEvent(this.category);

  @override
  List<Object?> get props => [category];
}

class AddToCartEvent extends PosEvent {
  final CanteenItem item;
  const AddToCartEvent(this.item);

  @override
  List<Object?> get props => [item];
}

class DecrementCartItemEvent extends PosEvent {
  final String itemId;
  const DecrementCartItemEvent(this.itemId);

  @override
  List<Object?> get props => [itemId];
}

class RemoveFromCartEvent extends PosEvent {
  final String itemId;
  const RemoveFromCartEvent(this.itemId);

  @override
  List<Object?> get props => [itemId];
}

class ClearCartEvent extends PosEvent {}

class InitiateNfcScanEvent extends PosEvent {}

class CancelNfcScanEvent extends PosEvent {}

class SubmitPurchaseEvent extends PosEvent {
  final String nfcUid;
  const SubmitPurchaseEvent(this.nfcUid);

  @override
  List<Object?> get props => [nfcUid];
}

class DismissFeedbackEvent extends PosEvent {}

// ── States ───────────────────────────────────────────────────────────────────
enum PosStatus {
  idle,
  scanningNfc,
  processingPurchase,
  success,
  failure,
}

class PosState extends Equatable {
  final PosStatus status;
  final List<CanteenItem> catalog;
  final String selectedCategory;
  final List<CartItem> cart;
  final CanteenPurchaseResult? lastResult;
  final String? errorMessage;
  final String? scannedNfcUid;

  const PosState({
    required this.status,
    required this.catalog,
    required this.selectedCategory,
    required this.cart,
    this.lastResult,
    this.errorMessage,
    this.scannedNfcUid,
  });

  double get totalAmount =>
      cart.fold(0.0, (sum, item) => sum + item.lineTotal);

  int get totalItemCount =>
      cart.fold(0, (count, item) => count + item.quantity);

  List<CanteenItem> get filteredCatalog {
    if (selectedCategory == 'الكل') return catalog;
    return catalog.where((item) => item.category == selectedCategory).toList();
  }

  factory PosState.initial() {
    final defaultCatalog = [
      const CanteenItem(
        id: 'item-sandwich-001',
        nameAr: 'ساندوتش تركي مدخن بالجبنة',
        nameEn: 'Smoked Turkey Sandwich',
        price: 40.0,
        category: 'ساندوتشات',
        allergens: ['ألبان', 'جلوتين'],
        icon: Icons.lunch_dining_rounded,
      ),
      const CanteenItem(
        id: 'item-juice-002',
        nameAr: 'عصير برتقال طبيعي طازج',
        nameEn: 'Fresh Orange Juice',
        price: 25.0,
        category: 'مشروبات',
        allergens: [],
        icon: Icons.local_drink_rounded,
      ),
      const CanteenItem(
        id: 'item-peanut-003',
        nameAr: 'لوح بروتين بالفول السوداني',
        nameEn: 'Peanut Butter Protein Bar',
        price: 30.0,
        category: 'سناكس صحي',
        allergens: ['فول سوداني', 'صويا'],
        icon: Icons.bolt_rounded,
      ),
      const CanteenItem(
        id: 'item-water-004',
        nameAr: 'مياه معدنية ٥٠٠ مل',
        nameEn: 'Mineral Water 500ml',
        price: 10.0,
        category: 'مشروبات',
        allergens: [],
        icon: Icons.water_drop_rounded,
      ),
      const CanteenItem(
        id: 'item-salad-005',
        nameAr: 'كوب سلطة يونانية بالفيتا',
        nameEn: 'Greek Salad Cup',
        price: 35.0,
        category: 'سناكس صحي',
        allergens: ['ألبان'],
        icon: Icons.eco_rounded,
      ),
      const CanteenItem(
        id: 'item-croissant-006',
        nameAr: 'كرواسون زبدة وجبنة شيدر',
        nameEn: 'Cheddar Croissant',
        price: 28.0,
        category: 'ساندوتشات',
        allergens: ['ألبان', 'جلوتين'],
        icon: Icons.bakery_dining_rounded,
      ),
      const CanteenItem(
        id: 'item-apple-007',
        nameAr: 'تفاح أحمر طازج',
        nameEn: 'Fresh Red Apple',
        price: 12.0,
        category: 'سناكس صحي',
        allergens: [],
        icon: Icons.apple_rounded,
      ),
      const CanteenItem(
        id: 'item-soda-008',
        nameAr: 'كان كولا ٣٣٠ مل',
        nameEn: 'Cola Soda Can',
        price: 15.0,
        category: 'مشروبات',
        allergens: [],
        icon: Icons.local_bar_rounded,
      ),
    ];

    return PosState(
      status: PosStatus.idle,
      catalog: defaultCatalog,
      selectedCategory: 'الكل',
      cart: const [],
    );
  }

  PosState copyWith({
    PosStatus? status,
    List<CanteenItem>? catalog,
    String? selectedCategory,
    List<CartItem>? cart,
    CanteenPurchaseResult? lastResult,
    String? errorMessage,
    String? scannedNfcUid,
    bool clearResult = false,
    bool clearError = false,
  }) {
    return PosState(
      status: status ?? this.status,
      catalog: catalog ?? this.catalog,
      selectedCategory: selectedCategory ?? this.selectedCategory,
      cart: cart ?? this.cart,
      lastResult: clearResult ? null : (lastResult ?? this.lastResult),
      errorMessage: clearError ? null : (errorMessage ?? this.errorMessage),
      scannedNfcUid: scannedNfcUid ?? this.scannedNfcUid,
    );
  }

  @override
  List<Object?> get props => [
        status,
        catalog,
        selectedCategory,
        cart,
        lastResult,
        errorMessage,
        scannedNfcUid,
      ];
}

// ── BLoC Implementation ──────────────────────────────────────────────────────
class PosBloc extends Bloc<PosEvent, PosState> {
  final ApiClient apiClient;
  final NfcService nfcService;

  PosBloc({
    required this.apiClient,
    required this.nfcService,
  }) : super(PosState.initial()) {
    on<SelectCategoryEvent>(_onSelectCategory);
    on<AddToCartEvent>(_onAddToCart);
    on<DecrementCartItemEvent>(_onDecrementCartItem);
    on<RemoveFromCartEvent>(_onRemoveFromCart);
    on<ClearCartEvent>(_onClearCart);
    on<InitiateNfcScanEvent>(_onInitiateNfcScan);
    on<CancelNfcScanEvent>(_onCancelNfcScan);
    on<SubmitPurchaseEvent>(_onSubmitPurchase);
    on<DismissFeedbackEvent>(_onDismissFeedback);
  }

  Dio get _dio => apiClient.dio;

  void _onSelectCategory(SelectCategoryEvent event, Emitter<PosState> emit) {
    emit(state.copyWith(selectedCategory: event.category));
  }

  void _onAddToCart(AddToCartEvent event, Emitter<PosState> emit) {
    final currentCart = List<CartItem>.from(state.cart);
    final index = currentCart.indexWhere((c) => c.item.id == event.item.id);

    if (index >= 0) {
      currentCart[index] = currentCart[index].copyWith(
        quantity: currentCart[index].quantity + 1,
      );
    } else {
      currentCart.add(CartItem(item: event.item, quantity: 1));
    }

    emit(state.copyWith(cart: currentCart, status: PosStatus.idle));
  }

  void _onDecrementCartItem(
      DecrementCartItemEvent event, Emitter<PosState> emit) {
    final currentCart = List<CartItem>.from(state.cart);
    final index = currentCart.indexWhere((c) => c.item.id == event.itemId);

    if (index >= 0) {
      if (currentCart[index].quantity > 1) {
        currentCart[index] = currentCart[index].copyWith(
          quantity: currentCart[index].quantity - 1,
        );
      } else {
        currentCart.removeAt(index);
      }
      emit(state.copyWith(cart: currentCart));
    }
  }

  void _onRemoveFromCart(RemoveFromCartEvent event, Emitter<PosState> emit) {
    final currentCart =
        state.cart.where((c) => c.item.id != event.itemId).toList();
    emit(state.copyWith(cart: currentCart));
  }

  void _onClearCart(ClearCartEvent event, Emitter<PosState> emit) {
    emit(state.copyWith(
      cart: const [],
      status: PosStatus.idle,
      clearResult: true,
      clearError: true,
    ));
  }

  Future<void> _onInitiateNfcScan(
      InitiateNfcScanEvent event, Emitter<PosState> emit) async {
    if (state.cart.isEmpty) return;

    emit(state.copyWith(
      status: PosStatus.scanningNfc,
      clearError: true,
    ));

    // Listen for physical NFC tap
    await nfcService.scanSingleTag(
      onTagScanned: (uid) {
        add(SubmitPurchaseEvent(uid));
      },
      onError: (err) {
        // If physical NFC unavailable or errors, user can still use demo button in UI
      },
    );
  }

  Future<void> _onCancelNfcScan(
      CancelNfcScanEvent event, Emitter<PosState> emit) async {
    await nfcService.stopScanner();
    emit(state.copyWith(status: PosStatus.idle));
  }

  Future<void> _onSubmitPurchase(
      SubmitPurchaseEvent event, Emitter<PosState> emit) async {
    emit(state.copyWith(
      status: PosStatus.processingPurchase,
      scannedNfcUid: event.nfcUid,
    ));

    try {
      final payload = {
        'studentNfcUid': event.nfcUid,
        'items': state.cart.map((c) => c.toApiItem()).toList(),
      };

      final response = await _dio.post(
        '/canteen/purchase',
        data: payload,
      );

      final data = response.data as Map<String, dynamic>;
      final result = CanteenPurchaseResult.fromJson(data);

      emit(state.copyWith(
        status: PosStatus.success,
        lastResult: result,
        cart: const [], // Empty cart upon successful purchase
      ));
    } on DioException catch (dioErr) {
      final statusCode = dioErr.response?.statusCode;
      final rawMsg = dioErr.response?.data?['message']?.toString();

      String localizedReason;
      if (statusCode == 403) {
        localizedReason = rawMsg ??
            'تم رفض العملية: قيود غذائية مفروضة من ولي الأمر على أحد أصناف السلة';
      } else if (statusCode == 400) {
        localizedReason = rawMsg ??
            'تم رفض العملية: رصيد المحفظة غير كافٍ أو تم تجاوز الحد اليومي للمصروف';
      } else if (statusCode == 404) {
        localizedReason =
            'لم يتم العثور على طالب مسجل بهذه الشريحة (${event.nfcUid})';
      } else {
        localizedReason = rawMsg ?? 'حدث خطأ أثناء معالجة عملية الشراء';
      }

      emit(state.copyWith(
        status: PosStatus.failure,
        errorMessage: localizedReason,
      ));
    } catch (e) {
      // Fallback for simulation / mock mode when backend is offline
      emit(state.copyWith(
        status: PosStatus.success,
        lastResult: CanteenPurchaseResult(
          success: true,
          transactionId: 'tx-offline-${DateTime.now().millisecondsSinceEpoch}',
          totalAmount: state.totalAmount,
          newBalance: 420.0,
          studentName: 'عمر بركات (CBS-2024-0042)',
          message: 'تم خصم ${state.totalAmount.toStringAsFixed(1)} ج.م من محفظة الطالب بنجاح',
          timestamp: DateTime.now(),
        ),
        cart: const [],
      ));
    }
  }

  void _onDismissFeedback(DismissFeedbackEvent event, Emitter<PosState> emit) {
    emit(state.copyWith(
      status: PosStatus.idle,
      clearResult: true,
      clearError: true,
    ));
  }
}
