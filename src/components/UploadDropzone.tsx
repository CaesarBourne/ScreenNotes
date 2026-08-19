"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, type DragEvent } from "react";

export default function UploadDropzone() {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);

  async function uploadFiles(files: FileList | File[]) {
    const list = Array.from(files);
    if (list.length === 0) return;
    setIsUploading(true);
    setStatus(`Uploading ${list.length} file${list.length > 1 ? "s" : ""}...`);

    const formData = new FormData();
    for (const file of list) formData.append("files", file);

    try {
      const res = await fetch("/api/upload", { method: "POST", body: formData });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setStatus(data.error ?? "Upload failed.");
      } else {
        setStatus(`Added ${data.items.length} screenshot${data.items.length > 1 ? "s" : ""}.`);
        router.refresh();
      }
    } catch {
      setStatus("Upload failed.");
    } finally {
      setIsUploading(false);
      setTimeout(() => setStatus(null), 4000);
    }
  }

  function handleDrop(e: DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files?.length) uploadFiles(e.dataTransfer.files);
  }

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        setIsDragging(true);
      }}
      onDragLeave={() => setIsDragging(false)}
      onDrop={handleDrop}
      onClick={() => inputRef.current?.click()}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") inputRef.current?.click();
      }}
      className={`rounded-xl border-2 border-dashed p-6 text-center cursor-pointer transition-colors ${
        isDragging
          ? "border-blue-500 bg-blue-500/5"
          : "border-black/15 dark:border-white/15 hover:border-black/30 dark:hover:border-white/30"
      }`}
    >
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        multiple
        className="hidden"
        onChange={(e) => e.target.files && uploadFiles(e.target.files)}
      />
      <p className="text-sm text-black/70 dark:text-white/70">
        {isUploading
          ? status
          : status ?? "Drag screenshots here, or click to choose files"}
      </p>
      <p className="text-xs text-black/40 dark:text-white/40 mt-1">
        Or reference a folder on your Desktop instead — see Settings
      </p>
    </div>
  );
}
