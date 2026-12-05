"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { formatCertificateDate } from "../lib/format";

export type CertificateFields = {
  studentName: string;
  certification: string;
  duration: string;
  completionDate: string;
  certificateNo: string;
  cpdRef: string;
  authorised: string;
  academic: string;
  accreditation?: string;
};

/** CSS reference pixel width of 210mm (A4) at 96dpi. */
const A4_WIDTH_PX = (210 * 96) / 25.4;

function splitOrgLines(value: string, fallback: string[]) {
  const text = value.trim();
  if (!text) return fallback;
  const parts = text
    .split(/\n|(?<=Ltd\.)\s+|(?<=Academy)\s*[-–—]\s*/i)
    .map((part) => part.trim())
    .filter(Boolean);
  const lines = parts.length ? parts : fallback;
  // Keep "Pvt Ltd." on one line so the block stays exactly two lines.
  return lines.map((line) => line.replace(/\s+Pvt\s+Ltd\./gi, "\u00a0Pvt\u00a0Ltd."));
}

function splitCpdLines(value: string) {
  return value
    .split(/\s*\/\s*|\n/)
    .map((part) => part.trim())
    .filter(Boolean);
}

/**
 * Official A4 layout. Screen preview is a scaled copy of the same mm/pt page
 * used for print/PDF so sizes match.
 */
export function CertificatePreview({ fields }: { fields: CertificateFields }) {
  const stageRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);

  const authorisedLines = splitOrgLines(fields.authorised, [
    "TchristsFoM International Consultants Pvt Ltd.",
    "Model Wellness & Leadership Academy",
  ]).slice(0, 2);
  const cpdLines = splitCpdLines(fields.cpdRef || "");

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
                  {authorisedLines.map((line) => (
                    <span key={line}>{line}</span>
                  ))}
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
                  {cpdLines.map((line) => (
                    <span key={line} className="admin-cert__cpd-line">
                      {line}
                    </span>
                  ))}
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
