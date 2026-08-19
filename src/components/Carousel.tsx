"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import type { ScreenshotItem } from "@/lib/types";
import { updateItemTimerAction, deleteItemAction } from "@/app/actions";

export default function Carousel({
  items,
  startIndex,
  loopDefault,
}: {
  items: ScreenshotItem[];
  startIndex: number;
  loopDefault: boolean;
}) {
  const router = useRouter();
  const [list, setList] = useState(items);
  const [index, setIndex] = useState(startIndex);
  const [isPlaying, setIsPlaying] = useState(false);
  const [loop, setLoop] = useState(loopDefault);
  const [runKey, setRunKey] = useState(0);

  const current = list[index] as ScreenshotItem | undefined;

  const goTo = useCallback(
    (nextIndex: number) => {
      if (list.length === 0) return;
      let target = nextIndex;
      if (target < 0) {
        target = loop ? list.length - 1 : 0;
      } else if (target >= list.length) {
        if (loop) {
          target = 0;
        } else {
          setIsPlaying(false);
          return;
        }
      }
      setIndex(target);
      setRunKey((k) => k + 1);
      const id = list[target]?.id;
      if (id) window.history.replaceState(null, "", `/carousel/${id}`);
    },
    [list, loop]
  );

  const next = useCallback(() => goTo(index + 1), [goTo, index]);
  const prev = useCallback(() => goTo(index - 1), [goTo, index]);

  useEffect(() => {
    if (!isPlaying || !current) return;
    const ms = Math.max(1, current.timerSeconds) * 1000;
    const t = setTimeout(next, ms);
    return () => clearTimeout(t);
  }, [isPlaying, current, runKey, next]);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.target instanceof HTMLInputElement) return;
      if (e.key === "ArrowRight") next();
      else if (e.key === "ArrowLeft") prev();
      else if (e.key === " ") {
        e.preventDefault();
        setIsPlaying((p) => !p);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [next, prev]);

  function handleTimerInput(seconds: number) {
    if (!current) return;
    const clamped = Math.max(1, Math.round(seconds || 1));
    setList((prev) =>
      prev.map((item) => (item.id === current.id ? { ...item, timerSeconds: clamped } : item))
    );
  }

  function commitTimer() {
    if (!current) return;
    updateItemTimerAction(current.id, current.timerSeconds);
  }

  async function handleDelete() {
    if (!current) return;
    if (!confirm("Remove this screenshot?")) return;
    const id = current.id;
    await deleteItemAction(id);
    const remaining = list.filter((item) => item.id !== id);
    setList(remaining);
    if (remaining.length === 0) {
      router.push("/");
      return;
    }
    const newIndex = Math.min(index, remaining.length - 1);
    setIndex(newIndex);
    window.history.replaceState(null, "", `/carousel/${remaining[newIndex].id}`);
  }

  if (!current) {
    return (
      <div className="flex-1 flex items-center justify-center text-sm text-black/50 dark:text-white/50">
        No screenshots to show.
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col min-h-0">
      <div className="flex-1 flex items-center justify-center relative bg-black/[0.03] dark:bg-white/[0.03] min-h-0 p-4">
        <button
          type="button"
          onClick={prev}
          aria-label="Previous"
          className="absolute left-2 md:left-6 z-10 w-10 h-10 rounded-full bg-black/50 text-white flex items-center justify-center hover:bg-black/70 cursor-pointer"
        >
          ‹
        </button>

        {current.missing ? (
          <div className="text-sm text-red-500">File missing on disk: {current.filePath}</div>
        ) : (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            key={current.id}
            src={`/api/image/${current.id}`}
            alt={current.fileName}
            className="max-h-full max-w-full object-contain rounded"
          />
        )}

        <button
          type="button"
          onClick={next}
          aria-label="Next"
          className="absolute right-2 md:right-6 z-10 w-10 h-10 rounded-full bg-black/50 text-white flex items-center justify-center hover:bg-black/70 cursor-pointer"
        >
          ›
        </button>
      </div>

      <div className="border-t border-black/10 dark:border-white/10 px-4 py-3 flex flex-col gap-3">
        <div className="h-1 w-full rounded bg-black/10 dark:bg-white/10 overflow-hidden">
          <div
            key={`${runKey}-${isPlaying}`}
            className="h-full bg-blue-500"
            style={
              isPlaying
                ? { animation: `screennotes-progress ${current.timerSeconds}s linear forwards` }
                : { width: 0 }
            }
          />
        </div>

        <div className="flex flex-wrap items-center gap-3 justify-between">
          <div className="text-sm text-black/60 dark:text-white/60 truncate max-w-[40%]">
            {index + 1} / {list.length} — {current.fileName}
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => setIsPlaying((p) => !p)}
              className="px-3 py-1.5 rounded-md bg-blue-600 text-white text-sm hover:bg-blue-700 cursor-pointer"
            >
              {isPlaying ? "Pause" : "Play"}
            </button>

            <label className="flex items-center gap-1.5 text-sm">
              Timer
              <input
                type="number"
                min={1}
                value={current.timerSeconds}
                onChange={(e) => handleTimerInput(Number(e.target.value))}
                onBlur={commitTimer}
                className="w-16 rounded border border-black/15 dark:border-white/15 bg-transparent px-2 py-1"
              />
              s
            </label>

            <label className="flex items-center gap-1.5 text-sm">
              <input
                type="checkbox"
                checked={loop}
                onChange={(e) => setLoop(e.target.checked)}
              />
              Loop
            </label>

            <Link
              href="/"
              className="px-3 py-1.5 rounded-md border border-black/15 dark:border-white/15 text-sm hover:bg-black/5 dark:hover:bg-white/5"
            >
              Gallery
            </Link>

            <button
              type="button"
              onClick={handleDelete}
              className="px-3 py-1.5 rounded-md border border-red-500/40 text-red-500 text-sm hover:bg-red-500/10 cursor-pointer"
            >
              Delete
            </button>
          </div>
        </div>

        <div className="flex gap-2 overflow-x-auto pb-1">
          {list.map((item, i) => (
            <button
              key={item.id}
              type="button"
              onClick={() => goTo(i)}
              className={`shrink-0 w-14 h-14 rounded overflow-hidden border-2 cursor-pointer ${
                i === index ? "border-blue-500" : "border-transparent opacity-70"
              }`}
            >
              {item.missing ? (
                <div className="w-full h-full flex items-center justify-center bg-red-500/10 text-red-500 text-[9px] text-center leading-tight px-0.5">
                  missing
                </div>
              ) : (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={`/api/image/${item.id}`} alt="" className="w-full h-full object-cover" />
              )}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
