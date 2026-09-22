import 'package:flutter_test/flutter_test.dart';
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

    test('SelectChildEvent updates selectedChild to National track', () async {
      bloc.add(const LoadSiblingsEvent());
      await bloc.stream.firstWhere((s) => s is SiblingSelectorLoaded);

      bloc.add(const SelectChildEvent('child-national-002'));

      await expectLater(
        bloc.stream,
        emits(
          isA<SiblingSelectorLoaded>().having(
            (s) => s.selectedChild.nameAr,
            'selectedChild name',
            'سلمى بركات',
          ).having(
            (s) => s.selectedChild.curriculumTrack,
            'selectedChild track',
            CurriculumTrack.national,
          ),
        ),
      );
    });
  });
}
