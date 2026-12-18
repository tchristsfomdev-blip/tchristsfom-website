"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { formatCertificateDate } from "../lib/format";

export type CertificateFields = {
  studentName: string;
  certification: string;
  duration: string;
  completionDate: string;
  certificateNo: string;
  studentId: string;
  cpdRef: string;
  authorised: string;
  academic: string;
  accreditation?: string;
};

/** CSS reference pixel width of 210mm (A4) at 96dpi. */
const A4_WIDTH_PX = (210 * 96) / 25.4;

/**
 * Lines under each signature, as on the approved certificate (Sample Final.pdf).
 * Same values as SIGNATURE_LINES in the API's certificates/pdf.ts. The last line
 * of each column is bold. Org settings override the first two columns when set.
 */
const SIGNATURE_LINES = {
  authorised: [
    "TchristsFoM International Consultants Pvt Ltd.",
    "Model Wellness & Leadership Academy",
    "RABGA: IND/82525/JD-aplcert",
  ],
  academic: [
    "RA British Global Academy- TchristsFoM",
    "International Consultants Consortium",
    "UKLRS:155425",
  ],
  accreditation: ["RABGA: ind/82525/jd-aplcert", "UKLRS:155425", "UKRLP:10081887"],
};

function splitOrgLines(value: string, fallback: string[]) {
  const text = value.trim();
  if (!text) return fallback;
  const parts = text
    .split(/\n/)
    .map((part) => part.trim())
    .filter(Boolean);
  return (parts.length ? parts : fallback).slice(0, 4);
}

function SignLines({ lines }: { lines: string[] }) {
  return lines.map((line, i) => (
    <span
      key={`${i}-${line}`}
      className={
        i === lines.length - 1
          ? "admin-cert__sign-text admin-cert__sign-text--key"
          : "admin-cert__sign-text"
      }
    >
      {line}
    </span>
  ));
}

/**
 * Official A4 layout. Screen preview is a scaled copy of the same mm/pt page
 * used for print/PDF so sizes match.
 */
export function CertificatePreview({ fields }: { fields: CertificateFields }) {
  const stageRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);

  const authorisedLines = splitOrgLines(fields.authorised, SIGNATURE_LINES.authorised);
  const academicLines = splitOrgLines(fields.academic, SIGNATURE_LINES.academic);
  // Fixed, as on the approved certificate; not editable per certificate.
  const cpdLines = SIGNATURE_LINES.accreditation;

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;

    const update = () => {
      const width = stage.clientWidth;
      if (width > 0) setScale(width / A4_WIDTH_PX);
    };

    update();
    const observer = new ResizeObserver(update);
    observer.observe(stage);
    return () => observer.disconnect();
  }, []);

  return (
    <div className="admin-cert" aria-label="Certificate preview">
      <div
        className="admin-cert__stage"
        ref={stageRef}
        style={{ "--cert-scale": String(scale) } as CSSProperties}
      >
        <div className="admin-cert__page">
          <div className="admin-cert__border">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/certificate/watermark.jpg"
              alt=""
              className="admin-cert__watermark"
              aria-hidden
            />

            <header className="admin-cert__header">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/certificate/header-banner.png?v=4"
                alt="TchristsFoM CPD certificate header"
                className="admin-cert__header-img"
              />
            </header>

            <div className="admin-cert__body">
              <h3 className="admin-cert__title">CERTIFICATE OF ACHIEVEMENT</h3>
              <p className="admin-cert__subtitle">
                CONTINUING PROFESSIONAL DEVELOPMENT &nbsp;|&nbsp; CPD
              </p>

              <p className="admin-cert__copy admin-cert__copy--presented">
                This is proudly presented to
              </p>
              <p className="admin-cert__name">
                {(fields.studentName || "STUDENT NAME").toUpperCase()}
              </p>
              <p className="admin-cert__copy">
                for successfully completing the professional training programme
              </p>
              <p className="admin-cert__programme">
                {(fields.certification || "CERTIFICATION NAME").toUpperCase()}
              </p>
              <p className="admin-cert__copy">
                having fulfilled the prescribed learning, assessment and practical
                requirements.
              </p>

              <p className="admin-cert__meta">
                Programme Duration: <strong>{fields.duration.trim() || "—"}</strong>
                {"     |     "}
                Completion Date:{" "}
                <strong>{formatCertificateDate(fields.completionDate) || "—"}</strong>
              </p>
              <p className="admin-cert__meta admin-cert__meta--certno">
                Student ID: <strong>{fields.studentId.trim() || "—"}</strong>
                {"     /     "}
                Certificate No.: <strong>{fields.certificateNo.trim() || "—"}</strong>
              </p>
            </div>

            <div className="admin-cert__bottom">
              <div className="admin-cert__signs">
                <div className="admin-cert__sign">
                  <div className="admin-cert__sign-img-wrap">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src="/images/certificate/sign-authorised.png?v=6"
                      alt=""
                      className="admin-cert__sign-img"
                    />
                  </div>
                  <div className="admin-cert__sign-line" aria-hidden />
                  <strong>AUTHORISED SIGNATORY</strong>
                  <SignLines lines={authorisedLines} />
                </div>

                <div className="admin-cert__sign">
                  <div className="admin-cert__sign-img-wrap">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src="/images/certificate/sign-academic.png?v=6"
                      alt=""
                      className="admin-cert__sign-img"
                    />
                  </div>
                  <div className="admin-cert__sign-line" aria-hidden />
                  <strong>ACADEMIC / PROGRAMME HEAD</strong>
                  <SignLines lines={academicLines} />
                </div>

                <div className="admin-cert__sign">
                  <div className="admin-cert__sign-img-wrap">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src="/images/certificate/sign-accreditation.png?v=6"
                      alt=""
                      className="admin-cert__sign-img"
                    />
                  </div>
                  <div className="admin-cert__sign-line" aria-hidden />
                  <strong>CPD / ACCREDITATION REFERENCE</strong>
                  <SignLines lines={cpdLines} />
                </div>
              </div>

              <footer className="admin-cert__footer">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/images/certificate/footer-partners.png"
                  alt="Partnership logos"
                  className="admin-cert__footer-img"
                />
              </footer>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
