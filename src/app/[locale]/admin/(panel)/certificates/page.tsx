import { Suspense } from "react";
import CertificateGeneratorPage from "./PageClient";

export const instant = false;

export default function CertificatesPage() {
  return (
    <Suspense fallback={null}>
      <CertificateGeneratorPage />
    </Suspense>
  );
}
