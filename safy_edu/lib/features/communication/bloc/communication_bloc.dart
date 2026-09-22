import 'dart:async';
import 'package:dio/dio.dart';
import 'package:equatable/equatable.dart';
import 'package:flutter_bloc/flutter_bloc.dart';
import '../../../core/network/api_client.dart';
import '../../../core/network/socket_service.dart';
import '../data/models/ticket_models.dart';

// ── Events ───────────────────────────────────────────────────────────────────
abstract class CommunicationEvent extends Equatable {
  const CommunicationEvent();

  @override
  List<Object?> get props => [];
}

class LoadInboxEvent extends CommunicationEvent {}

class CreateTicketEvent extends CommunicationEvent {
  final String subject;
  final String description;
  final String category;
  final String? studentId;
  final String priority;

  const CreateTicketEvent({
    required this.subject,
    required this.description,
    required this.category,
    this.studentId,
    this.priority = 'NORMAL',
  });

  @override
  List<Object?> get props => [subject, description, category, studentId, priority];
}

class AddTicketReplyEvent extends CommunicationEvent {
  final String ticketId;
  final String content;

  const AddTicketReplyEvent({
    required this.ticketId,
    required this.content,
  });

  @override
  List<Object?> get props => [ticketId, content];
}

class SelectTicketEvent extends CommunicationEvent {
  final String ticketId;
  const SelectTicketEvent(this.ticketId);

  @override
  List<Object?> get props => [ticketId];
}

class AnnouncementReceivedEvent extends CommunicationEvent {
  final Announcement announcement;
  const AnnouncementReceivedEvent(this.announcement);

  @override
  List<Object?> get props => [announcement];
}

// ── States ───────────────────────────────────────────────────────────────────
enum CommunicationStatus { initial, loading, loaded, error, ticketCreated }

class CommunicationState extends Equatable {
  final CommunicationStatus status;
  final List<SupportTicket> tickets;
  final List<Announcement> announcements;
  final SupportTicket? selectedTicket;
  final String? errorMessage;

  const CommunicationState({
    required this.status,
    required this.tickets,
    required this.announcements,
    this.selectedTicket,
    this.errorMessage,
  });

