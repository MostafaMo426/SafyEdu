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
