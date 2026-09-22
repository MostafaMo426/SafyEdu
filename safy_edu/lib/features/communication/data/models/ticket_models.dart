import 'package:equatable/equatable.dart';

/// Single message in a support ticket thread
class TicketMessage extends Equatable {
  final String id;
  final String ticketId;
  final String senderId;
  final String senderName;
  final String senderRole;
  final String content;
  final DateTime createdAt;

  const TicketMessage({
    required this.id,
    required this.ticketId,
    required this.senderId,
    required this.senderName,
    required this.senderRole,
    required this.content,
    required this.createdAt,
  });

  factory TicketMessage.fromJson(Map<String, dynamic> json) {
    return TicketMessage(
      id: json['id'] as String? ?? '',
      ticketId: json['ticketId'] as String? ?? '',
      senderId: json['senderId'] as String? ?? '',
      senderName: json['senderName'] as String? ?? 'الإدارة المدرسية',
      senderRole: json['senderRole'] as String? ?? 'STAFF',
      content: json['content'] as String? ?? '',
      createdAt: json['createdAt'] != null
          ? DateTime.tryParse(json['createdAt'].toString()) ?? DateTime.now()
          : DateTime.now(),
    );
  }

  @override
  List<Object?> get props => [id, ticketId, senderId, content, createdAt];
}

/// Administrative Support Ticket aligning with Phase 6 Backend
class SupportTicket extends Equatable {
  final String id;
  final String ticketNumber;
  final String subject;
  final String description;
  final String category;
  final String status;
  final String priority;
  final String? queueName;
  final String? studentName;
  final DateTime createdAt;
  final DateTime updatedAt;
  final List<TicketMessage> messages;

  const SupportTicket({
    required this.id,
    required this.ticketNumber,
    required this.subject,
    required this.description,
    required this.category,
    required this.status,
    required this.priority,
    this.queueName,
    this.studentName,
    required this.createdAt,
    required this.updatedAt,
    this.messages = const [],
  });

  factory SupportTicket.fromJson(Map<String, dynamic> json) {
    return SupportTicket(
      id: json['id'] as String? ?? '',
      ticketNumber: json['ticketNumber'] as String? ?? 'TCK-2026-0001',
      subject: json['subject'] as String? ?? '',
      description: json['description'] as String? ?? '',
      category: json['category'] as String? ?? 'GENERAL',
      status: json['status'] as String? ?? 'OPEN',
      priority: json['priority'] as String? ?? 'NORMAL',
      queueName: json['queue']?['name'] as String?,
      studentName: json['student'] != null
          ? '${json['student']['user']['firstNameAr']} ${json['student']['user']['lastNameAr']}'
          : null,
      createdAt: json['createdAt'] != null
          ? DateTime.tryParse(json['createdAt'].toString()) ?? DateTime.now()
          : DateTime.now(),
      updatedAt: json['updatedAt'] != null
          ? DateTime.tryParse(json['updatedAt'].toString()) ?? DateTime.now()
          : DateTime.now(),
      messages: (json['messages'] as List<dynamic>?)
              ?.map((m) => TicketMessage.fromJson(m as Map<String, dynamic>))
              .toList() ??
          [],
    );
  }

  SupportTicket copyWith({
    String? id,
    String? ticketNumber,
    String? subject,
    String? description,
    String? category,
    String? status,
    String? priority,
    String? queueName,
    String? studentName,
    DateTime? createdAt,
    DateTime? updatedAt,
    List<TicketMessage>? messages,
  }) {
    return SupportTicket(
      id: id ?? this.id,
      ticketNumber: ticketNumber ?? this.ticketNumber,
      subject: subject ?? this.subject,
      description: description ?? this.description,
      category: category ?? this.category,
      status: status ?? this.status,
      priority: priority ?? this.priority,
      queueName: queueName ?? this.queueName,
      studentName: studentName ?? this.studentName,
      createdAt: createdAt ?? this.createdAt,
      updatedAt: updatedAt ?? this.updatedAt,
      messages: messages ?? this.messages,
    );
  }

  @override
  List<Object?> get props => [
        id,
        ticketNumber,
        subject,
        category,
        status,
        priority,
        updatedAt,
        messages,
      ];
}

/// School-wide or department announcement broadcast
class Announcement extends Equatable {
  final String id;
  final String title;
  final String content;
  final String targetType;
  final String authorName;
  final DateTime createdAt;

  const Announcement({
    required this.id,
    required this.title,
    required this.content,
    required this.targetType,
    required this.authorName,
    required this.createdAt,
  });

  factory Announcement.fromJson(Map<String, dynamic> json) {
    return Announcement(
      id: json['id'] as String? ?? '',
      title: json['title'] as String? ?? '',
      content: json['content'] as String? ?? '',
      targetType: json['targetType'] as String? ?? 'school_wide',
      authorName: json['author'] != null
          ? '${json['author']['firstNameAr'] ?? ''} ${json['author']['lastNameAr'] ?? ''}'.trim()
          : 'إدارة المدرسة',
      createdAt: json['createdAt'] != null
          ? DateTime.tryParse(json['createdAt'].toString()) ?? DateTime.now()
          : DateTime.now(),
    );
  }

  @override
  List<Object?> get props => [id, title, content, targetType, createdAt];
}
