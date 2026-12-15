"use client";

import { useLocale, useTranslations } from "next-intl";
import { siteConfig } from "@/config/site";
import { useState } from "react";
import { Link } from "@/i18n/navigation";
import { Icon } from "@/components/ui/Icon";
import type { VerificationStatus } from "@/lib/verification";

type FormState = {
  name: string;
  organisation: string;
  email: string;
  purpose: string;
  studentName: string;
  studentId: string;
  dateOfBirth: string;
  consent: boolean;
};

type Receipt = {
  status: VerificationStatus;
  reference: string;
  checkedAt: string;
  studentName: string;
  studentId: string;
  dateOfBirth: string;
  requesterName: string;
  organisation: string;
  /** Requester email when the server took the request (and escalated it if needed). */
  escalatedTo: string | null;
};

const emptyForm: FormState = {
  name: "",
  organisation: "",
  email: "",
  purpose: "employment",
  studentName: "",
  studentId: "",
  dateOfBirth: "",
  consent: false,
};

function isEmail(value: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

function isDateOfBirth(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }

  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(year, month - 1, day);
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  return (
    date.getFullYear() === year &&
    date.getMonth() === month - 1 &&
    date.getDate() === day &&
    year >= 1900 &&
    date <= today
  );
}

const STATUS_TEXT: Record<VerificationStatus, string> = {
  verified: "Verified",
  not_verified: "Not verified",
  unable_to_process: "Unable to process",
};

/**
 * A ready-to-send email about a failed check, so the requester can contact
 * the team from their own mailbox. Kept in English for the admin team.
 */
function teamEmail(receipt: Receipt) {
  const to = siteConfig.contact.email;
  const cc = siteConfig.contact.emailCc;
  const subject = `Certificate verification: ${STATUS_TEXT[receipt.status]} - ${receipt.studentName}${
    receipt.reference ? ` (${receipt.reference})` : ""
  }`;
  const body = [
    "Hello Tchrists team,",
    "",
    "I checked a certificate on your website and it was not verified. Please could you help?",
    "",
    `Reference: ${receipt.reference || "-"}`,
    `Result: ${STATUS_TEXT[receipt.status]}`,
    `Checked at: ${receipt.checkedAt}`,
    `Student name: ${receipt.studentName}`,
    `Student ID: ${receipt.studentId}`,
    `Date of birth: ${receipt.dateOfBirth}`,
    "",
    `My name: ${receipt.requesterName}`,
    `Organisation: ${receipt.organisation}`,
    "",
    "Thank you",
  ].join("\n");
  const q = (v: string) => encodeURIComponent(v);
  return {
    body,
    mailto: `mailto:${to}?cc=${q(cc)}&subject=${q(subject)}&body=${q(body)}`,
    gmail: `https://mail.google.com/mail/?view=cm&fs=1&to=${q(to)}&cc=${q(cc)}&su=${q(subject)}&body=${q(body)}`,
  };
}

