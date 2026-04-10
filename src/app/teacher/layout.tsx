import type { ReactNode } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";

export default function TeacherLayout({ children }: { children: ReactNode }) {
  return <DashboardLayout title="담당교사">{children}</DashboardLayout>;
}
