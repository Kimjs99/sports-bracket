/**
 * 로그인 완료 후 역할에 따라 대시보드로 자동 이동
 * Google OAuth / 개발용 credentials 공통 callbackUrl
 */
import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { authOptions } from "@/lib/auth";

export default async function LoginRedirectPage() {
  const session = await getServerSession(authOptions);

  if (!session) redirect("/login");

  const role = session.user.role;
  if (role === "ADMIN")   redirect("/admin/dashboard");
  if (role === "MANAGER") redirect("/manager/bracket/create");
  if (role === "TEACHER") redirect("/teacher/dashboard");

  redirect("/");
}
