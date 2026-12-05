import * as XLSX from "xlsx";
import { buildCertificateNumber } from "./certificateNumber";
import { excelSerialToIso, formatCertificateDate } from "./format";
import type { RenewalFlag } from "../types";

export type BulkRow = {
  rowNumber: number;
  cpdRef: string;
  rNr: string;
  srNo: string;
  certification: string;
  name: string;
  duration: string;
  startDate: string;
  completionDate: string;
  certificateNumber: string;
  remarks: string;
  errors: string[];
};

const HEADERS = [
  "CPD REF",
  "R / NR",
  "Srno",
  "Certification",
  "Name",
  "Duration",
  "Start Date",
  "Completion Date",
  "Certificate Number",
  "Remarks",
] as const;

function cell(value: unknown): string {
  if (value == null) return "";
  if (typeof value === "number") return String(value);
  return String(value).trim();
}

function parseDateCell(value: unknown): string {
  if (value == null || value === "") return "";
  if (typeof value === "number") return excelSerialToIso(value);
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    return value.toISOString().slice(0, 10);
  }
  const text = String(value).trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(text)) return text;
  const asNumber = Number(text);
  if (!Number.isNaN(asNumber) && text !== "" && /^\d+(\.\d+)?$/.test(text)) {
    return excelSerialToIso(asNumber);
  }
  const parsed = new Date(text);
  if (!Number.isNaN(parsed.getTime())) return parsed.toISOString().slice(0, 10);
  return text;
}

function isBlankRow(parts: string[]) {
  return parts.every((part) => !part);
}

export function downloadSampleTemplate() {
  const rows: string[][] = [
    [...HEADERS],
    [
      "RABGA: ind/82525/jd-aplcert /UKLRS:155425/UKRLP:10081887",
      "NR",
      "10",
      "CPD-UK SWIMMING INSTRUCTOR",
      "SAMPLE STUDENT",
      "6 Months",
      "2025-01-01",
      "2025-06-30",
      "",
      "Example row",
    ],
  ];
  const sheet = XLSX.utils.aoa_to_sheet(rows);
  const book = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(book, sheet, "Register");
  XLSX.writeFile(book, "cpd-certificate-register-template.xlsx");
}

export function parseRegisterFile(
  buffer: ArrayBuffer,
  existingCertificateNos: Set<string>,
): BulkRow[] {
  const book = XLSX.read(buffer, { type: "array", cellDates: true });
  const sheet = book.Sheets[book.SheetNames[0]];
  const matrix = XLSX.utils.sheet_to_json<(string | number | Date | null)[]>(sheet, {
    header: 1,
    defval: "",
    raw: true,
  });

  const rows: BulkRow[] = [];
  for (let i = 1; i < matrix.length; i += 1) {
    const raw = matrix[i] ?? [];
    const values = [
      cell(raw[0]),
      cell(raw[1]),
      cell(raw[2]),
      cell(raw[3]),
      cell(raw[4]),
      cell(raw[5]),
      parseDateCell(raw[6]),
      parseDateCell(raw[7]),
      cell(raw[8]),
      cell(raw[9]),
    ];
    if (isBlankRow(values)) continue;

    const cpdRef = values[0];
    const rNr = values[1].toUpperCase();
    const srNo = values[2];
    let certificateNumber = values[8];
    if (!certificateNumber && cpdRef && (rNr === "R" || rNr === "NR") && srNo) {
      certificateNumber = buildCertificateNumber(cpdRef, rNr as RenewalFlag, srNo);
    }

    const errors: string[] = [];
    if (!values[4]) errors.push("Name is required");
    if (!values[3]) errors.push("Certification is required");
    if (!values[5]) errors.push("Duration is required");
    if (!values[6] || !/^\d{4}-\d{2}-\d{2}$/.test(values[6])) {
      errors.push("Start Date is invalid");
    }
    if (!values[7] || !/^\d{4}-\d{2}-\d{2}$/.test(values[7])) {
      errors.push("Completion Date is invalid");
    }
    if (rNr && rNr !== "R" && rNr !== "NR") errors.push("R / NR must be R or NR");
    if (certificateNumber && existingCertificateNos.has(certificateNumber)) {
      errors.push("Duplicate certificate number");
    }

    rows.push({
      rowNumber: i + 1,
      cpdRef,
      rNr,
      srNo,
      certification: values[3],
      name: values[4],
      duration: values[5],
      startDate: values[6],
      completionDate: values[7],
      certificateNumber,
      remarks: values[9],
      errors,
    });
  }

  return rows;
}

export function exportRegisterRows(
  rows: Array<Record<string, string | number>>,
  filename: string,
) {
  const sheet = XLSX.utils.json_to_sheet(
    rows.map((row) => ({
      "CPD REF": row.cpdRef,
      "R / NR": row.rNr,
      Srno: row.srNo,
      Certification: row.certification,
      Name: row.name,
      Duration: row.duration,
      "Start Date": formatCertificateDate(String(row.startDate)),
      "Completion Date": formatCertificateDate(String(row.completionDate)),
      "Certificate Number": row.certificateNumber,
      Remarks: row.remarks,
    })),
  );
  const book = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(book, sheet, "Register");
  XLSX.writeFile(book, filename);
}
