import { Suspense } from "react";
import StudentsPage from "./PageClient";

export const instant = false;

export default function StudentsRoute() {
  return (
    <Suspense fallback={null}>
      <StudentsPage />
    </Suspense>
  );
}
