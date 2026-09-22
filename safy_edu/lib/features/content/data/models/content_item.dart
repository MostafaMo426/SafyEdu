import 'package:equatable/equatable.dart';

/// Represents an encrypted HLS video lecture in the SafyEdu Content Hub
class VideoLecture extends Equatable {
  final String id;
  final String title;
  final String subject;
  final String teacherName;
  final String durationText;
  final String playlistUrl;
  final String thumbnailUrl;
  final bool isEncrypted;
  final String curriculumTrack;

  const VideoLecture({
    required this.id,
    required this.title,
    required this.subject,
    required this.teacherName,
    required this.durationText,
    required this.playlistUrl,
    this.thumbnailUrl = '',
    this.isEncrypted = true,
    this.curriculumTrack = 'IGCSE',
  });

  factory VideoLecture.fromJson(Map<String, dynamic> json) {
    return VideoLecture(
      id: json['id'] as String? ?? '',
      title: json['title'] as String? ?? '',
      subject: json['subject'] as String? ?? '',
      teacherName: json['teacherName'] as String? ?? '',
      durationText: json['durationText'] as String? ?? '45:00',
      playlistUrl: json['playlistUrl'] as String? ?? '',
      thumbnailUrl: json['thumbnailUrl'] as String? ?? '',
      isEncrypted: json['isEncrypted'] as bool? ?? true,
      curriculumTrack: json['curriculumTrack'] as String? ?? 'IGCSE',
    );
  }

  @override
  List<Object?> get props => [
        id,
        title,
        subject,
        teacherName,
        durationText,
        playlistUrl,
        isEncrypted,
        curriculumTrack,
      ];
}

/// Represents a forensically watermarked digital document or textbook in the library
class DigitalBook extends Equatable {
  final String id;
  final String title;
  final String subject;
  final String authorOrPublisher;
  final String fileSize;
  final int pageCount;
  final String downloadPath;
  final String curriculumTrack;

  const DigitalBook({
    required this.id,
    required this.title,
    required this.subject,
    required this.authorOrPublisher,
    required this.fileSize,
    required this.pageCount,
    required this.downloadPath,
    this.curriculumTrack = 'IGCSE',
  });

  factory DigitalBook.fromJson(Map<String, dynamic> json) {
    return DigitalBook(
      id: json['id'] as String? ?? '',
      title: json['title'] as String? ?? '',
      subject: json['subject'] as String? ?? '',
      authorOrPublisher: json['authorOrPublisher'] as String? ?? '',
      fileSize: json['fileSize'] as String? ?? '4.2 MB',
      pageCount: json['pageCount'] as int? ?? 120,
      downloadPath: json['downloadPath'] as String? ?? '',
      curriculumTrack: json['curriculumTrack'] as String? ?? 'IGCSE',
    );
  }

  @override
  List<Object?> get props => [
        id,
        title,
        subject,
        authorOrPublisher,
        fileSize,
        pageCount,
        downloadPath,
        curriculumTrack,
      ];
}
