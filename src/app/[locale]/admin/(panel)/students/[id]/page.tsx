import { Suspense } from "react";
import StudentDetailPage from "./PageClient";

export const instant = false;

export default function StudentDetailRoute() {
  return (
    <Suspense fallback={null}>
      <StudentDetailPage />
    </Suspense>
  );
}
