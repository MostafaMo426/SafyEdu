import 'package:equatable/equatable.dart';

/// Single 10-minute slot in a Parent-Teacher Meeting (PTM) cycle
class PtmSlot extends Equatable {
  final String id;
  final String cycleId;
  final String teacherName;
  final String teacherSubject;
  final DateTime startTime;
  final DateTime endTime;
  final String timeLabel;
  final String status; // 'AVAILABLE', 'BOOKED', 'LOCKED'
  final String? meetingUrl;

  const PtmSlot({
    required this.id,
    required this.cycleId,
    required this.teacherName,
    required this.teacherSubject,
    required this.startTime,
    required this.endTime,
    required this.timeLabel,
    required this.status,
    this.meetingUrl,
  });

  bool get isAvailable => status == 'AVAILABLE';

  PtmSlot copyWith({
    String? id,
    String? cycleId,
    String? teacherName,
    String? teacherSubject,
    DateTime? startTime,
    DateTime? endTime,
    String? timeLabel,
    String? status,
    String? meetingUrl,
  }) {
    return PtmSlot(
      id: id ?? this.id,
      cycleId: cycleId ?? this.cycleId,
      teacherName: teacherName ?? this.teacherName,
      teacherSubject: teacherSubject ?? this.teacherSubject,
      startTime: startTime ?? this.startTime,
      endTime: endTime ?? this.endTime,
      timeLabel: timeLabel ?? this.timeLabel,
      status: status ?? this.status,
      meetingUrl: meetingUrl ?? this.meetingUrl,
    );
  }

  factory PtmSlot.fromJson(Map<String, dynamic> json) {
    return PtmSlot(
      id: json['id'] as String? ?? '',
      cycleId: json['cycleId'] as String? ?? '',
      teacherName: json['teacherName'] as String? ?? 'أ. طارق جلال',
      teacherSubject: json['teacherSubject'] as String? ?? 'الفيزياء المتقدمة',
      startTime: json['startTime'] != null
          ? DateTime.tryParse(json['startTime'].toString()) ?? DateTime.now()
          : DateTime.now(),
      endTime: json['endTime'] != null
          ? DateTime.tryParse(json['endTime'].toString()) ?? DateTime.now()
          : DateTime.now(),
      timeLabel: json['timeLabel'] as String? ?? '٠٤:٠٠ م',
      status: json['status'] as String? ?? 'AVAILABLE',
      meetingUrl: json['meetingUrl'] as String?,
    );
  }

  @override
  List<Object?> get props => [id, cycleId, status, timeLabel];
}
