import type { NextAuthOptions, Session } from "next-auth";
import type { JWT } from "next-auth/jwt";
import GoogleProvider from "next-auth/providers/google";
import CredentialsProvider from "next-auth/providers/credentials";
import type { UserRole } from "@/types";

const ADMIN_EMAILS = (process.env.ADMIN_EMAILS ?? "").split(",").map((e) => e.trim());

/**
 * Sheets [역할] 시트에서 MANAGER 이메일을 조회하여 역할 결정.
 * 서버 부트 타임에 1회 캐싱 (5분 TTL).
 */
let _managerCache: { emails: string[]; fetchedAt: number } | null = null;
const CACHE_TTL_MS = 5 * 60 * 1000;

async function resolveRole(email: string): Promise<UserRole> {
  // 로컬 개발 전용 역할 오버라이드 (프로덕션에서는 무시)
  const devRole = process.env.DEV_ROLE as UserRole | undefined;
  if (devRole && process.env.NODE_ENV !== "production") {
    if (["ADMIN", "MANAGER", "TEACHER"].includes(devRole)) return devRole;
  }

  if (ADMIN_EMAILS.includes(email)) return "ADMIN";

  // 캐시 만료 또는 미초기화 시 Sheets 조회
  const now = Date.now();
  if (!_managerCache || now - _managerCache.fetchedAt > CACHE_TTL_MS) {
    try {
      const { getManagerEmails } = await import("@/lib/google/sheets");
      const emails = await getManagerEmails();
      _managerCache = { emails, fetchedAt: now };
    } catch {
      // Sheets 미설정 환경(로컬 개발)에서는 캐시 없이 TEACHER 반환
      _managerCache = { emails: [], fetchedAt: now };
    }
  }

  if (_managerCache.emails.includes(email)) return "MANAGER";
  return "TEACHER";
}

const IS_DEV = process.env.NODE_ENV !== "production";

const devCredentialsProvider = CredentialsProvider({
  id: "dev-role",
  name: "개발용 역할 선택",
  credentials: {
    role: { label: "Role", type: "text" },
  },
  async authorize(credentials) {
    if (!IS_DEV) return null;
    const role = credentials?.role as UserRole;
    if (!["ADMIN", "MANAGER", "TEACHER"].includes(role)) return null;
    return {
      id: `dev-${role}`,
      name: `개발계정 (${role})`,
      email: `dev-${role.toLowerCase()}@localhost`,
      role,
    };
  },
});

export const authOptions: NextAuthOptions = {
  providers: [
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID!,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
    }),
    ...(IS_DEV ? [devCredentialsProvider] : []),
  ],
  callbacks: {
    async jwt({ token, user, profile }): Promise<JWT> {
      // 개발용 credentials 로그인: user 객체에 role이 있음
      if (user && "role" in user) {
        token.role = (user as { role: UserRole }).role;
        return token;
      }
      // Google OAuth 로그인
      if (profile?.email) {
        token.role = await resolveRole(profile.email);
      }
      return token;
    },
    async session({ session, token }): Promise<Session> {
      if (session.user) {
        (session.user as Session["user"] & { role: UserRole }).role =
          token.role as UserRole;
      }
      return session;
    },
  },
  pages: {
    signIn: "/login",
  },
};
