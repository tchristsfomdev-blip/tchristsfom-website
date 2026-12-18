import type {
  ActivityEvent,
  AdminUser,
  Certification,
  OrgSettings,
  RecordStatus,
  RenewalFlag,
  Role,
  SessionUser,
  Student,
  StudentCertification,
  TermsVersion,
  UserStatus,
} from "@/admin/types";

export type ApiErrorBody = {
  error: string;
  details?: unknown;
};

export type Paginated<T> = {
  data: T[];
  page: number;
  pageSize: number;
  total: number;
};

export type AuthResponse = {
  accessToken: string;
  refreshToken: string;
  user: SessionUser;
};

export type DashboardResponse = {
  totals: {
    students: number;
    certificatesIssued: number;
    pendingDraft: number;
    issuedThisMonth: number;
  };
  recentStudents: Student[];
  recentCertificates: Array<{
    id: string;
    studentId: string;
    studentName?: string;
    certificationId?: string;
    certificationTitle?: string;
    status: RecordStatus;
    completionDate?: string;
    certificateNo?: string;
  }>;
};

export type RegisterRow = {
  id?: string;
  studentId?: string;
  certificationId?: string;
  cpdRef: string;
  rNr: RenewalFlag;
  srNo: number;
  certification: string;
  name: string;
  duration: string;
  startDate: string;
  completionDate: string;
  certificateNo: string;
  remarks: string;
  status: RecordStatus;
};

export type CertificatePreviewData = {
  studentName: string;
  certification: string;
  duration: string;
  completionDate: string;
  certificateNo: string;
  studentId?: string;
  cpdRef: string;
  signatories: {
    authorised: string;
    academic: string;
    accreditation: string;
  };
};

export type ImportResult = {
  imported: number;
  failed: number;
  errors: Array<{ row: number; messages: string[] }>;
};

export type CreateStudentBody = {
  name: string;
  email?: string;
  phone?: string;
  studentId?: string;
  dateOfBirth?: string;
  certificationId: string;
  duration: string;
  startDate: string;
  completionDate: string;
  rNr: RenewalFlag;
  remarks?: string;
  cpdRef?: string;
};

export type CreateStudentResult = {
  student: Student;
  certification?: StudentCertification;
  record?: StudentCertification;
  studentCertification?: StudentCertification;
};

export type {
  ActivityEvent,
  AdminUser,
  Certification,
  OrgSettings,
  Role,
  Student,
  StudentCertification,
  TermsVersion,
  UserStatus,
};
