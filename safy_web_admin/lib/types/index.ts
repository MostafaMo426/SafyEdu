// ── Tenant Types ─────────────────────────────────────────────────────────────
export interface Tenant {
  tenantId: string;
  schoolName: string;
  schoolNameEn: string;
  totalStudents: number;
  totalTeachers: number;
  status: 'ACTIVE' | 'SUSPENDED' | 'TRIAL';
  plan: 'STANDARD' | 'PRO' | 'ENTERPRISE';
  city: string;
  joinedAt: string;
}

// ── Finance Types ─────────────────────────────────────────────────────────────
export type TransactionType = 'PAYMOB' | 'FAWRY' | 'CASH' | 'VODAFONE_CASH' | 'INSTAPAY';
export type TransactionStatus = 'SUCCESS' | 'PENDING' | 'FAILED' | 'REVERSED';
export type CanteenTxStatus = 'APPROVED' | 'REJECTED_ALLERGY' | 'REJECTED_LIMIT' | 'REJECTED_BALANCE';

export interface WalletTopUp {
  id: string;
  studentId: string;
  studentName: string;
  parentName: string;
  amount: number;
  provider: TransactionType;
  status: TransactionStatus;
  referenceNumber: string;
  timestamp: string;
}

export interface CanteenTransaction {
  id: string;
  studentId: string;
  studentName: string;
  studentClass: string;
  items: string;
  totalAmount: number;
  status: CanteenTxStatus;
  rejectionReason?: string;
  timestamp: string;
  cashierName: string;
}

// ── Academic Types ────────────────────────────────────────────────────────────
export type Department = 'IGCSE' | 'AMERICAN' | 'NATIONAL';
export type IGCSEGrade = 'A*' | 'A' | 'B' | 'C' | 'D' | 'E' | 'U';
export type AbsenceStatus = 'COVERED' | 'UNCOVERED' | 'PARTIAL';

export interface StudentGrade {
  studentId: string;
  studentName: string;
  classCode: string;
  department: Department;
  subjectName: string;
  subjectNameEn: string;
  rawScore: number;
  maxScore: number;
  percentage: number;
  // Department-specific
  igcseGrade?: IGCSEGrade;
  gpa?: number;
  gpaLetter?: string;
  moeMeaning?: string; // ممتاز, جيد جداً, etc.
}

export interface SubstituteRecord {
  id: string;
  absentTeacherName: string;
  absentTeacherSubject: string;
  substituteTeacherName: string;
  substituteTeacherSubject: string;
  affectedClass: string;
  period: string;
  room: string;
  status: AbsenceStatus;
  notifiedAt: string;
}

// ── Content Studio Types ──────────────────────────────────────────────────────
export type ContentType = 'VIDEO' | 'PDF';
export type ContentStatus = 'PROCESSING' | 'READY' | 'FAILED';

export interface ContentItem {
  id: string;
  title: string;
  titleEn?: string;
  type: ContentType;
  subject: string;
  grade: string;
  department: Department;
  teacherName: string;
  status: ContentStatus;
  fileSize: string;
  duration?: string;
  hlsSegments?: number;
  encryption: string;
  viewsCount?: number;
  downloadsCount?: number;
  uploadedAt: string;
  previewUrl?: string;
}

// ── Support & Ticketing Types ─────────────────────────────────────────────────
export type TicketCategory = 'ACADEMIC' | 'TRANSPORT' | 'FINANCE' | 'CLINIC' | 'GENERAL';
export type TicketStatus = 'OPEN' | 'WAITING_ON_PARENT' | 'RESOLVED';
export type TicketPriority = 'HIGH' | 'MEDIUM' | 'LOW';

export interface TicketMessage {
  id: string;
  senderName: string;
  senderRole: 'PARENT' | 'ADMIN' | 'SUPPORT_AGENT';
  content: string;
  timestamp: string;
  isInternalNote?: boolean;
}

export interface SupportTicket {
  id: string;
  ticketNumber: string;
  parentName: string;
  parentPhone: string;
  studentName: string;
  studentClass: string;
  category: TicketCategory;
  subject: string;
  description: string;
  status: TicketStatus;
  priority: TicketPriority;
  assignedDepartment: string;
  assignedAgent?: string;
  createdAt: string;
  lastUpdatedAt: string;
  unreadCount?: number;
  messages: TicketMessage[];
}

export type AnnouncementTarget = 'school_wide' | 'department_specific';

export interface Announcement {
  id: string;
  title: string;
  message: string;
  target: AnnouncementTarget;
  department?: Department | 'FLEET' | 'ALL';
  priority: 'NORMAL' | 'URGENT';
  sender: string;
  createdAt: string;
  deliveredCount: number;
}

