import type { RenewalFlag } from "../types";

/** Certificate No. = CPD REF + R/NR + Sr No */
export function buildCertificateNumber(
  cpdRef: string,
  rNr: RenewalFlag,
  srNo: number | string,
) {
  const ref = cpdRef.trim().replace(/\s+/g, " ");
  return `${ref}${rNr}${srNo}`.replace(/\s+/g, "");
}

export function nextSrNo(existing: number[]) {
  const max = existing.length ? Math.max(...existing) : 0;
  return max + 1;
}
