import 'package:equatable/equatable.dart';
import '../data/models/child_summary.dart';

abstract class SiblingSelectorState extends Equatable {
  const SiblingSelectorState();

  @override
  List<Object?> get props => [];
}

class SiblingSelectorInitial extends SiblingSelectorState {
  const SiblingSelectorInitial();
}

class SiblingSelectorLoading extends SiblingSelectorState {
  const SiblingSelectorLoading();
}

class SiblingSelectorLoaded extends SiblingSelectorState {
  final List<ChildSummary> children;
  final ChildSummary selectedChild;

  const SiblingSelectorLoaded({
    required this.children,
    required this.selectedChild,
  });

  SiblingSelectorLoaded copyWith({
    List<ChildSummary>? children,
    ChildSummary? selectedChild,
  }) {
    return SiblingSelectorLoaded(
      children: children ?? this.children,
      selectedChild: selectedChild ?? this.selectedChild,
    );
  }

  @override
  List<Object?> get props => [children, selectedChild];
}

class SiblingSelectorError extends SiblingSelectorState {
  final String message;

  const SiblingSelectorError(this.message);

  @override
  List<Object?> get props => [message];
}
