"use client";

import { useMemo, useState } from "react";
import { Breadcrumbs } from "@/admin/components/AdminShell";
import { Badge, EmptyState, Field, Modal } from "@/admin/components/ui";
import { useAdmin } from "@/admin/store/AdminProvider";

export default function CoursesPage() {
  const { certifications, addProgramme, updateProgramme, canManageProgrammes } =
    useAdmin();
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [duration, setDuration] = useState("6 Months");
  const [editId, setEditId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const courses = useMemo(() => {
    const q = query.trim().toLowerCase();
    return certifications.filter((item) => !q || item.title.toLowerCase().includes(q));
  }, [certifications, query]);

  function closeModal() {
    setOpen(false);
    setEditId(null);
    setTitle("");
    setDuration("6 Months");
    setError("");
  }

  function openCreate() {
    setEditId(null);
    setTitle("");
    setDuration("6 Months");
    setError("");
    setOpen(true);
  }

  function openEdit(id: string, courseTitle: string, courseDuration: string) {
    setEditId(id);
    setTitle(courseTitle);
    setDuration(courseDuration);
    setError("");
    setOpen(true);
  }

  return (
    <>
      <Breadcrumbs
        items={[{ href: "/admin", label: "Dashboard" }, { label: "Courses" }]}
      />
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: "1rem",
          justifyContent: "space-between",
        }}
      >
        <div>
          <h1 className="admin-page-title">Courses</h1>
          <p className="admin-page-lead">
            List and manage CPD courses used on student records and certificates.
          </p>
        </div>
        {canManageProgrammes ? (
          <button type="button" className="admin-btn" onClick={openCreate}>
            + Create course
          </button>
        ) : null}
      </div>

      {!canManageProgrammes ? (
        <p className="admin-field__hint" style={{ marginTop: "0.75rem" }}>
          Staff can view courses. Only admins can create or edit them.
        </p>
      ) : null}

      <div
        className="admin-card admin-card__body"
        style={{
          marginTop: "1rem",
          display: "flex",
          flexWrap: "wrap",
          gap: "0.75rem",
          alignItems: "end",
        }}
      >
        <Field label="Search courses" htmlFor="course-search">
          <input
            id="course-search"
            type="search"
            placeholder="Search by title"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </Field>
        <p className="admin-field__hint" style={{ margin: 0 }}>
          {courses.length} of {certifications.length} course
          {certifications.length === 1 ? "" : "s"}
        </p>
      </div>

      {certifications.length === 0 ? (
        <div className="admin-card" style={{ marginTop: "1rem" }}>
          <EmptyState
            title="No courses yet"
            body="Create the first CPD course to assign it when registering students."
          />
          {canManageProgrammes ? (
            <div className="admin-card__body" style={{ paddingTop: 0 }}>
              <button type="button" className="admin-btn" onClick={openCreate}>
                + Create course
              </button>
            </div>
          ) : null}
        </div>
      ) : courses.length === 0 ? (
        <div className="admin-card" style={{ marginTop: "1rem" }}>
          <EmptyState title="No matching courses" body="Try a different search term." />
        </div>
      ) : (
        <div className="admin-table-wrap" style={{ marginTop: "1rem" }}>
          <table className="admin-table">
            <thead>
              <tr>
                <th>Course title</th>
                <th>Default duration</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {courses.map((item) => (
                <tr key={item.id}>
                  <td>{item.title}</td>
                  <td>{item.defaultDuration}</td>
                  <td>
                    <Badge status={item.active ? "active" : "deactivated"} />
                  </td>
                  <td>
                    {canManageProgrammes ? (
                      <div style={{ display: "flex", gap: 4, flexWrap: "wrap" }}>
                        <button
                          type="button"
                          className="admin-btn admin-btn--ghost admin-btn--sm"
                          onClick={() =>
                            openEdit(item.id, item.title, item.defaultDuration)
                          }
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          className="admin-btn admin-btn--ghost admin-btn--sm"
                          onClick={() =>
                            void updateProgramme(item.id, {
                              active: !item.active,
                            })
                          }
                        >
                          {item.active ? "Deactivate" : "Activate"}
                        </button>
                      </div>
                    ) : (
                      <span className="admin-field__hint">View only</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal
        open={open}
        title={editId ? "Edit course" : "Create course"}
        onClose={closeModal}
        footer={
          <>
            <button
              type="button"
              className="admin-btn admin-btn--secondary"
              onClick={closeModal}
            >
              Cancel
            </button>
            <button
              type="button"
              className="admin-btn"
              disabled={busy || !canManageProgrammes}
              onClick={() => {
                void (async () => {
                  if (!title.trim()) {
                    setError("Course title is required.");
                    return;
                  }
                  setBusy(true);
                  setError("");
                  try {
                    if (editId) {
                      await updateProgramme(editId, {
                        title: title.trim().toUpperCase(),
                        defaultDuration: duration.trim() || "6 Months",
                      });
                    } else {
                      await addProgramme(
                        title.trim().toUpperCase(),
                        duration.trim() || "6 Months",
                      );
                    }
                    closeModal();
                  } catch {
                    setError(
                      editId ? "Could not update course." : "Could not create course.",
                    );
                  } finally {
                    setBusy(false);
                  }
                })();
              }}
            >
              {busy ? "Saving…" : editId ? "Save changes" : "Create course"}
            </button>
          </>
        }
      >
        <div style={{ display: "grid", gap: "0.85rem" }}>
          <Field label="Course title *" htmlFor="course-title" error={error}>
            <input
              id="course-title"
              value={title}
              placeholder="e.g. CPD-UK GENERAL TRAINING INSTRUCTOR"
              onChange={(event) => {
                setTitle(event.target.value);
                if (error) setError("");
              }}
            />
          </Field>
          <Field label="Default duration" htmlFor="course-duration">
            <input
              id="course-duration"
              value={duration}
              placeholder="e.g. 6 Months"
              onChange={(event) => setDuration(event.target.value)}
            />
          </Field>
        </div>
      </Modal>
    </>
  );
}