  factory CommunicationState.initial() {
    final now = DateTime.now();

    final defaultTickets = [
      SupportTicket(
        id: 'ticket-001',
        ticketNumber: 'TCK-2026-0042',
        subject: 'استفسار عن موعد الاختبار التجريبي لمادة الفيزياء',
        description: 'نرجو توضيح موعد الاختبار التجريبي الأول لمنهج IGCSE Physics 0625',
        category: 'ACADEMIC',
        status: 'WAITING_ON_PARENT',
        priority: 'NORMAL',
        queueName: 'قسم الشهادة البريطانية (IGCSE)',
        studentName: 'عمر بركات',
        createdAt: now.subtract(const Duration(hours: 4)),
        updatedAt: now.subtract(const Duration(hours: 1)),
        messages: [
          TicketMessage(
            id: 'msg-1',
            ticketId: 'ticket-001',
            senderId: 'parent-1',
            senderName: 'أ. هشام بركات (ولي أمر)',
            senderRole: 'PARENT',
            content: 'السلام عليكم، نرجو معرفة جدول الاختبار التجريبي لشهر أكتوبر.',
            createdAt: now.subtract(const Duration(hours: 4)),
          ),
          TicketMessage(
            id: 'msg-2',
            ticketId: 'ticket-001',
            senderId: 'teacher-1',
            senderName: 'أ. طارق جلال (رئيس قسم الفيزياء)',
            senderRole: 'TEACHER',
            content: 'أهلاً بك يا فندم. سيعقد الاختبار يوم الثلاثاء القادم الساعة ٩ صباحاً في القاعة الرئيسية. هل تم استلام مذكرة المراجعة؟',
            createdAt: now.subtract(const Duration(hours: 1)),
          ),
        ],
      ),
      SupportTicket(
        id: 'ticket-002',
        ticketNumber: 'TCK-2026-0038',
        subject: 'تغيير محطة نزول الطالبة سلمى بركات',
        description: 'طلب تعديل نقطة نزول الحافلة رقم ٤ لتكون عند البوابة رقم ٢ التجمع الخامس',
        category: 'TRANSPORT',
        status: 'OPEN',
        priority: 'HIGH',
        queueName: 'إدارة النقل والحافلات المدرسية',
        studentName: 'سلمى بركات',
        createdAt: now.subtract(const Duration(days: 1)),
        updatedAt: now.subtract(const Duration(minutes: 30)),
        messages: [
          TicketMessage(
            id: 'msg-3',
            ticketId: 'ticket-002',
            senderId: 'parent-1',
            senderName: 'أ. هشام بركات (ولي أمر)',
            senderRole: 'PARENT',
            content: 'يرجى العلم بأنه تم تغيير محل الإقامة مؤقتاً ونرجو النزول عند نقطة التجمع الجديدة.',
            createdAt: now.subtract(const Duration(days: 1)),
          ),
        ],
      ),
      SupportTicket(
        id: 'ticket-003',
        ticketNumber: 'TCK-2026-0019',
        subject: 'إيصال سداد القسط الأول للرسوم الدراسية',
        description: 'تم سداد المصروفات الدراسية عبر بوابة فوري ونرجو تأكيد القيد',
        category: 'FINANCE',
        status: 'RESOLVED',
        priority: 'NORMAL',
        queueName: 'الإدارة المالية والحسابات',
        studentName: 'يوسف بركات',
        createdAt: now.subtract(const Duration(days: 5)),
        updatedAt: now.subtract(const Duration(days: 4)),
        messages: [
          TicketMessage(
            id: 'msg-4',
            ticketId: 'ticket-003',
            senderId: 'parent-1',
            senderName: 'أ. هشام بركات (ولي أمر)',
            senderRole: 'PARENT',
            content: 'تم الدفع بنجاح ورقم المعاملة هو FAWRY-9918237.',
            createdAt: now.subtract(const Duration(days: 5)),
          ),
          TicketMessage(
            id: 'msg-5',
            ticketId: 'ticket-003',
            senderId: 'admin-1',
            senderName: 'إدارة الحسابات المدرسية',
            senderRole: 'STAFF',
            content: 'تم التحقق من المعاملة وقيد الرسوم بالمحفظة الإلكترونية. تم حل التذكرة.',
            createdAt: now.subtract(const Duration(days: 4)),
          ),
        ],
      ),
    ];

    final defaultAnnouncements = [
      Announcement(
        id: 'ann-001',
        title: 'فتح باب حجز مواعيد لقاء أولياء الأمور والمعلمين (PTM)',
        content: 'نحيطكم علماً ببدء التسجيل الإلكتروني لجلسات مؤتمر أولياء الأمور عبر التطبيق. يرجى الدخول على قسم الحجز واختيار الموعد المناسب مع معلمي المواد.',
        targetType: 'school_wide',
        authorName: 'إدارة شؤون الطلاب',
        createdAt: now.subtract(const Duration(hours: 2)),
      ),
      Announcement(
        id: 'ann-002',
        title: 'تأخير مؤقت لمدة ١٥ دقيقة في خط سير حافلة رقم ٤',
        content: 'نظراً لإجراء أعمال صيانة على محور التسعين الجنوبي، ستصل الحافلة متأخرة بمقدار ١٥ دقيقة عن الموعد المعتاد.',
        targetType: 'bus_route_specific',
        authorName: 'مسؤول الحركة والنقل',
        createdAt: now.subtract(const Duration(hours: 5)),
      ),
    ];

    return CommunicationState(
      status: CommunicationStatus.loaded,
      tickets: defaultTickets,
      announcements: defaultAnnouncements,
      selectedTicket: defaultTickets.first,
    );
  }

  CommunicationState copyWith({
    CommunicationStatus? status,
    List<SupportTicket>? tickets,
    List<Announcement>? announcements,
    SupportTicket? selectedTicket,
    String? errorMessage,
  }) {
    return CommunicationState(
      status: status ?? this.status,
      tickets: tickets ?? this.tickets,
      announcements: announcements ?? this.announcements,
      selectedTicket: selectedTicket ?? this.selectedTicket,
      errorMessage: errorMessage ?? this.errorMessage,
    );
  }

  @override
  List<Object?> get props => [
        status,
        tickets,
        announcements,
        selectedTicket,
        errorMessage,
      ];
}

// ── BLoC Implementation ──────────────────────────────────────────────────────
class CommunicationBloc extends Bloc<CommunicationEvent, CommunicationState> {
  final ApiClient apiClient;
  final SocketService socketService;
  StreamSubscription<Map<String, dynamic>>? _notificationSub;

  CommunicationBloc({
    required this.apiClient,
    required this.socketService,
  }) : super(CommunicationState.initial()) {
    on<LoadInboxEvent>(_onLoadInbox);
    on<CreateTicketEvent>(_onCreateTicket);
    on<AddTicketReplyEvent>(_onAddReply);
    on<SelectTicketEvent>(_onSelectTicket);
    on<AnnouncementReceivedEvent>(_onAnnouncementReceived);

    // Subscribe to live broadcast announcements via WebSocket
    _notificationSub = socketService.notifications.listen((data) {
      if (data['event'] == 'announcement' || data.containsKey('title')) {
        add(AnnouncementReceivedEvent(Announcement.fromJson(data)));
      }
    });
  }

  Dio get _dio => apiClient.dio;

