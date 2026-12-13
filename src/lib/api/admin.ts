import type {
  ActivityEvent,
  AdminUser,
  Certification,
  OrgSettings,
  RecordStatus,
  RenewalFlag,
  Student,
  StudentCertification,
  TermsVersion,
} from "@/admin/types";
import { apiDownload, apiRequest } from "./client";
import type {
  AuthResponse,
  CertificatePreviewData,
  CreateStudentBody,
  CreateStudentResult,
  DashboardResponse,
  ImportResult,
  Paginated,
  RegisterRow,
} from "./types";

function toDate(value?: string | null) {
  if (!value) return "";
  return String(value).slice(0, 10);
}

function mapStatus(status: string | undefined): RecordStatus {
  if (status === "active") return "issued";
  if (
    status === "pending" ||
    status === "draft" ||
    status === "issued" ||
    status === "revoked"
  ) {
    return status;
  }
  return "pending";
}

export function mapStudent(raw: Record<string, unknown>): Student {
  return {
    id: String(raw.id),
    name: String(raw.name ?? ""),
    email: String(raw.email ?? ""),
    phone: String(raw.phone ?? ""),
    studentId: raw.studentId ? String(raw.studentId) : undefined,
    dateOfBirth: toDate(raw.dateOfBirth as string | undefined),
    status: raw.status === "inactive" ? "inactive" : "active",
    createdAt: String(raw.createdAt ?? new Date().toISOString()),
  };
}

export function mapRecord(raw: Record<string, unknown>): StudentCertification {
  return {
    id: String(raw.id),
    studentId: String(raw.studentId),
    certificationId: String(raw.certificationId),
    cpdRef: String(raw.cpdRef ?? ""),
    rNr: (raw.rNr === "R" ? "R" : "NR") as RenewalFlag,
    srNo: Number(raw.srNo ?? 0),
    duration: String(raw.duration ?? ""),
    startDate: toDate(raw.startDate as string | undefined),
    completionDate: toDate(raw.completionDate as string | undefined),
    certificateNo: String(raw.certificateNo ?? ""),
    remarks: String(raw.remarks ?? ""),
    status: mapStatus(raw.status as string | undefined),
  };
}

export function mapCertification(raw: Record<string, unknown>): Certification {
  return {
    id: String(raw.id),
    title: String(raw.title ?? ""),
    defaultDuration: String(raw.defaultDuration ?? ""),
    active: Boolean(raw.active),
  };
}

export function mapSettings(raw: Record<string, unknown>): OrgSettings {
  const nested =
    raw.signatories && typeof raw.signatories === "object"
      ? (raw.signatories as Record<string, unknown>)
      : null;
  return {
    name: String(raw.name ?? ""),
    logoUrl: String(raw.logoUrl || "/images/logo.png"),
    defaultCpdRef: String(raw.defaultCpdRef ?? ""),
    certificateNumberHint: String(
      raw.certificateNumberHint || "CPD REF + R/NR + Sr No (server-generated)",
    ),
    signatories: {
      authorised: String(raw.signatoryAuthorised ?? nested?.authorised ?? ""),
      academic: String(raw.signatoryAcademic ?? nested?.academic ?? ""),
      accreditation: String(raw.signatoryAccreditation ?? nested?.accreditation ?? ""),
    },
  };
}

export function mapUser(raw: Record<string, unknown>): AdminUser {
  return {
    id: String(raw.id),
    name: String(raw.name ?? ""),
    email: String(raw.email ?? ""),
    role: raw.role === "admin" ? "admin" : "staff",
    status:
      raw.status === "invited" || raw.status === "deactivated" ? raw.status : "active",
  };
}

export function mapTerms(raw: Record<string, unknown>): TermsVersion {
  return {
    id: String(raw.id),
    version: Number(raw.version ?? 0),
    content: String(raw.content ?? ""),
    status: raw.status === "published" ? "published" : "draft",
    editor: String(
      (raw.editor as { name?: string } | undefined)?.name ??
        raw.editorName ??
        raw.editor ??
        "—",
    ),
    updatedAt: String(raw.updatedAt ?? new Date().toISOString()),
    publishedAt: raw.publishedAt ? String(raw.publishedAt) : undefined,
    showOnCertificate: Boolean(raw.showOnCertificate),
    showOnVerification: Boolean(raw.showOnVerification),
  };
}

