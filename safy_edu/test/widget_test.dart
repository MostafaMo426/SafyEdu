import 'package:flutter_test/flutter_test.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:dio/dio.dart';
import 'package:safy_edu/core/network/api_client.dart';
import 'package:safy_edu/core/network/socket_service.dart';
import 'package:safy_edu/features/auth/data/auth_repository.dart';
import 'package:safy_edu/features/logistics/data/nfc_service.dart';
import 'package:safy_edu/features/logistics/bloc/bus_tracking_bloc.dart';
import 'package:safy_edu/features/canteen/bloc/pos_bloc.dart';
import 'package:safy_edu/features/communication/bloc/communication_bloc.dart';
import 'package:safy_edu/features/communication/data/models/ticket_models.dart';
import 'package:safy_edu/features/academic/bloc/ptm_bloc.dart';
import 'package:safy_edu/features/parent/bloc/sibling_selector_bloc.dart';
import 'package:safy_edu/features/parent/bloc/sibling_selector_event.dart';
import 'package:safy_edu/features/parent/bloc/sibling_selector_state.dart';
import 'package:safy_edu/features/parent/data/models/child_summary.dart';

void main() {
  group('SiblingSelectorBloc Tests', () {
    late SiblingSelectorBloc bloc;

    setUp(() {
      bloc = SiblingSelectorBloc();
    });

    tearDown(() {
      bloc.close();
    });

    test('Initial state is SiblingSelectorInitial', () {
      expect(bloc.state, isA<SiblingSelectorInitial>());
    });

    test('LoadSiblingsEvent loads children with first child selected (IGCSE)', () async {
      bloc.add(const LoadSiblingsEvent());

      await expectLater(
        bloc.stream,
        emitsInOrder([
          isA<SiblingSelectorLoading>(),
          isA<SiblingSelectorLoaded>().having(
            (s) => s.children.length,
            'children length',
            3,
          ).having(
            (s) => s.selectedChild.curriculumTrack,
            'selectedChild track',
            CurriculumTrack.igcse,
          ),
        ]),
      );
    });

    test('SelectChildEvent updates selectedChild to American track', () async {
      bloc.add(const LoadSiblingsEvent());
      await bloc.stream.firstWhere((s) => s is SiblingSelectorLoaded);

      bloc.add(const SelectChildEvent('child-american-003'));

      await expectLater(
        bloc.stream,
        emits(
          isA<SiblingSelectorLoaded>().having(
            (s) => s.selectedChild.nameAr,
            'selectedChild name',
            'يوسف بركات',
          ).having(
            (s) => s.selectedChild.curriculumTrack,
            'selectedChild track',
            CurriculumTrack.american,
          ),
        ),
      );
    });

    test('Selecting non-existent child ID leaves selectedChild unchanged', () async {
      bloc.add(const LoadSiblingsEvent());
      await bloc.stream.firstWhere((s) => s is SiblingSelectorLoaded);

      bloc.add(const SelectChildEvent('non-existent-id'));

      // The state should remain the same loaded state without throwing
      expect((bloc.state as SiblingSelectorLoaded).selectedChild.id, 'child-igcse-001');
    });
  });

  group('BusTrackingBloc Tests', () {
    late SocketService socketService;
    late BusTrackingBloc busBloc;

    setUp(() {
      final secureStorage = const FlutterSecureStorage();
      final apiClient = ApiClient(secureStorage: secureStorage);
      final authRepo = AuthRepository(
        apiClient: apiClient,
        secureStorage: secureStorage,
      );
      socketService = SocketService(authRepository: authRepo);
      busBloc = BusTrackingBloc(
        socketService: socketService,
        initialBusId: 'bus-004-cairo',
        initialRouteName: 'حافلة رقم ٤ — التجمع الخامس',
      );
    });

    tearDown(() {
      busBloc.close();
    });

    test('Initial state contains default Cairo coordinates and ETA', () {
      expect(busBloc.state.busId, 'bus-004-cairo');
      expect(busBloc.state.currentLocation.latitude, closeTo(30.0131, 0.001));
      expect(busBloc.state.etaMinutes, 8);
      expect(busBloc.state.isLive, true);
    });

    test('TelemetryReceivedEvent updates bus location, speed, and path history', () async {
      busBloc.add(const TelemetryReceivedEvent({
        'busId': 'bus-004-cairo',
        'lat': 30.0180,
        'lng': 31.4395,
        'speed': 52.0,
        'heading': 60.0,
        'etaMinutes': 5,
      }));

      await expectLater(
        busBloc.stream,
        emits(
          isA<BusTrackingState>().having(
            (s) => s.currentLocation.latitude,
            'latitude',
            closeTo(30.0180, 0.0001),
          ).having(
            (s) => s.speed,
            'speed',
            52.0,
          ).having(
            (s) => s.etaMinutes,
            'etaMinutes',
            5,
          ).having(
            (s) => s.pathHistory.length,
            'path history length',
            2,
          ),
        ),
      );
    });
  });

  group('PosBloc Tests', () {
    late PosBloc posBloc;

    setUp(() {
      final secureStorage = const FlutterSecureStorage();
      final apiClient = ApiClient(secureStorage: secureStorage);
      final nfcService = NfcService(apiClient: apiClient);
      posBloc = PosBloc(
        apiClient: apiClient,
        nfcService: nfcService,
      );
    });

    tearDown(() {
      posBloc.close();
    });

    test('Initial catalog contains 8 canteen items and empty cart', () {
      expect(posBloc.state.catalog.length, 8);
      expect(posBloc.state.cart.isEmpty, true);
      expect(posBloc.state.totalAmount, 0.0);
    });

    test('AddToCartEvent increments item quantity and recalculates total EGP', () async {
      final sandwich = posBloc.state.catalog.first; // Price: 40.0 EGP

      posBloc.add(AddToCartEvent(sandwich));
      await expectLater(
        posBloc.stream,
        emits(
          isA<PosState>().having(
            (s) => s.cart.length,
            'cart length',
            1,
          ).having(
            (s) => s.totalAmount,
            'totalAmount',
            40.0,
          ),
        ),
      );

      // Add another of the same item
      posBloc.add(AddToCartEvent(sandwich));
      await expectLater(
        posBloc.stream,
        emits(
          isA<PosState>().having(
            (s) => s.cart.first.quantity,
            'item quantity',
            2,
          ).having(
            (s) => s.totalAmount,
            'totalAmount',
            80.0,
          ),
        ),
      );
    });

    test('DecrementCartItemEvent reduces quantity or removes item when 0', () async {
      final juice = posBloc.state.catalog[1]; // Price: 25.0 EGP

      posBloc.add(AddToCartEvent(juice));
      await posBloc.stream.firstWhere((s) => s.cart.isNotEmpty);

      posBloc.add(DecrementCartItemEvent(juice.id));
      await expectLater(
        posBloc.stream,
        emits(
          isA<PosState>().having(
            (s) => s.cart.isEmpty,
            'cart is empty',
            true,
          ).having(
            (s) => s.totalAmount,
            'totalAmount',
            0.0,
          ),
        ),
      );
    });

    test('SelectCategoryEvent filters catalog properly', () async {
      posBloc.add(const SelectCategoryEvent('مشروبات'));
      await expectLater(
        posBloc.stream,
        emits(
          isA<PosState>().having(
            (s) => s.filteredCatalog.length,
            'drinks count',
            3, // Juice, Water, Soda
          ),
        ),
      );
    });

    test('ClearCartEvent resets active cart to empty', () async {
      final item = posBloc.state.catalog.first;
      posBloc.add(AddToCartEvent(item));
      await posBloc.stream.firstWhere((s) => s.cart.isNotEmpty);

      posBloc.add(ClearCartEvent());
      await expectLater(
        posBloc.stream,
        emits(
          isA<PosState>().having(
            (s) => s.cart.isEmpty,
            'cart empty',
            true,
          ),
        ),
      );
    });
  });

  group('CommunicationBloc Tests', () {
    late CommunicationBloc commBloc;

    setUp(() {
      final secureStorage = const FlutterSecureStorage();
      final apiClient = ApiClient(secureStorage: secureStorage);
      final authRepo = AuthRepository(
        apiClient: apiClient,
        secureStorage: secureStorage,
      );
      final socketService = SocketService(authRepository: authRepo);
      commBloc = CommunicationBloc(
        apiClient: apiClient,
        socketService: socketService,
      );
    });

    tearDown(() {
      commBloc.close();
    });

    test('Initial state contains default seeded tickets and announcements', () {
      expect(commBloc.state.tickets.length, 3);
      expect(commBloc.state.announcements.length, 2);
      expect(commBloc.state.selectedTicket, isNotNull);
    });

    test('CreateTicketEvent adds ticket with status OPEN and routes properly', () async {
      commBloc.add(const CreateTicketEvent(
        subject: 'استفسار عن موعد دفع الرسوم',
        description: 'نرجو توضيح آخر مهلة لسداد القسط الثاني',
        category: 'FINANCE',
      ));

      await expectLater(
        commBloc.stream,
        emits(
          isA<CommunicationState>().having(
            (s) => s.tickets.length,
            'tickets count',
            4,
          ).having(
            (s) => s.tickets.first.subject,
            'new ticket subject',
            'استفسار عن موعد دفع الرسوم',
          ).having(
            (s) => s.tickets.first.status,
            'new ticket status',
            'OPEN',
          ),
        ),
      );
    });

    test('AddTicketReplyEvent appends message and transitions status to OPEN', () async {
      final targetTicket = commBloc.state.tickets.first; // ticket-001 has status WAITING_ON_PARENT
      expect(targetTicket.status, 'WAITING_ON_PARENT');

      commBloc.add(AddTicketReplyEvent(
        ticketId: targetTicket.id,
        content: 'نعم تم استلام المذكرة، شكراً جزيلاً أستاذ طارق.',
      ));

      await expectLater(
        commBloc.stream,
        emits(
          isA<CommunicationState>().having(
            (s) => s.tickets.firstWhere((t) => t.id == targetTicket.id).status,
            'status transitioned to OPEN',
            'OPEN',
          ).having(
            (s) => s.tickets.firstWhere((t) => t.id == targetTicket.id).messages.last.content,
            'last reply content',
            'نعم تم استلام المذكرة، شكراً جزيلاً أستاذ طارق.',
          ),
        ),
      );
    });

    test('AnnouncementReceivedEvent prepends new broadcast to feed', () async {
      final newAnnouncement = Announcement(
        id: 'ann-test-99',
        title: 'عطلة رسمية بمناسبة عيد المعلم',
        content: 'تهنئ إدارة المدرسة جميع المعلمين والطلاب بمناسبة عيد المعلم.',
        targetType: 'school_wide',
        authorName: 'المدير العام',
        createdAt: DateTime.now(),
      );

      commBloc.add(AnnouncementReceivedEvent(newAnnouncement));

      await expectLater(
        commBloc.stream,
        emits(
          isA<CommunicationState>().having(
            (s) => s.announcements.length,
            'announcements count',
            3,
          ).having(
            (s) => s.announcements.first.title,
            'new announcement title',
            'عطلة رسمية بمناسبة عيد المعلم',
          ),
        ),
      );
    });
  });

  group('PtmBloc Tests', () {
    late PtmBloc ptmBloc;

    setUp(() {
      final secureStorage = const FlutterSecureStorage();
      final apiClient = ApiClient(secureStorage: secureStorage);
      ptmBloc = PtmBloc(apiClient: apiClient);
    });

    tearDown(() {
      ptmBloc.close();
    });

    test('Initial state contains 6 ten-minute slots with slot 1 selected', () {
      expect(ptmBloc.state.slots.length, 6);
      expect(ptmBloc.state.selectedSlotId, 'slot-001');
      expect(ptmBloc.state.slots[1].status, 'BOOKED'); // Slot 2 is already taken
    });

    test('SelectSlotEvent changes selectedSlotId', () async {
      ptmBloc.add(const SelectSlotEvent('slot-003'));

      await expectLater(
        ptmBloc.stream,
        emits(
          isA<PtmState>().having(
            (s) => s.selectedSlotId,
            'selected slot',
            'slot-003',
          ),
        ),
      );
    });

    test('ConfirmBookingEvent successfully confirms slot in fallback/offline mode', () async {
      ptmBloc.add(const ConfirmBookingEvent(
        slotId: 'slot-003',
        studentId: 'child-igcse-001',
      ));

      await expectLater(
        ptmBloc.stream,
        emitsInOrder([
          isA<PtmState>().having(
            (s) => s.status,
            'in progress',
            PtmStateStatus.bookingInProgress,
          ),
          isA<PtmState>().having(
            (s) => s.status,
            'booking success',
            PtmStateStatus.bookingSuccess,
          ).having(
            (s) => s.confirmedSlot?.id,
            'confirmed slot ID',
            'slot-003',
          ).having(
            (s) => s.slots.firstWhere((slot) => slot.id == 'slot-003').status,
            'slot-003 updated to BOOKED',
            'BOOKED',
          ),
        ]),
      );
    });

    test('ConfirmBookingEvent handles 409 Conflict race condition cleanly', () async {
      final conflictStorage = const FlutterSecureStorage();
      final conflictClient = ApiClient(secureStorage: conflictStorage);
      conflictClient.dio.interceptors.insert(
        0,
        InterceptorsWrapper(
          onRequest: (options, handler) {
            if (options.path.contains('/ptm/book')) {
              handler.reject(
                DioException(
                  requestOptions: options,
                  response: Response(
                    requestOptions: options,
                    statusCode: 409,
                    data: {'error': 'Conflict', 'message': 'Slot already reserved'},
                  ),
                ),
              );
            } else {
              handler.next(options);
            }
          },
        ),
      );

      final conflictBloc = PtmBloc(apiClient: conflictClient);

      conflictBloc.add(const ConfirmBookingEvent(
        slotId: 'slot-004',
        studentId: 'child-igcse-001',
      ));

      await expectLater(
        conflictBloc.stream,
        emitsInOrder([
          isA<PtmState>().having(
            (s) => s.status,
            'in progress',
            PtmStateStatus.bookingInProgress,
          ),
          isA<PtmState>()
              .having(
                (s) => s.status,
                'conflict error status',
                PtmStateStatus.conflictError,
              )
              .having(
                (s) => s.errorMessage,
                'Arabic conflict message',
                'تم حجز هذا الموعد بواسطة ولي أمر آخر منذ لحظات، يرجى اختيار موعد بديل',
              )
              .having(
                (s) =>
                    s.slots.firstWhere((slot) => slot.id == 'slot-004').status,
                'slot updated to BOOKED upon conflict',
                'BOOKED',
              ),
        ]),
      );

      conflictBloc.close();
    });
  });
}

