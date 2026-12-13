"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { adminApi } from "@/lib/api/admin";
import {
  ApiError,
  clearAuthSession,
  getStoredTokens,
  getStoredUser,
  setAuthSession,
} from "@/lib/api/client";
import type {
  CertificatePreviewData,
  DashboardResponse,
  ImportResult,
  Paginated,
  RegisterRow,
} from "@/lib/api/types";
import type {
  ActivityEvent,
  AdminUser,
  Certification,
  OrgSettings,
  RenewalFlag,
  SessionUser,
  Student,
  StudentCertification,
  TermsVersion,
} from "../types";

type Toast = {
  id: string;
  tone: "success" | "error" | "info";
  message: string;
  undo?: () => void;
};

type StudentInput = {
  name: string;
  email: string;
  phone: string;
  studentId?: string;
  dateOfBirth?: string;
  certificationId: string;
  duration: string;
  startDate: string;
  completionDate: string;
  rNr: RenewalFlag;
  remarks: string;
  cpdRef?: string;
};

type AdminStore = {
  ready: boolean;
  loading: boolean;
  session: SessionUser | null;
  theme: "light" | "dark";
  students: Student[];
  certifications: Certification[];
  records: StudentCertification[];
  activity: ActivityEvent[];
  terms: TermsVersion[];
  users: AdminUser[];
  org: OrgSettings;
  dashboard: DashboardResponse | null;
  toasts: Toast[];
  loginFailures: number;
  login: (
    email: string,
    password: string,
    remember: boolean,
  ) => Promise<"ok" | "invalid" | "locked" | "unreachable">;
  logout: () => Promise<void>;
  setTheme: (theme: "light" | "dark") => void;
  toast: (tone: Toast["tone"], message: string, undo?: () => void) => void;
  dismissToast: (id: string) => void;
  refreshAll: () => Promise<void>;
  canDelete: boolean;
  canManageSettings: boolean;
  canManageProgrammes: boolean;
  canRevoke: boolean;
  addStudent: (
    input: StudentInput,
  ) => Promise<{ student: Student; record: StudentCertification | null }>;
  updateStudent: (id: string, patch: Partial<Student>) => Promise<void>;
  deleteStudent: (id: string) => Promise<void>;
  bulkDeleteStudents: (ids: string[]) => Promise<void>;
  updateRecord: (id: string, patch: Partial<StudentCertification>) => Promise<void>;
  addCertificationToStudent: (
    studentId: string,
    input: Omit<StudentInput, "name" | "email" | "phone" | "studentId" | "dateOfBirth">,
  ) => Promise<StudentCertification>;
  addProgramme: (title: string, defaultDuration: string) => Promise<void>;
  updateProgramme: (id: string, patch: Partial<Certification>) => Promise<void>;
  issueCertificate: (recordId: string) => Promise<void>;
  revokeCertificate: (recordId: string) => Promise<void>;
  bulkIssueCertificates: (recordIds: string[]) => Promise<void>;
  importFile: (file: File, importValidOnly: boolean) => Promise<ImportResult>;
  loadRegister: (params: {
    q?: string;
    status?: string;
    page?: number;
    pageSize?: number;
  }) => Promise<Paginated<RegisterRow>>;
  exportRegister: () => Promise<void>;
  acceptInvite: (token: string, password: string, remember: boolean) => Promise<void>;
  loadStudentActivity: (studentId: string) => Promise<ActivityEvent[]>;
  previewCertificate: (
    studentId: string,
    recordId: string,
  ) => Promise<CertificatePreviewData>;
  saveTermsDraft: (
    content: string,
    flags: Pick<TermsVersion, "showOnCertificate" | "showOnVerification">,
  ) => Promise<void>;
  publishTerms: (
    content: string,
    flags: Pick<TermsVersion, "showOnCertificate" | "showOnVerification">,
  ) => Promise<void>;
  updateOrg: (patch: Partial<OrgSettings>) => Promise<void>;
  inviteUser: (
    name: string,
    email: string,
    role: AdminUser["role"],
  ) => Promise<{ token: string; emailSent: boolean } | null>;
  setUserStatus: (id: string, status: AdminUser["status"]) => Promise<void>;
  changePassword: (currentPassword: string, newPassword: string) => Promise<void>;
};