function formatCheckedAt(value: string, locale: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return "";
  }

  return new Intl.DateTimeFormat(locale, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

export function VerificationForm() {
  const t = useTranslations("verify");
  const locale = useLocale();
  const [form, setForm] = useState<FormState>(emptyForm);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [receipt, setReceipt] = useState<Receipt | null>(null);
  const [copied, setCopied] = useState(false);

  const completedCount = [
    form.name.trim().length > 0,
    form.organisation.trim().length > 0,
    isEmail(form.email.trim()),
    form.studentName.trim().length > 0,
    form.studentId.trim().length > 0,
    isDateOfBirth(form.dateOfBirth),
    form.consent,
  ].filter(Boolean).length;

  const progressPercent = Math.round((completedCount / 7) * 100);

  const onChange = (event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (error) {
      setError("");
    }
  };

  const onSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");

    if (
      !form.name.trim() ||
      !form.organisation.trim() ||
      !form.email.trim() ||
      !form.studentName.trim() ||
      !form.studentId.trim() ||
      !form.dateOfBirth
    ) {
      setError(t("required"));
      return;
    }

    if (!isEmail(form.email.trim())) {
      setError(t("invalidEmail"));
      return;
    }

    if (form.studentId.trim().length > 40) {
      setError(t("required"));
      return;
    }

    if (!isDateOfBirth(form.dateOfBirth)) {
      setError(t("invalidDate"));
      return;
    }

    if (!form.consent) {
      setError(t("consentRequired"));
      return;
    }

    setSubmitting(true);

    const studentName = form.studentName.trim();
    const studentId = form.studentId.trim();
    const details = {
      studentName,
      studentId,
      dateOfBirth: form.dateOfBirth,
      requesterName: form.name.trim(),
      organisation: form.organisation.trim(),
    };
    setCopied(false);

    try {
      const response = await fetch("/api/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          requester: {
            name: form.name.trim(),
            organisation: form.organisation.trim(),
            email: form.email.trim(),
            purpose: form.purpose,
          },
          student: {
            fullName: studentName,
            studentId,
            dateOfBirth: form.dateOfBirth,
          },
          consent: true,
        }),
      });

      const data = (await response.json().catch(() => null)) as {
        status?: string;
        reference?: string;
        checkedAt?: string;
        error?: string;
      } | null;

      if (response.status === 400 || response.status === 401 || response.status === 429) {
        setError(
          typeof data?.error === "string" && data.error.trim()
            ? data.error
            : t("required"),
        );
        return;
      }

      const status = data?.status;
      const resolved: VerificationStatus =
        status === "verified" ||
        status === "not_verified" ||
        status === "unable_to_process"
          ? status
          : "unable_to_process";

      setReceipt({
        status: response.ok ? resolved : "unable_to_process",
        reference: typeof data?.reference === "string" ? data.reference : "",
        checkedAt:
          typeof data?.checkedAt === "string" ? data.checkedAt : new Date().toISOString(),
        ...details,
        escalatedTo: form.email.trim(),
      });
      setForm((prev) => ({
        ...prev,
        studentName: "",
        studentId: "",
        dateOfBirth: "",
      }));
    } catch {
      setReceipt({
        status: "unable_to_process",
        reference: "",
        checkedAt: new Date().toISOString(),
        ...details,
        escalatedTo: null,
      });
    } finally {
      setSubmitting(false);
    }
  };

  if (receipt) {
    const checked = formatCheckedAt(receipt.checkedAt, locale);
    const title =
      receipt.status === "verified"
        ? t("verified")
        : receipt.status === "not_verified"
          ? t("notVerified")
          : t("unable");
    const body =
      receipt.status === "verified"
        ? t("verifiedBody")
        : receipt.status === "not_verified"
          ? t("notVerifiedBody")
          : t("unableBody");

    return (
      <div
        className={`verify-card verify-result verify-result--${receipt.status}`}
        role="status"
        data-result={receipt.status}
      >
        <div className="verify-result__top">
          <span
            className={
              receipt.status === "verified" ? "icon-well icon-well--accent" : "icon-well"
            }
          >
            <Icon
              name={
                receipt.status === "verified"
                  ? "check"
                  : receipt.status === "not_verified"
                    ? "shield"
                    : "clock"
              }
            />
          </span>
          <p className={`verify-status verify-status--${receipt.status}`}>{title}</p>
        </div>

        <h2 id="verify-form-heading" className="verify-result__title">
          {title}
        </h2>
        <p className="verify-result__body">{body}</p>
        {receipt.status !== "verified" ? (
          <p className="verify-result__body">
            {receipt.escalatedTo
              ? t("escalatedBody", { email: receipt.escalatedTo })
              : t("offlineBody", { contact: siteConfig.contact.email })}
          </p>
        ) : null}

        {receipt.status === "verified" || receipt.reference || checked ? (
          <div className="verify-receipt-box">
            {receipt.status === "verified" ? (
              <dl className="verify-result__match">
                <div>
                  <dt>{t("matchedName")}</dt>
                  <dd>{receipt.studentName}</dd>
                </div>
                <div>
                  <dt>{t("matchedId")}</dt>
                  <dd className="verify-mono">{receipt.studentId}</dd>
                </div>
              </dl>
            ) : null}

            {receipt.reference || checked ? (
              <dl className="verify-result__meta">
                {receipt.reference ? (
                  <div>
                    <dt>{t("reference")}</dt>
                    <dd className="verify-mono">{receipt.reference}</dd>
                  </div>
                ) : null}
                {checked ? (
                  <div>
                    <dt>{t("checked")}</dt>
                    <dd>{checked}</dd>
                  </div>
                ) : null}
              </dl>
            ) : null}
          </div>
        ) : null}

        {receipt.status !== "verified"
          ? (() => {
              const email = teamEmail(receipt);
              return (
                <div className="verify-contact">
                  <p className="verify-result__body">{t("contactPrompt")}</p>
                  <div className="verify-contact__actions">
                    <a className="cta" href={email.mailto}>
                      <span>{t("emailTeam")}</span>
                      <Icon name="arrow-right" className="size-4" />
                    </a>
                    <a
                      className="cta-secondary"
                      href={email.gmail}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      {t("openGmail")}
                    </a>
                    <button
                      type="button"
                      className="cta-secondary"
                      onClick={() => {
                        void navigator.clipboard
                          ?.writeText(
                            `To: ${siteConfig.contact.email}\nCc: ${siteConfig.contact.emailCc}\n\n${email.body}`,
                          )
                          .then(() => setCopied(true))
                          .catch(() => setCopied(false));
                      }}
                    >
                      {copied ? t("copied") : t("copyDetails")}
                    </button>
                  </div>
                </div>
              );
            })()
          : null}

        <button
          type="button"
          className="cta-secondary mt-7"
          onClick={() => setReceipt(null)}
        >
          {t("another")}
        </button>
      </div>
    );
  }

  return (
    <form className="verify-card" onSubmit={onSubmit} noValidate>
      <div className="verify-card__header">
        <div>
          <h2 id="verify-form-heading" className="verify-card__title">
            {t("heading")}
          </h2>
          <p className="verify-card__intro">{t("intro")}</p>
        </div>
        <div className="verify-progress" aria-label={t("progressLabel")}>
          <span className="verify-progress__label">
            {t("fieldsComplete", { done: completedCount, total: 7 })}
          </span>
          <span className="verify-progress__track" aria-hidden="true">
            <span
              className="verify-progress__fill"
              style={{ width: `${progressPercent}%` }}
            />
          </span>
        </div>
      </div>

      <fieldset className="verify-group">
        <legend>
          <span className="verify-step-num">01</span>
          <span>{t("yourDetails")}</span>
        </legend>
        <div className="verify-fields">
          <label className="field">
            <span className="field__label">{t("yourName")}</span>
            <input
              className="field__control"
              name="name"
              type="text"
              autoComplete="name"
              required
              maxLength={120}
              value={form.name}
              onChange={onChange}
            />
          </label>
          <label className="field">
            <span className="field__label">{t("organisation")}</span>
            <input
              className="field__control"
              name="organisation"
              type="text"
              autoComplete="organization"
              required
              maxLength={160}
              value={form.organisation}
              onChange={onChange}
            />
          </label>
          <label className="field">
            <span className="field__label">{t("email")}</span>
            <input
              className="field__control"
              name="email"
              type="email"
              autoComplete="email"
              required
              maxLength={180}
              value={form.email}
              onChange={onChange}
            />
          </label>
          <label className="field">
            <span className="field__label">{t("purpose")}</span>
            <select
              className="field__control"
              name="purpose"
              value={form.purpose}
              onChange={onChange}
            >
              <option value="employment">{t("purposeEmployment")}</option>
              <option value="admission">{t("purposeAdmission")}</option>
              <option value="other">{t("purposeOther")}</option>
            </select>
          </label>
        </div>
      </fieldset>

      <fieldset className="verify-group">
        <legend>
          <span className="verify-step-num">02</span>
          <span>{t("studentDetails")}</span>
        </legend>
        <div className="verify-fields">
          <label className="field field--full">
            <span className="field__label">{t("studentName")}</span>
            <input
              className="field__control"
              name="studentName"
              type="text"
              autoComplete="off"
              required
              maxLength={120}
              value={form.studentName}
              onChange={onChange}
            />
          </label>
          <label className="field">
            <span className="field__label">{t("studentId")}</span>
            <input
              className="field__control verify-mono"
              name="studentId"
              type="text"
              autoComplete="off"
              required
              maxLength={40}
              spellCheck={false}
              value={form.studentId}
              onChange={onChange}
            />
          </label>
          <label className="field">
            <span className="field__label">{t("dateOfBirth")}</span>
            <input
              className="field__control verify-mono"
              name="dateOfBirth"
              type="date"
              required
              value={form.dateOfBirth}
              onChange={onChange}
            />
          </label>
        </div>
      </fieldset>

      <label className={`verify-consent ${form.consent ? "is-checked" : ""}`}>
        <input
          name="consent"
          type="checkbox"
          checked={form.consent}
          onChange={(event) => {
            setForm((prev) => ({ ...prev, consent: event.target.checked }));
            if (error) {
              setError("");
            }
          }}
        />
        <span>
          {t("consentBefore")} <Link href="/privacy-policy">{t("consentLink")}</Link>.
        </span>
      </label>

      {error ? (
        <p className="contact-form__error" role="alert">
          {error}
        </p>
      ) : null}

      <div className="verify-actions">
        <button type="submit" className="cta verify-submit" disabled={submitting}>
          <span>{submitting ? t("submitting") : t("submit")}</span>
          <Icon name="arrow-right" className="size-4" />
        </button>
        <p className="verify-actions__note">{t("notice")}</p>
      </div>
    </form>
  );
}
