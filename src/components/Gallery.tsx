"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import type { ScreenshotItem } from "@/lib/types";
import { deleteItemAction } from "@/app/actions";

export default function Gallery({ items }: { items: ScreenshotItem[] }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  if (items.length === 0) {
    return (
      <p className="text-center text-sm text-black/50 dark:text-white/50 py-16">
        No screenshots yet. Upload some above, or add a folder in Settings.
      </p>
    );
  }

  function handleDelete(id: string) {
    if (!confirm("Remove this screenshot from ScreenNotes?")) return;
    startTransition(async () => {
      await deleteItemAction(id);
      router.refresh();
    });
  }

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
      {items.map((item, index) => (
        <div
          key={item.id}
          className="group relative aspect-[3/4] rounded-lg overflow-hidden border border-black/10 dark:border-white/10 bg-black/5 dark:bg-white/5"
        >
          <Link href={`/carousel/${item.id}`} className="block w-full h-full">
            {item.missing ? (
              <div className="w-full h-full flex items-center justify-center text-xs text-red-500 p-2 text-center">
                File missing on disk
              </div>
            ) : (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={`/api/image/${item.id}`}
                alt={item.fileName}
                loading={index < 10 ? "eager" : "lazy"}
                className="w-full h-full object-cover"
              />
            )}
          </Link>
          <span className="absolute bottom-1 left-1 rounded bg-black/60 text-white text-[10px] px-1.5 py-0.5">
            {item.timerSeconds}s
          </span>
          <button
            type="button"
            onClick={() => handleDelete(item.id)}
            disabled={isPending}
            aria-label="Remove screenshot"
            className="absolute top-1 right-1 rounded-full bg-black/60 text-white w-6 h-6 flex items-center justify-center text-xs opacity-0 group-hover:opacity-100 transition-opacity"
          >
            ×
          </button>
        </div>
      ))}
    </div>
  );
}
