"use client";

import { useEffect } from "react";
import { useRouter } from "@/i18n/navigation";

/** Legacy path — courses live at /admin/courses. */
export default function CertificationsRedirect() {
  const router = useRouter();
  useEffect(() => {
    router.replace("/admin/courses");
  }, [router]);
  return null;
}
