import type { NextAuthOptions, Session } from "next-auth";
import type { JWT } from "next-auth/jwt";
import GoogleProvider from "next-auth/providers/google";
import type { UserRole } from "@/types";

const ADMIN_EMAILS = (process.env.ADMIN_EMAILS ?? "").split(",").map((e) => e.trim());

/**
 * Sheets [역할] 시트에서 MANAGER 이메일을 조회하여 역할 결정.
 * 서버 부트 타임에 1회 캐싱 (5분 TTL).
 */
let _managerCache: { emails: string[]; fetchedAt: number } | null = null;
const CACHE_TTL_MS = 5 * 60 * 1000;

async function resolveRole(email: string): Promise<UserRole> {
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

export const authOptions: NextAuthOptions = {
  providers: [
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID!,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
    }),
  ],
  callbacks: {
    async jwt({ token, profile }): Promise<JWT> {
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