export function mapActivity(raw: Record<string, unknown>): ActivityEvent {
  return {
    id: String(raw.id),
    studentId: String(raw.studentId),
    at: String(raw.at ?? raw.createdAt ?? new Date().toISOString()),
    label: String(raw.label ?? "Activity"),
    detail: String(raw.detail ?? ""),
  };
}

function nestedRecord(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  return value as Record<string, unknown>;
}

export function mapRegisterRow(raw: Record<string, unknown>): RegisterRow {
  return {
    id: raw.id ? String(raw.id) : undefined,
    studentId: raw.studentId ? String(raw.studentId) : undefined,
    certificationId: raw.certificationId ? String(raw.certificationId) : undefined,
    cpdRef: String(raw.cpdRef ?? ""),
    rNr: raw.rNr === "R" ? "R" : "NR",
    srNo: Number(raw.srNo ?? 0),
    certification: String(raw.certification ?? ""),
    name: String(raw.name ?? ""),
    duration: String(raw.duration ?? ""),
    startDate: toDate(raw.startDate as string | undefined),
    completionDate: toDate(raw.completionDate as string | undefined),
    certificateNo: String(raw.certificateNo ?? ""),
    remarks: String(raw.remarks ?? ""),
    status: mapStatus(raw.status as string | undefined),
  };
}

export function mapDashboard(raw: Record<string, unknown>): DashboardResponse {
  const totals = nestedRecord(raw.totals) ?? {};
  const recentStudents = Array.isArray(raw.recentStudents)
    ? raw.recentStudents.map((row) => mapStudent(nestedRecord(row) ?? {}))
    : [];
  const recentCertificates = Array.isArray(raw.recentCertificates)
    ? raw.recentCertificates.map((row) => {
        const item = nestedRecord(row) ?? {};
        const student = nestedRecord(item.student);
        const programme = nestedRecord(item.certification);
        return {
          id: String(item.id ?? ""),
          studentId: String(item.studentId ?? student?.id ?? ""),
          studentName: String(item.studentName ?? student?.name ?? ""),
          certificationId: item.certificationId
            ? String(item.certificationId)
            : undefined,
          certificationTitle: String(item.certificationTitle ?? programme?.title ?? ""),
          status: mapStatus(item.status as string | undefined),
          completionDate: toDate(item.completionDate as string | undefined),
          certificateNo: item.certificateNo ? String(item.certificateNo) : undefined,
        };
      })
    : [];

  return {
    totals: {
      students: Number(totals.students ?? 0),
      certificatesIssued: Number(totals.certificatesIssued ?? 0),
      pendingDraft: Number(totals.pendingDraft ?? 0),
      issuedThisMonth: Number(totals.issuedThisMonth ?? 0),
    },
    recentStudents,
    recentCertificates,
  };
}

