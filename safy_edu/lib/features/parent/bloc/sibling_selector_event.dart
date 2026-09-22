import 'package:equatable/equatable.dart';

abstract class SiblingSelectorEvent extends Equatable {
  const SiblingSelectorEvent();

  @override
  List<Object?> get props => [];
}

class LoadSiblingsEvent extends SiblingSelectorEvent {
  const LoadSiblingsEvent();
}

class SelectChildEvent extends SiblingSelectorEvent {
  final String childId;

  const SelectChildEvent(this.childId);

  @override
  List<Object?> get props => [childId];
}
