"use client";

import { useState } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";

export default function LoginVerifyPage() {
  const { update } = useSession();
  const router = useRouter();
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleVerify() {
    if (!code.trim()) {
      setError("접근 코드를 입력하세요.");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const updated = await update({ pendingCode: code.trim() });
      if (updated?.user?.role) {
        router.push("/login/redirect");
        router.refresh();
      } else {
        setError("잘못된 접근 코드입니다.");
      }
    } catch {
      setError("오류가 발생했습니다. 다시 시도해주세요.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center page-gradient">
      <div className="glass-card w-full max-w-sm p-8 space-y-6">
        <div className="text-center space-y-2">
          <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">접근 코드 입력</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            관리자로부터 받은 접근 코드를 입력하세요.
          </p>
        </div>
        <div className="space-y-4">
          <input
            type="text"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleVerify()}
            placeholder="접근 코드"
            className="w-full glass-input px-4 py-3 text-center text-lg tracking-widest font-mono rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-400"
            autoComplete="off"
          />
          {error && (
            <p className="text-sm text-red-500 dark:text-red-400 text-center">{error}</p>
          )}
          <button
            onClick={handleVerify}
            disabled={loading}
            className="w-full py-3 bg-amber-500 hover:bg-amber-600 disabled:opacity-60 text-white rounded-xl font-semibold transition-colors"
          >
            {loading ? "확인 중..." : "확인"}
          </button>
        </div>
      </div>
    </div>
  );
}
