export type Role = "admin" | "staff";

export type UserStatus = "active" | "invited" | "deactivated";

export type RecordStatus = "active" | "pending" | "issued" | "revoked" | "draft";

export type RenewalFlag = "R" | "NR";

/** What the R / NR flag means: whether the programme is regulated by CPD-UK. */
export const RNR_LABEL: Record<RenewalFlag, string> = {
  R: "Regulated by CPD-UK",
  NR: "Non-regulated by CPD-UK",
};

/** Dropdown order: regulated first. */
export const RNR_OPTIONS: RenewalFlag[] = ["R", "NR"];

export type AdminUser = {
  id: string;
  name: string;
  email: string;
  role: Role;
  status: UserStatus;
};

export type Certification = {
  id: string;
  title: string;
  defaultDuration: string;
  active: boolean;
};

export type Student = {
  id: string;
  name: string;
  email: string;
  phone: string;
  studentId?: string;
  dateOfBirth?: string;
  status?: "active" | "inactive";
  createdAt: string;
};

export type StudentCertification = {
  id: string;
  studentId: string;
  certificationId: string;
  cpdRef: string;
  rNr: RenewalFlag;
  srNo: number;
  duration: string;
  startDate: string;
  completionDate: string;
  certificateNo: string;
  remarks: string;
  status: RecordStatus;
};

export type ActivityEvent = {
  id: string;
  studentId: string;
  at: string;
  label: string;
  detail: string;
};

export type TermsVersion = {
  id: string;
  version: number;
  content: string;
  status: "draft" | "published";
  editor: string;
  updatedAt: string;
  publishedAt?: string;
  showOnCertificate: boolean;
  showOnVerification: boolean;
};

export type OrgSettings = {
  name: string;
  logoUrl: string;
  defaultCpdRef: string;
  certificateNumberHint: string;
  signatories: {
    authorised: string;
    academic: string;
    accreditation: string;
  };
};

export type SessionUser = {
  id: string;
  name: string;
  email: string;
  role: Role;
};
