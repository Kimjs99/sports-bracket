import type { NextAuthOptions, Session } from "next-auth";
import type { JWT } from "next-auth/jwt";
import GoogleProvider from "next-auth/providers/google";
import type { UserRole } from "@/types";

export const authOptions: NextAuthOptions = {
  providers: [
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID!,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
    }),
  ],
  callbacks: {
    async jwt({ token, account, trigger, session }): Promise<JWT> {
      if (account) {
        // 최초 로그인: Google 인증 완료, 역할 코드 검증 대기
        token.pending = true;
        token.role = undefined;
      }
      if (trigger === "update" && session?.pendingCode) {
        // 코드 검증: /login/verify에서 update() 호출 시
        const { getValidRoleByCode } = await import("@/lib/google/sheets");
        const role = await getValidRoleByCode(session.pendingCode as string);
        if (role) {
          token.role = role;
          token.pending = false;
        }
      }
      return token;
    },
    async session({ session, token }): Promise<Session> {
      if (session.user) {
        session.user.role = token.role as UserRole;
        session.user.pending = !!token.pending;
      }
      return session;
    },
  },
  pages: {
    signIn: "/login",
  },
};