export const adminApi = {
  login(email: string, password: string) {
    return apiRequest<AuthResponse>("/v1/auth/login", {
      method: "POST",
      auth: false,
      body: { email, password },
    });
  },

  logout(refreshToken?: string | null) {
    return apiRequest<{ ok: true }>("/v1/auth/logout", {
      method: "POST",
      body: refreshToken ? { refreshToken } : {},
    }).catch(() => ({ ok: true as const }));
  },

  changePassword(currentPassword: string, newPassword: string) {
    return apiRequest<{ ok: true }>("/v1/auth/change-password", {
      method: "POST",
      body: { currentPassword, newPassword },
    });
  },

  downloadCertificatePdf(recordId: string, certificateNo?: string) {
    const name = (certificateNo || recordId).replace(/[^A-Za-z0-9._-]+/g, "-");
    return apiDownload(
      `/v1/admin/certificates/${encodeURIComponent(recordId)}/pdf`,
      `certificate-${name}.pdf`,
    );
  },

  forgotPassword(email: string) {
    return apiRequest<{ ok: true }>("/v1/auth/forgot-password", {
      method: "POST",
      auth: false,
      body: { email },
    });
  },

  resetPassword(token: string, password: string) {
    return apiRequest<{ ok: true }>("/v1/auth/reset-password", {
      method: "POST",
      auth: false,
      body: { token, password },
    });
  },

  acceptInvite(token: string, password: string) {
    return apiRequest<AuthResponse>("/v1/auth/accept-invite", {
      method: "POST",
      auth: false,
      body: { token, password },
    });
  },

  dashboard() {
    return apiRequest<Record<string, unknown>>("/v1/admin/dashboard").then(mapDashboard);
  },

  async students(params: Record<string, string | number | undefined> = {}) {
    const query = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== "") query.set(key, String(value));
    });
    const suffix = query.toString() ? `?${query}` : "";
    const result = await apiRequest<Paginated<Record<string, unknown>>>(
      `/v1/admin/students${suffix}`,
    );
    return {
      ...result,
      data: result.data.map((row) => ({
        student: mapStudent(row),
        records: Array.isArray(row.certifications)
          ? (row.certifications as Record<string, unknown>[]).map(mapRecord)
          : [],
      })),
    };
  },

  async student(id: string) {
    const raw = await apiRequest<Record<string, unknown>>(`/v1/admin/students/${id}`);
    return {
      student: mapStudent(raw),
      records: Array.isArray(raw.certifications)
        ? (raw.certifications as Record<string, unknown>[]).map(mapRecord)
        : [],
    };
  },

  async createStudent(body: CreateStudentBody) {
    const result = await apiRequest<CreateStudentResult>("/v1/admin/students", {
      method: "POST",
      body,
    });
    const recordRaw = (result.certification ??
      result.record ??
      result.studentCertification) as Record<string, unknown> | undefined;
    return {
      student: mapStudent(result.student as unknown as Record<string, unknown>),
      record: recordRaw ? mapRecord(recordRaw) : null,
    };
  },

  updateStudent(id: string, patch: Record<string, unknown>) {
    return apiRequest<Record<string, unknown>>(`/v1/admin/students/${id}`, {
      method: "PATCH",
      body: patch,
    }).then(mapStudent);
  },

  deleteStudent(id: string) {
    return apiRequest<unknown>(`/v1/admin/students/${id}`, { method: "DELETE" });
  },

  bulkDeleteStudents(ids: string[]) {
    return apiRequest<{ ok?: boolean }>("/v1/admin/students/bulk-delete", {
      method: "POST",
      body: { ids },
    });
  },

  importStudents(file: File, importValidOnly: boolean) {
    const form = new FormData();
    form.append("file", file);
    form.append("importValidOnly", String(importValidOnly));
    return apiRequest<ImportResult>("/v1/admin/students/import", {
      method: "POST",
      formData: form,
    });
  },

  importStudentRows(rows: Array<Record<string, unknown>>, importValidOnly: boolean) {
    return apiRequest<ImportResult>("/v1/admin/students/import", {
      method: "POST",
      body: { rows, importValidOnly },
    });
  },

  async studentCertifications(studentId: string) {
    const result = await apiRequest<{ data: Record<string, unknown>[] }>(
      `/v1/admin/students/${studentId}/certifications`,
    );
    return result.data.map(mapRecord);
  },

  async addStudentCertification(
    studentId: string,
    body: {
      certificationId: string;
      duration: string;
      startDate: string;
      completionDate: string;
      rNr: RenewalFlag;
      remarks?: string;
      cpdRef?: string;
      certificateNo?: string;
      status?: "pending" | "draft";
    },
  ) {
    const raw = await apiRequest<Record<string, unknown>>(
      `/v1/admin/students/${studentId}/certifications`,
      { method: "POST", body },
    );
    return mapRecord(raw);
  },

  async updateStudentCertification(id: string, patch: Partial<StudentCertification>) {
    const { srNo: _srNo, ...rest } = patch;
    void _srNo;
    const raw = await apiRequest<Record<string, unknown>>(
      `/v1/admin/student-certifications/${id}`,
      { method: "PATCH", body: rest },
    );
    return mapRecord(raw);
  },

  issueStudentCertification(id: string) {
    return apiRequest<Record<string, unknown>>(
      `/v1/admin/student-certifications/${id}/issue`,
      { method: "POST" },
    ).then(mapRecord);
  },

  revokeStudentCertification(id: string) {
    return apiRequest<Record<string, unknown>>(
      `/v1/admin/student-certifications/${id}/revoke`,
      { method: "POST" },
    ).then(mapRecord);
  },

  async studentActivity(studentId: string) {
    const result = await apiRequest<{ data: Record<string, unknown>[] }>(
      `/v1/admin/students/${studentId}/activity`,
    );
    return result.data.map(mapActivity);
  },

  async certifications() {
    const result = await apiRequest<{ data: Record<string, unknown>[] }>(
      "/v1/admin/certifications",
    );
    return result.data.map(mapCertification);
  },

  createCertification(title: string, defaultDuration: string, active = true) {
    return apiRequest<Record<string, unknown>>("/v1/admin/certifications", {
      method: "POST",
      body: { title, defaultDuration, active },
    }).then(mapCertification);
  },

  updateCertification(id: string, patch: Partial<Certification>) {
    return apiRequest<Record<string, unknown>>(`/v1/admin/certifications/${id}`, {
      method: "PATCH",
      body: patch,
    }).then(mapCertification);
  },

  async register(params: Record<string, string | number | undefined> = {}) {
    const query = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== "") query.set(key, String(value));
    });
    const suffix = query.toString() ? `?${query}` : "";
    const result = await apiRequest<Paginated<Record<string, unknown>>>(
      `/v1/admin/register${suffix}`,
    );
    return {
      ...result,
      data: (result.data ?? []).map((row) => mapRegisterRow(row)),
    };
  },

  exportRegister() {
    return apiDownload("/v1/admin/register/export.xlsx", "cpd-certificate-register.xlsx");
  },

  previewCertificate(studentId: string, recordId: string) {
    const query = new URLSearchParams({ studentId, recordId });
    return apiRequest<CertificatePreviewData>(
      `/v1/admin/certificates/preview-data?${query}`,
    );
  },

  issueCertificate(recordId: string) {
    return apiRequest<unknown>("/v1/admin/certificates/issue", {
      method: "POST",
      body: { recordId },
    });
  },

  async bulkIssueCertificates(recordIds: string[]) {
    const result = await apiRequest<{
      issued: number | string[];
      failed?: Array<{ recordId: string; error: string }>;
    }>("/v1/admin/certificates/bulk-issue", {
      method: "POST",
      body: { recordIds },
    });
    return {
      issued: Array.isArray(result.issued)
        ? result.issued.length
        : Number(result.issued ?? 0),
      failed: result.failed ?? [],
    };
  },

  async terms() {
    const result = await apiRequest<{ data: Record<string, unknown>[] }>(
      "/v1/admin/terms",
    );
    return result.data.map(mapTerms);
  },

  createTermsDraft(body: {
    content: string;
    showOnCertificate?: boolean;
    showOnVerification?: boolean;
  }) {
    return apiRequest<Record<string, unknown>>("/v1/admin/terms/draft", {
      method: "POST",
      body,
    }).then(mapTerms);
  },

  updateTerms(
    id: string,
    body: {
      content?: string;
      showOnCertificate?: boolean;
      showOnVerification?: boolean;
    },
  ) {
    return apiRequest<Record<string, unknown>>(`/v1/admin/terms/${id}`, {
      method: "PATCH",
      body,
    }).then(mapTerms);
  },

  publishTerms(id: string) {
    return apiRequest<Record<string, unknown>>(`/v1/admin/terms/${id}/publish`, {
      method: "POST",
    }).then(mapTerms);
  },

  settings() {
    return apiRequest<Record<string, unknown>>("/v1/admin/settings").then(mapSettings);
  },

  updateSettings(patch: {
    name?: string;
    logoUrl?: string;
    defaultCpdRef?: string;
    certificateNumberHint?: string;
    signatoryAuthorised?: string;
    signatoryAcademic?: string;
    signatoryAccreditation?: string;
  }) {
    return apiRequest<Record<string, unknown>>("/v1/admin/settings", {
      method: "PATCH",
      body: patch,
    }).then(mapSettings);
  },

  async users() {
    const result = await apiRequest<{ data: Record<string, unknown>[] }>(
      "/v1/admin/users",
    );
    return result.data.map(mapUser);
  },

  inviteUser(name: string, email: string, role: "admin" | "staff") {
    return apiRequest<{
      user: Record<string, unknown>;
      inviteToken: string;
      inviteEmailSent?: boolean;
    }>("/v1/admin/users/invite", {
      method: "POST",
      body: { name, email, role },
    });
  },

  updateUser(
    id: string,
    patch: { name?: string; role?: "admin" | "staff"; status?: AdminUser["status"] },
  ) {
    return apiRequest<Record<string, unknown>>(`/v1/admin/users/${id}`, {
      method: "PATCH",
      body: patch,
    }).then(mapUser);
  },
};
