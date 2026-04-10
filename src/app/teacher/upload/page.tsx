"use client";

import { useState } from "react";

const SPORTS = ["축구", "배구", "농구", "배드민턴", "탁구"];

export default function TeacherUploadPage() {
  const [sport, setSport] = useState("");
  const [schoolName, setSchoolName] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [result, setResult] = useState<{ url: string } | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleUpload(e: React.FormEvent) {
    e.preventDefault();
    if (!file || !sport || !schoolName.trim()) {
      setError("종목, 학교명, 파일을 모두 입력하세요.");
      return;
    }
    setUploading(true);
    setError(null);
    const formData = new FormData();
    formData.append("file", file);
    formData.append("sport", sport);
    formData.append("schoolName", schoolName);

    try {
      const res = await fetch("/api/attachments/upload", { method: "POST", body: formData });
      const json = await res.json();
      if (!json.ok) throw new Error(json.message);
      setResult(json.data);
      setFile(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "업로드 중 오류가 발생했습니다.");
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="max-w-md space-y-6">
      <h2 className="text-xl font-bold text-gray-900">참가신청서 업로드</h2>
      <p className="text-sm text-gray-500">PDF, JPG, PNG 파일 / 최대 10MB</p>

      <form onSubmit={handleUpload} className="space-y-4">
        {/* 종목 */}
        <div>
          <label className="block text-xs font-medium text-gray-500 mb-2">종목</label>
          <div className="flex flex-wrap gap-2">
            {SPORTS.map((s) => (
              <button type="button" key={s} onClick={() => setSport(s)}
                className={`px-3 py-1.5 rounded-lg border text-sm font-medium transition-colors ${sport === s ? "bg-blue-600 border-blue-600 text-white" : "border-gray-300 text-gray-700 hover:bg-gray-50"}`}>
                {s}
              </button>
            ))}
          </div>
        </div>

        {/* 학교명 */}
        <div>
          <label className="block text-xs font-medium text-gray-500 mb-1.5">학교명</label>
          <input value={schoolName} onChange={(e) => setSchoolName(e.target.value)}
            placeholder="○○중학교"
            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
        </div>

        {/* 파일 */}
        <div>
          <label className="block text-xs font-medium text-gray-500 mb-1.5">파일</label>
          <label className="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed border-gray-300 rounded-xl cursor-pointer hover:border-blue-400 transition-colors">
            {file ? (
              <div className="text-center">
                <p className="text-sm font-medium text-gray-700">{file.name}</p>
                <p className="text-xs text-gray-400 mt-1">{(file.size / 1024 / 1024).toFixed(2)} MB</p>
              </div>
            ) : (
              <div className="text-center">
                <p className="text-sm text-gray-500">클릭하여 파일 선택</p>
                <p className="text-xs text-gray-400 mt-1">PDF · JPG · PNG</p>
              </div>
            )}
            <input type="file" accept=".pdf,.jpg,.jpeg,.png" className="hidden"
              onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
          </label>
        </div>

        {error && <p className="text-sm text-red-500">{error}</p>}

        {result && (
          <div className="bg-green-50 border border-green-200 rounded-lg p-3 text-sm">
            업로드 완료 ·{" "}
            <a href={result.url} target="_blank" rel="noopener noreferrer" className="text-green-700 underline">
              파일 보기
            </a>
          </div>
        )}

        <button type="submit" disabled={uploading}
          className="w-full py-3 bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white rounded-xl font-medium transition-colors">
          {uploading ? "업로드 중..." : "업로드"}
        </button>
      </form>
    </div>
  );
}
