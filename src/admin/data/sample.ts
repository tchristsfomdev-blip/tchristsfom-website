import type {
  ActivityEvent,
  AdminUser,
  Certification,
  OrgSettings,
  Student,
  StudentCertification,
  TermsVersion,
} from "../types";
import { buildCertificateNumber } from "../lib/certificateNumber";

export const DEFAULT_CPD_REF = "RABGA: ind/82525/jd-aplcert /UKLRS:155425/UKRLP:10081887";

export const sampleUsers: AdminUser[] = [
  {
    id: "u-admin",
    name: "Johnson Dominic",
    email: "admin@tchrists.com",
    role: "admin",
    status: "active",
  },
  {
    id: "u-staff",
    name: "Academy Staff",
    email: "staff@tchrists.com",
    role: "staff",
    status: "active",
  },
];

export const sampleCertifications: Certification[] = [
  {
    id: "cert-swim",
    title: "CPD-UK SWIMMING INSTRUCTOR",
    defaultDuration: "6 Months",
    active: true,
  },
  {
    id: "cert-general",
    title: "CPD-UK GENERAL TRAINING INSTRUCTOR",
    defaultDuration: "6 Months",
    active: true,
  },
  {
    id: "cert-wellness",
    title: "CPD-UK WELLNESS TRAINER",
    defaultDuration: "6 Months",
    active: true,
  },
];

export const sampleStudents: Student[] = [
  {
    id: "stu-1",
    name: "SUJITHA SUJI",
    email: "sujitha.suji@example.com",
    phone: "+91 98765 43210",
    createdAt: "2025-10-02T09:00:00.000Z",
  },
  {
    id: "stu-2",
    name: "LEVIN VINSON",
    email: "levin.vinson@example.com",
    phone: "+91 99887 66554",
    createdAt: "2025-10-08T09:00:00.000Z",
  },
  {
    id: "stu-3",
    name: "ANJALI MENON",
    email: "anjali.menon@example.com",
    phone: "+91 90123 45678",
    createdAt: "2025-11-12T09:00:00.000Z",
  },
  {
    id: "stu-4",
    name: "RAHUL NAIR",
    email: "rahul.nair@example.com",
    phone: "+971 50 123 4567",
    createdAt: "2025-11-20T09:00:00.000Z",
  },
];

export const sampleStudentCertifications: StudentCertification[] = [
  {
    id: "sc-1",
    studentId: "stu-1",
    certificationId: "cert-swim",
    cpdRef: DEFAULT_CPD_REF,
    rNr: "NR",
    srNo: 1,
    duration: "6 Months",
    startDate: "2025-04-01",
    completionDate: "2025-09-30",
    certificateNo: buildCertificateNumber(DEFAULT_CPD_REF, "NR", 1),
    remarks: "Completed practical assessment at Perinchery campus.",
    status: "issued",
  },
  {
    id: "sc-2",
    studentId: "stu-2",
    certificationId: "cert-general",
    cpdRef: DEFAULT_CPD_REF,
    rNr: "NR",
    srNo: 2,
    duration: "6 Months",
    startDate: "2025-04-15",
    completionDate: "2025-10-14",
    certificateNo: buildCertificateNumber(DEFAULT_CPD_REF, "NR", 2),
    remarks: "",
    status: "issued",
  },
  {
    id: "sc-3",
    studentId: "stu-3",
    certificationId: "cert-swim",
    cpdRef: DEFAULT_CPD_REF,
    rNr: "R",
    srNo: 3,
    duration: "6 Months",
    startDate: "2025-06-01",
    completionDate: "2025-11-30",
    certificateNo: buildCertificateNumber(DEFAULT_CPD_REF, "R", 3),
    remarks: "Renewal pathway",
    status: "pending",
  },
  {
    id: "sc-4",
    studentId: "stu-4",
    certificationId: "cert-wellness",
    cpdRef: DEFAULT_CPD_REF,
    rNr: "NR",
    srNo: 4,
    duration: "6 Months",
    startDate: "2025-07-01",
    completionDate: "2025-12-31",
    certificateNo: buildCertificateNumber(DEFAULT_CPD_REF, "NR", 4),
    remarks: "Draft — awaiting final assessment",
    status: "draft",
  },
];

export const sampleActivity: ActivityEvent[] = [
  {
    id: "act-1",
    studentId: "stu-1",
    at: "2025-10-02T09:05:00.000Z",
    label: "Student created",
    detail: "SUJITHA SUJI added to the register.",
  },
  {
    id: "act-2",
    studentId: "stu-1",
    at: "2025-10-02T10:20:00.000Z",
    label: "Certificate generated",
    detail: "CPD-UK SWIMMING INSTRUCTOR issued.",
  },
  {
    id: "act-3",
    studentId: "stu-2",
    at: "2025-10-08T09:10:00.000Z",
    label: "Student created",
    detail: "LEVIN VINSON added to the register.",
  },
  {
    id: "act-4",
    studentId: "stu-2",
    at: "2025-10-14T15:00:00.000Z",
    label: "Certificate generated",
    detail: "CPD-UK GENERAL TRAINING INSTRUCTOR issued.",
  },
];

export const sampleTerms: TermsVersion[] = [
  {
    id: "terms-2",
    version: 2,
    content:
      "<h2>Certificate terms</h2><p>Certificates are issued for Continuing Professional Development programmes delivered by TchristsFoM International Consultants and associated academies.</p><ul><li>The certificate remains the property of the issuing body.</li><li>Misrepresentation of status may result in revocation.</li><li>Verification is available through the institutional website.</li></ul>",
    status: "published",
    editor: "Johnson Dominic",
    updatedAt: "2025-11-01T10:00:00.000Z",
    publishedAt: "2025-11-01T10:00:00.000Z",
    showOnCertificate: false,
    showOnVerification: true,
  },
  {
    id: "terms-1",
    version: 1,
    content: "<p>Initial draft terms for CPD certificate issuance and verification.</p>",
    status: "draft",
    editor: "Academy Staff",
    updatedAt: "2025-09-12T10:00:00.000Z",
    showOnCertificate: false,
    showOnVerification: false,
  },
];

export const sampleOrg: OrgSettings = {
  name: "TchristsFoM International Consultants Pvt Ltd.",
  logoUrl: "/images/logo.png",
  defaultCpdRef: DEFAULT_CPD_REF,
  certificateNumberHint: "CPD REF + R/NR + Sr No",
  signatories: {
    authorised:
      "TchristsFoM International Consultants Pvt Ltd. Model Wellness & Leadership Academy",
    academic:
      "RA British Global Academy – TchristsFoM International Consultants Consortium",
    // CPD / Accreditation Reference block stays empty until values are entered.
    accreditation: "",
  },
};

/** Demo logins — UI only. Replace with real auth when the API is ready. */
export const DEMO_PASSWORDS: Record<string, string> = {
  "admin@tchrists.com": "Admin123!",
  "staff@tchrists.com": "Staff123!",
};
