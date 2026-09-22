import 'package:equatable/equatable.dart';
import 'package:flutter/material.dart';

/// Represents a purchasable food or beverage item in the school canteen
class CanteenItem extends Equatable {
  final String id;
  final String nameAr;
  final String nameEn;
  final double price;
  final String category;
  final List<String> allergens;
  final IconData icon;

  const CanteenItem({
    required this.id,
    required this.nameAr,
    required this.nameEn,
    required this.price,
    required this.category,
    this.allergens = const [],
    this.icon = Icons.restaurant_rounded,
  });

  factory CanteenItem.fromJson(Map<String, dynamic> json) {
    return CanteenItem(
      id: json['id'] as String? ?? '',
      nameAr: json['nameAr'] as String? ?? '',
      nameEn: json['nameEn'] as String? ?? '',
      price: (json['price'] as num?)?.toDouble() ?? 0.0,
      category: json['category'] as String? ?? 'عام',
      allergens: (json['allergens'] as List<dynamic>?)
              ?.map((e) => e.toString())
              .toList() ??
          [],
      icon: _categoryIcon(json['category'] as String?),
    );
  }

  static IconData _categoryIcon(String? category) {
    switch (category) {
      case 'ساندوتشات':
      case 'وجبات':
        return Icons.lunch_dining_rounded;
      case 'مشروبات':
        return Icons.local_drink_rounded;
      case 'سناكس صحي':
      case 'فواكه':
        return Icons.eco_rounded;
      default:
        return Icons.fastfood_rounded;
    }
  }

  @override
  List<Object?> get props => [id, nameAr, nameEn, price, category, allergens];
}

/// Represents a line item inside the cashier's active shopping cart
class CartItem extends Equatable {
  final CanteenItem item;
  final int quantity;

  const CartItem({
    required this.item,
    required this.quantity,
  });

  double get lineTotal => item.price * quantity;

  CartItem copyWith({
    CanteenItem? item,
    int? quantity,
  }) {
    return CartItem(
      item: item ?? this.item,
      quantity: quantity ?? this.quantity,
    );
  }

  Map<String, dynamic> toApiItem() => {
        'itemId': item.id,
        'qty': quantity,
      };

  @override
  List<Object?> get props => [item, quantity];
}

/// Result returned from NestJS backend POST /api/v1/canteen/purchase
class CanteenPurchaseResult extends Equatable {
  final bool success;
  final String? transactionId;
  final double totalAmount;
  final double newBalance;
  final String? studentName;
  final String message;
  final DateTime timestamp;

  const CanteenPurchaseResult({
    required this.success,
    this.transactionId,
    required this.totalAmount,
    required this.newBalance,
    this.studentName,
    required this.message,
    required this.timestamp,
  });

  factory CanteenPurchaseResult.fromJson(Map<String, dynamic> json) {
    return CanteenPurchaseResult(
      success: json['success'] as bool? ?? true,
      transactionId: json['transactionId'] as String?,
      totalAmount: (json['totalAmount'] as num?)?.toDouble() ?? 0.0,
      newBalance: (json['newBalance'] as num?)?.toDouble() ?? 0.0,
      studentName: json['studentName'] as String?,
      message: json['message'] as String? ?? 'تم خصم المبلغ من رصيد الطالب بنجاح',
      timestamp: DateTime.now(),
    );
  }

  @override
  List<Object?> get props => [
        success,
        transactionId,
        totalAmount,
        newBalance,
        studentName,
        message,
        timestamp,
      ];
}
