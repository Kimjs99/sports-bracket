"use client";

import { useState } from "react";
import useSWR, { mutate } from "swr";
import { NoticeBoard } from "@/components/notices/NoticeBoard";
import type { Notice, ApiResponse } from "@/types";

const SPORTS = ["축구", "배구", "농구", "배드민턴", "탁구"];
const fetcher = (url: string) => fetch(url).then((r) => r.json());

export default function ManagerNoticesPage() {
  const [sport, setSport] = useState(SPORTS[0]);
  const api = `/api/notices?sport=${encodeURIComponent(sport)}`;
  const { data } = useSWR<ApiResponse<Notice[]>>(api, fetcher);
  const notices = data?.ok ? data.data : [];

  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [posting, setPosting] = useState(false);

  async function handlePost() {
    if (!title.trim() || !content.trim()) return;
    setPosting(true);
    await fetch("/api/notices", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sport, title, content }),
    });
    setTitle("");
    setContent("");
    setPosting(false);
    mutate(api);
  }

  async function handleDelete(id: string) {
    await fetch(`/api/notices/${id}`, { method: "DELETE" });
    mutate(api);
  }

  return (
    <div className="space-y-6 max-w-2xl">
      <h2 className="text-xl font-bold text-gray-900">공지 게시판 관리</h2>

      {/* 종목 선택 */}
      <div className="flex flex-wrap gap-2">
        {SPORTS.map((s) => (
          <button key={s} onClick={() => setSport(s)}
            className={`px-3 py-1.5 rounded-lg border text-sm font-medium transition-colors ${sport === s ? "bg-blue-600 border-blue-600 text-white" : "border-gray-300 text-gray-700 hover:bg-gray-50"}`}>
            {s}
          </button>
        ))}
      </div>

      {/* 공지 작성 */}
      <div className="bg-white border border-gray-200 rounded-xl p-5 space-y-3">
        <h3 className="font-semibold text-gray-800">새 공지 작성</h3>
        <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="제목"
          className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
        <textarea rows={4} value={content} onChange={(e) => setContent(e.target.value)} placeholder="내용"
          className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none" />
        <button onClick={handlePost} disabled={posting || !title.trim() || !content.trim()}
          className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white rounded-lg text-sm font-medium transition-colors">
          {posting ? "등록 중..." : "공지 등록"}
        </button>
      </div>

      <NoticeBoard notices={notices} canEdit onDelete={handleDelete} />
    </div>
  );
}
