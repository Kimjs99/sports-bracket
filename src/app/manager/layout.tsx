import type { ReactNode } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";

export default function ManagerLayout({ children }: { children: ReactNode }) {
  return <DashboardLayout title="종목별 관리자">{children}</DashboardLayout>;
}