  Future<void> _onLoadInbox(
      LoadInboxEvent event, Emitter<CommunicationState> emit) async {
    try {
      emit(state.copyWith(status: CommunicationStatus.loading));

      // Attempt to fetch from backend endpoints
      final announcementsRes = await _dio.get('/announcements');
      final announcementsData = announcementsRes.data as List<dynamic>;
      final remoteAnnouncements = announcementsData
          .map((a) => Announcement.fromJson(a as Map<String, dynamic>))
          .toList();

      emit(state.copyWith(
        status: CommunicationStatus.loaded,
        announcements: remoteAnnouncements.isNotEmpty
            ? remoteAnnouncements
            : state.announcements,
      ));
    } catch (_) {
      // Offline fallback maintains current state
      emit(state.copyWith(status: CommunicationStatus.loaded));
    }
  }

  Future<void> _onCreateTicket(
      CreateTicketEvent event, Emitter<CommunicationState> emit) async {
    final newTicketNumber =
        'TCK-2026-${(state.tickets.length + 43).toString().padLeft(4, '0')}';
    final now = DateTime.now();

    final localTicket = SupportTicket(
      id: 'ticket-local-${now.millisecondsSinceEpoch}',
      ticketNumber: newTicketNumber,
      subject: event.subject,
      description: event.description,
      category: event.category,
      status: 'OPEN',
      priority: event.priority,
      queueName: _resolveQueueName(event.category),
      studentName: 'عمر بركات',
      createdAt: now,
      updatedAt: now,
      messages: [
        TicketMessage(
          id: 'msg-init-${now.millisecondsSinceEpoch}',
          ticketId: 'ticket-local-${now.millisecondsSinceEpoch}',
          senderId: 'parent-current',
          senderName: 'أ. هشام بركات (ولي أمر)',
          senderRole: 'PARENT',
          content: event.description,
          createdAt: now,
        ),
      ],
    );

    final updatedTickets = [localTicket, ...state.tickets];
    emit(state.copyWith(
      tickets: updatedTickets,
      selectedTicket: localTicket,
      status: CommunicationStatus.ticketCreated,
    ));

    try {
      await _dio.post(
        '/support/ticket',
        data: {
          'subject': event.subject,
          'description': event.description,
          'category': event.category,
          'studentId': event.studentId,
        },
      );
    } catch (_) {
      // Preserved in local optimistic state
    }
  }

  Future<void> _onAddReply(
      AddTicketReplyEvent event, Emitter<CommunicationState> emit) async {
    final now = DateTime.now();
    final newMsg = TicketMessage(
      id: 'msg-reply-${now.millisecondsSinceEpoch}',
      ticketId: event.ticketId,
      senderId: 'parent-current',
      senderName: 'أ. هشام بركات (ولي أمر)',
      senderRole: 'PARENT',
      content: event.content,
      createdAt: now,
    );

    final updatedTickets = state.tickets.map((ticket) {
      if (ticket.id == event.ticketId) {
        final newMessages = List<TicketMessage>.from(ticket.messages)..add(newMsg);
        // Automatic state transition: Parent reply sets status to OPEN
        return ticket.copyWith(
          messages: newMessages,
          status: 'OPEN',
          updatedAt: now,
        );
      }
      return ticket;
    }).toList();

    SupportTicket? updatedSelected = state.selectedTicket;
    if (updatedSelected != null && updatedSelected.id == event.ticketId) {
      updatedSelected = updatedTickets.firstWhere((t) => t.id == event.ticketId);
    }

    emit(state.copyWith(
      tickets: updatedTickets,
      selectedTicket: updatedSelected,
    ));

    try {
      await _dio.post(
        '/support/ticket/${event.ticketId}/message',
        data: {'content': event.content},
      );
    } catch (_) {
      // Retained in optimistic state
    }
  }

  void _onSelectTicket(
      SelectTicketEvent event, Emitter<CommunicationState> emit) {
    final ticket = state.tickets.firstWhere(
      (t) => t.id == event.ticketId,
      orElse: () => state.tickets.first,
    );
    emit(state.copyWith(selectedTicket: ticket));
  }

  void _onAnnouncementReceived(
      AnnouncementReceivedEvent event, Emitter<CommunicationState> emit) {
    final updatedAnnouncements = [event.announcement, ...state.announcements];
    emit(state.copyWith(announcements: updatedAnnouncements));
  }

  String _resolveQueueName(String category) {
    switch (category) {
      case 'ACADEMIC':
        return 'قسم الشهادة البريطانية (IGCSE)';
      case 'TRANSPORT':
        return 'إدارة النقل والحافلات المدرسية';
      case 'FINANCE':
        return 'الإدارة المالية والحسابات';
      case 'CLINIC':
        return 'العيادة والرعاية الصحية';
      default:
        return 'خدمة أولياء الأمور العامة';
    }
  }

  @override
  Future<void> close() {
    _notificationSub?.cancel();
    return super.close();
  }
}
