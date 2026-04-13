"use client";

import { useState } from "react";
import type { Notice } from "@/types";

interface NoticeBoardProps {
  notices: Notice[];
  canEdit?: boolean;
  onDelete?: (id: string) => void;
}

export function NoticeBoard({ notices, canEdit, onDelete }: NoticeBoardProps) {
  const [expanded, setExpanded] = useState<string | null>(null);

  if (notices.length === 0) {
    return (
      <div className="text-center py-10 text-gray-400 dark:text-gray-500 text-sm border border-dashed border-gray-200 dark:border-gray-700 rounded-xl">
        등록된 공지가 없습니다.
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {notices.map((n) => (
        <div key={n.noticeId} className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl overflow-hidden">
          <button
            className="w-full flex items-center justify-between px-4 py-3 text-left hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors"
            onClick={() => setExpanded(expanded === n.noticeId ? null : n.noticeId)}
          >
            <div>
              <p className="text-sm font-medium text-gray-900 dark:text-gray-100">{n.title}</p>
              <p className="text-xs text-gray-400 dark:text-gray-500 mt-0.5">
                {n.author} · {new Date(n.createdAt).toLocaleDateString("ko-KR")}
              </p>
            </div>
            <span className="text-gray-400 dark:text-gray-500 text-xs ml-2">{expanded === n.noticeId ? "▲" : "▼"}</span>
          </button>

          {expanded === n.noticeId && (
            <div className="px-4 pb-4 border-t border-gray-100 dark:border-gray-700">
              <p className="text-sm text-gray-700 dark:text-gray-300 whitespace-pre-wrap pt-3 leading-relaxed">{n.content}</p>
              {canEdit && onDelete && (
                <div className="flex justify-end mt-3">
                  <button
                    onClick={() => onDelete(n.noticeId)}
                    className="text-xs text-red-500 dark:text-red-400 hover:text-red-700 dark:hover:text-red-300 transition-colors"
                  >
                    삭제
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