const THEME_KEY = "tchrists-admin-theme";

const emptyOrg: OrgSettings = {
  name: "Tchrists FoM",
  logoUrl: "/images/logo.png",
  defaultCpdRef: "",
  certificateNumberHint: "CPD REF + R/NR + Sr No (server-generated)",
  signatories: { authorised: "", academic: "", accreditation: "" },
};

const AdminContext = createContext<AdminStore | null>(null);

function uid(prefix: string) {
  return `${prefix}-${Math.random().toString(36).slice(2, 9)}`;
}

function errorMessage(error: unknown, fallback: string) {
  if (error instanceof ApiError) return error.message || fallback;
  if (error instanceof Error) return error.message || fallback;
  return fallback;
}

export function AdminProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [loading, setLoading] = useState(false);
  const [session, setSession] = useState<SessionUser | null>(null);
  const [theme, setThemeState] = useState<"light" | "dark">("light");
  const [students, setStudents] = useState<Student[]>([]);
  const [certifications, setCertifications] = useState<Certification[]>([]);
  const [records, setRecords] = useState<StudentCertification[]>([]);
  const [activity, setActivity] = useState<ActivityEvent[]>([]);
  const [terms, setTerms] = useState<TermsVersion[]>([]);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [org, setOrg] = useState<OrgSettings>(emptyOrg);
  const [dashboard, setDashboard] = useState<DashboardResponse | null>(null);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [loginFailures, setLoginFailures] = useState(0);

  const toast = useCallback((tone: Toast["tone"], message: string, undo?: () => void) => {
    const id = uid("toast");
    setToasts((prev) => [...prev, { id, tone, message, undo }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 4200);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const handleApiError = useCallback(
    (error: unknown, fallback: string) => {
      if (error instanceof ApiError && error.status === 401) {
        setSession(null);
        clearAuthSession();
        toast("error", "Session expired. Sign in again.");
        return;
      }
      if (error instanceof ApiError && error.status === 403) {
        toast("error", "Forbidden");
        return;
      }
      toast("error", errorMessage(error, fallback));
    },
    [toast],
  );

  const refreshShell = useCallback(async () => {
    const current = getStoredUser<SessionUser>();
    const [dash, programmes, settings] = await Promise.all([
      adminApi.dashboard(),
      adminApi.certifications(),
      current?.role === "admin"
        ? adminApi.settings().catch((error: unknown) => {
            if (error instanceof ApiError && error.status === 403) return emptyOrg;
            throw error;
          })
        : Promise.resolve(emptyOrg),
    ]);
    setDashboard(dash);
    setCertifications(programmes);
    setOrg(settings);
  }, []);

  const refreshStudents = useCallback(async () => {
    const pageSize = 100;
    const collected: Array<{ student: Student; records: StudentCertification[] }> = [];
    let page = 1;
    let total = 0;
    do {
      const studentPage = await adminApi.students({
        page,
        pageSize,
        sort: "createdAt",
        dir: "desc",
      });
      total = studentPage.total ?? collected.length;
      collected.push(...studentPage.data);
      if (studentPage.data.length < pageSize) break;
      page += 1;
    } while ((page - 1) * pageSize < total && page <= 30);
    setStudents(collected.map((row) => row.student));
    setRecords(collected.flatMap((row) => row.records));
  }, []);

  const refreshAdminOnly = useCallback(async () => {
    const current = getStoredUser<SessionUser>();
    if (current?.role !== "admin") {
      setTerms([]);
      setUsers([]);
      return;
    }
    const [termList, userList] = await Promise.all([
      adminApi.terms().catch(() => [] as TermsVersion[]),
      adminApi.users().catch(() => [] as AdminUser[]),
    ]);
    setTerms(termList);
    setUsers(userList);
  }, []);

  const refreshAll = useCallback(async () => {
    setLoading(true);
    try {
      // Shell data first so the dashboard can paint; heavier lists follow.
      await refreshShell();
      setLoading(false);
      await Promise.all([refreshStudents(), refreshAdminOnly()]);
    } catch (error) {
      handleApiError(error, "Failed to load admin data.");
      throw error;
    } finally {
      setLoading(false);
    }
  }, [handleApiError, refreshAdminOnly, refreshShell, refreshStudents]);

  useEffect(() => {
    try {
      const storedTheme = window.localStorage.getItem(THEME_KEY);
      if (storedTheme === "dark" || storedTheme === "light") setThemeState(storedTheme);
      const user = getStoredUser<SessionUser>();
      const { accessToken } = getStoredTokens();
      if (user && accessToken) {
        setSession(user);
      } else {
        clearAuthSession();
      }
    } finally {
      setReady(true);
    }
  }, []);

  useEffect(() => {
    document.documentElement.dataset.adminTheme = theme;
    window.localStorage.setItem(THEME_KEY, theme);
  }, [theme]);

  useEffect(() => {
    if (!ready || !session) return;
    let cancelled = false;
    // Defer so refreshAll's setState runs in a callback, not the effect body.
    queueMicrotask(() => {
      if (cancelled) return;
      void refreshAll().catch(() => undefined);
    });
    return () => {
      cancelled = true;
    };
  }, [ready, refreshAll, session]);

  const login = useCallback(
    async (email: string, password: string, remember: boolean) => {
      if (loginFailures >= 5) return "locked";
      try {
        const auth = await adminApi.login(email.trim().toLowerCase(), password);
        setAuthSession(auth, remember);
        setSession(auth.user);
        setLoginFailures(0);
        return "ok";
      } catch (error) {
        if (!(error instanceof ApiError) || error.status >= 500) {
          toast(
            "error",
            "Unable to reach the API. Is it running, and is this site origin allowed?",
          );
          return "unreachable";
        }
        setLoginFailures((count) => count + 1);
        return "invalid";
      }
    },
    [loginFailures, toast],
  );

  const acceptInvite = useCallback(
    async (token: string, password: string, remember: boolean) => {
      const auth = await adminApi.acceptInvite(token, password);
      setAuthSession(auth, remember);
      setSession(auth.user);
      setLoginFailures(0);
    },
    [],
  );

  const logout = useCallback(async () => {
    const { refreshToken } = getStoredTokens();
    try {
      await adminApi.logout(refreshToken);
    } finally {
      clearAuthSession();
      setSession(null);
      setStudents([]);
      setRecords([]);
      setDashboard(null);
    }
  }, []);

  const addStudent = useCallback(
    async (input: StudentInput) => {
      try {
        const result = await adminApi.createStudent({
          name: input.name.trim(),
          email: input.email.trim() || undefined,
          phone: input.phone.trim() || undefined,
          studentId: input.studentId?.trim() || undefined,
          dateOfBirth: input.dateOfBirth || undefined,
          certificationId: input.certificationId,
          duration: input.duration,
          startDate: input.startDate,
          completionDate: input.completionDate,
          rNr: input.rNr,
          remarks: input.remarks || undefined,
          cpdRef: input.cpdRef?.trim() || undefined,
        });
        setStudents((prev) => [result.student, ...prev]);
        if (result.record) {
          setRecords((prev) => [result.record!, ...prev]);
        }
        setDashboard((prev) =>
          prev
            ? {
                ...prev,
                totals: {
                  ...prev.totals,
                  students: prev.totals.students + 1,
                  pendingDraft: prev.totals.pendingDraft + (result.record ? 1 : 0),
                },
              }
            : prev,
        );
        toast("success", "Student saved");
        return result;
      } catch (error) {
        handleApiError(error, "Could not save student.");
        throw error;
      }
    },
    [handleApiError, toast],
  );

  const updateStudent = useCallback(
    async (id: string, patch: Partial<Student>) => {
      try {
        const updated = await adminApi.updateStudent(id, {
          name: patch.name,
          email: patch.email,
          phone: patch.phone,
          studentId: patch.studentId,
          dateOfBirth: patch.dateOfBirth,
          status: patch.status,
        });
        setStudents((prev) =>
          prev.map((student) => (student.id === id ? updated : student)),
        );
        toast("success", "Student updated");
      } catch (error) {
        handleApiError(error, "Could not update student.");
        throw error;
      }
    },
    [handleApiError, toast],
  );

  const deleteStudent = useCallback(
    async (id: string) => {
      try {
        await adminApi.deleteStudent(id);
        setStudents((prev) => prev.filter((student) => student.id !== id));
        setRecords((prev) => prev.filter((record) => record.studentId !== id));
        toast("success", "Student deleted");
      } catch (error) {
        handleApiError(error, "Could not delete student.");
        throw error;
      }
    },
    [handleApiError, toast],
  );

  const bulkDeleteStudents = useCallback(
    async (ids: string[]) => {
      try {
        await adminApi.bulkDeleteStudents(ids);
        setStudents((prev) => prev.filter((student) => !ids.includes(student.id)));
        setRecords((prev) => prev.filter((record) => !ids.includes(record.studentId)));
        toast("success", `Deleted ${ids.length} student${ids.length === 1 ? "" : "s"}`);
      } catch (error) {
        handleApiError(error, "Could not delete students.");
        throw error;
      }
    },
    [handleApiError, toast],
  );

  const updateRecord = useCallback(
    async (id: string, patch: Partial<StudentCertification>) => {
      try {
        const updated = await adminApi.updateStudentCertification(id, patch);
        setRecords((prev) => prev.map((record) => (record.id === id ? updated : record)));
        toast("success", "Record updated");
      } catch (error) {
        handleApiError(error, "Could not update record.");
        throw error;
      }
    },
    [handleApiError, toast],
  );

  const addCertificationToStudent = useCallback(
    async (
      studentId: string,
      input: Omit<StudentInput, "name" | "email" | "phone" | "studentId" | "dateOfBirth">,
    ) => {
      try {
        const record = await adminApi.addStudentCertification(studentId, {
          certificationId: input.certificationId,
          duration: input.duration,
          startDate: input.startDate,
          completionDate: input.completionDate,
          rNr: input.rNr,
          remarks: input.remarks || undefined,
          cpdRef: input.cpdRef?.trim() || undefined,
        });
        setRecords((prev) => [record, ...prev]);
        toast("success", "Certification added");
        return record;
      } catch (error) {
        handleApiError(error, "Could not add certification.");
        throw error;
      }
    },
    [handleApiError, toast],
  );

  const addProgramme = useCallback(
    async (title: string, defaultDuration: string) => {
      try {
        const programme = await adminApi.createCertification(
          title.trim(),
          defaultDuration,
        );
        setCertifications((prev) => [programme, ...prev]);
        toast("success", "Course created");
      } catch (error) {
        handleApiError(error, "Could not create course.");
        throw error;
      }
    },
    [handleApiError, toast],
  );

  const updateProgramme = useCallback(
    async (id: string, patch: Partial<Certification>) => {
      try {
        const programme = await adminApi.updateCertification(id, patch);
        setCertifications((prev) =>
          prev.map((item) => (item.id === id ? programme : item)),
        );
        toast("success", "Course updated");
      } catch (error) {
        handleApiError(error, "Could not update course.");
        throw error;
      }
    },
    [handleApiError, toast],
  );

  const issueCertificate = useCallback(
    async (recordId: string) => {
      try {
        try {
          const updated = await adminApi.issueStudentCertification(recordId);
          setRecords((prev) =>
            prev.map((record) => (record.id === recordId ? updated : record)),
          );
        } catch (error) {
          if (!(error instanceof ApiError) || error.status !== 404) throw error;
          await adminApi.issueCertificate(recordId);
          setRecords((prev) =>
            prev.map((record) =>
              record.id === recordId ? { ...record, status: "issued" } : record,
            ),
          );
        }
        toast("success", "Certificate issued");
      } catch (error) {
        handleApiError(error, "Could not issue certificate.");
        throw error;
      }
    },
    [handleApiError, toast],
  );

  const revokeCertificate = useCallback(
    async (recordId: string) => {
      try {
        const updated = await adminApi.revokeStudentCertification(recordId);
        setRecords((prev) =>
          prev.map((record) => (record.id === recordId ? updated : record)),
        );
        toast("success", "Certificate revoked");
      } catch (error) {
        handleApiError(error, "Could not revoke certificate.");
        throw error;
      }
    },
    [handleApiError, toast],
  );

  const bulkIssueCertificates = useCallback(
    async (recordIds: string[]) => {
      try {
        const result = await adminApi.bulkIssueCertificates(recordIds);
        toast("success", `Issued ${result.issued}. Failed ${result.failed.length}.`);
        await refreshStudents();
        await refreshShell().catch(() => undefined);
      } catch (error) {
        handleApiError(error, "Bulk issue failed.");
        throw error;
      }
    },
    [handleApiError, refreshShell, refreshStudents, toast],
  );

  const importFile = useCallback(
    async (file: File, importValidOnly: boolean) => {
      try {
        const result = await adminApi.importStudents(file, importValidOnly);
        toast("success", `Imported ${result.imported}. Failed ${result.failed}.`);
        await Promise.all([refreshStudents(), refreshShell()]);
        return result;
      } catch (error) {
        handleApiError(error, "Import failed.");
        throw error;
      }
    },
    [handleApiError, refreshShell, refreshStudents, toast],
  );

  const loadRegister = useCallback(
    async (params: { q?: string; status?: string; page?: number; pageSize?: number }) => {
      try {
        return await adminApi.register(params);
      } catch (error) {
        handleApiError(error, "Could not load the register.");
        throw error;
      }
    },
    [handleApiError],
  );

  const exportRegister = useCallback(async () => {
    try {
      await adminApi.exportRegister();
      toast("success", "Excel export downloaded");
    } catch (error) {
      handleApiError(error, "Export failed.");
      throw error;
    }
  }, [handleApiError, toast]);

  const loadStudentActivity = useCallback(
    async (studentId: string) => {
      try {
        const events = await adminApi.studentActivity(studentId);
        setActivity((prev) => [
          ...events,
          ...prev.filter((item) => item.studentId !== studentId),
        ]);
        return events;
      } catch (error) {
        handleApiError(error, "Could not load activity.");
        throw error;
      }
    },
    [handleApiError],
  );

  const previewCertificate = useCallback(async (studentId: string, recordId: string) => {
    return adminApi.previewCertificate(studentId, recordId);
  }, []);

  const saveTermsDraft = useCallback(
    async (
      content: string,
      flags: Pick<TermsVersion, "showOnCertificate" | "showOnVerification">,
    ) => {
      try {
        const draft = terms.find((item) => item.status === "draft");
        const saved = draft
          ? await adminApi.updateTerms(draft.id, { content, ...flags })
          : await adminApi.createTermsDraft({ content, ...flags });
        setTerms((prev) => {
          const without = prev.filter((item) => item.id !== saved.id);
          return [saved, ...without];
        });
        toast("success", "Draft saved");
      } catch (error) {
        handleApiError(error, "Could not save draft.");
        throw error;
      }
    },
    [handleApiError, terms, toast],
  );

  const publishTerms = useCallback(
    async (
      content: string,
      flags: Pick<TermsVersion, "showOnCertificate" | "showOnVerification">,
    ) => {
      try {
        let draft = terms.find((item) => item.status === "draft");
        if (draft) {
          draft = await adminApi.updateTerms(draft.id, { content, ...flags });
        } else {
          draft = await adminApi.createTermsDraft({ content, ...flags });
        }
        const published = await adminApi.publishTerms(draft.id);
        setTerms((prev) => [
          published,
          ...prev
            .filter((item) => item.id !== published.id)
            .map((item) =>
              item.status === "published" ? { ...item, status: "draft" as const } : item,
            ),
        ]);
        toast("success", "Terms published");
      } catch (error) {
        handleApiError(error, "Could not publish terms.");
        throw error;
      }
    },
    [handleApiError, terms, toast],
  );

  const updateOrg = useCallback(
    async (patch: Partial<OrgSettings>) => {
      try {
        const next = await adminApi.updateSettings({
          name: patch.name,
          logoUrl: patch.logoUrl,
          defaultCpdRef: patch.defaultCpdRef,
          certificateNumberHint: patch.certificateNumberHint,
          signatoryAuthorised: patch.signatories?.authorised,
          signatoryAcademic: patch.signatories?.academic,
          signatoryAccreditation: patch.signatories?.accreditation,
        });
        setOrg(next);
        toast("success", "Settings saved");
      } catch (error) {
        handleApiError(error, "Could not save settings.");
        throw error;
      }
    },
    [handleApiError, toast],
  );

  const inviteUser = useCallback(
    async (name: string, email: string, role: AdminUser["role"]) => {
      try {
        const result = await adminApi.inviteUser(name, email, role);
        setUsers((prev) => [mapInvite(result.user), ...prev]);
        const emailSent = result.inviteEmailSent === true;
        toast(
          "success",
          emailSent ? `Invite emailed to ${email}` : "Invite created — copy the link now",
        );
        return { token: result.inviteToken, emailSent };
      } catch (error) {
        handleApiError(error, "Could not invite user.");
        throw error;
      }
    },
    [handleApiError, toast],
  );

  const setUserStatus = useCallback(
    async (id: string, status: AdminUser["status"]) => {
      try {
        const updated = await adminApi.updateUser(id, { status });
        setUsers((prev) => prev.map((user) => (user.id === id ? updated : user)));
        toast("success", "User updated");
      } catch (error) {
        handleApiError(error, "Could not update user.");
        throw error;
      }
    },
    [handleApiError, toast],
  );

  const changePassword = useCallback(
    async (currentPassword: string, newPassword: string) => {
      try {
        await adminApi.changePassword(currentPassword, newPassword);
        toast("success", "Password updated");
      } catch (error) {
        handleApiError(error, "Could not update password.");
        throw error;
      }
    },
    [handleApiError, toast],
  );

  const isAdmin = session?.role === "admin";

  const value = useMemo<AdminStore>(
    () => ({
      ready,
      loading,
      session,
      theme,
      students,
      certifications,
      records,
      activity,
      terms,
      users,
      org,
      dashboard,
      toasts,
      loginFailures,
      login,
      logout,
      setTheme: setThemeState,
      toast,
      dismissToast,
      refreshAll,
      canDelete: Boolean(isAdmin),
      canManageSettings: Boolean(isAdmin),
      canManageProgrammes: Boolean(isAdmin),
      canRevoke: Boolean(isAdmin),
      addStudent,
      updateStudent,
      deleteStudent,
      bulkDeleteStudents,
      updateRecord,
      addCertificationToStudent,
      addProgramme,
      updateProgramme,
      issueCertificate,
      revokeCertificate,
      bulkIssueCertificates,
      importFile,
      loadRegister,
      exportRegister,
      acceptInvite,
      loadStudentActivity,
      previewCertificate,
      saveTermsDraft,
      publishTerms,
      updateOrg,
      inviteUser,
      setUserStatus,
      changePassword,
    }),
    [
      activity,
      addCertificationToStudent,
      addProgramme,
      addStudent,
      bulkDeleteStudents,
      bulkIssueCertificates,
      certifications,
      changePassword,
      dashboard,
      deleteStudent,
      dismissToast,
      acceptInvite,
      exportRegister,
      importFile,
      loadRegister,
      inviteUser,
      isAdmin,
      issueCertificate,
      loadStudentActivity,
      loading,
      login,
      loginFailures,
      logout,
      org,
      previewCertificate,
      publishTerms,
      ready,
      records,
      refreshAll,
      revokeCertificate,
      saveTermsDraft,
      session,
      setUserStatus,
      students,
      terms,
      theme,
      toast,
      toasts,
      updateOrg,
      updateProgramme,
      updateRecord,
      updateStudent,
      users,
    ],
  );

  return <AdminContext.Provider value={value}>{children}</AdminContext.Provider>;
}

function mapInvite(raw: Record<string, unknown>): AdminUser {
  return {
    id: String(raw.id),
    name: String(raw.name ?? ""),
    email: String(raw.email ?? ""),
    role: raw.role === "admin" ? "admin" : "staff",
    status:
      raw.status === "invited" || raw.status === "deactivated" ? raw.status : "invited",
  };
}

export function useAdmin() {
  const ctx = useContext(AdminContext);
  if (!ctx) throw new Error("useAdmin must be used within AdminProvider");
  return ctx;
}
