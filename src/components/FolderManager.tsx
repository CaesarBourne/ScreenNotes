"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import type { WatchedFolder } from "@/lib/types";
import { addFolderAction, removeFolderAction } from "@/app/actions";

export default function FolderManager({
  folders,
  missingCount,
}: {
  folders: WatchedFolder[];
  missingCount: number;
}) {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  async function handleAdd(formData: FormData) {
    setError(null);
    const result = await addFolderAction(formData);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    formRef.current?.reset();
    router.refresh();
  }

  function handleRemove(folderId: string) {
    const deleteItems = confirm(
      "Also remove screenshots already indexed from this folder? Cancel to just stop watching it (existing entries stay)."
    );
    startTransition(async () => {
      await removeFolderAction(folderId, deleteItems);
      router.refresh();
    });
  }

  return (
    <div className="flex flex-col gap-3">
      <form
        ref={formRef}
        action={handleAdd}
        className="flex flex-col sm:flex-row gap-2 sm:items-center"
      >
        <input
          type="text"
          name="path"
          placeholder="/Users/you/Desktop/Duolingo Screenshots"
          className="flex-1 rounded border border-black/15 dark:border-white/15 bg-transparent px-3 py-1.5 text-sm"
          required
        />
        <label className="flex items-center gap-1.5 text-sm whitespace-nowrap">
          <input type="checkbox" name="recursive" defaultChecked />
          Include subfolders
        </label>
        <button
          type="submit"
          className="px-3 py-1.5 rounded-md bg-blue-600 text-white text-sm hover:bg-blue-700 cursor-pointer whitespace-nowrap"
        >
          Add folder
        </button>
      </form>
      {error && <p className="text-sm text-red-500">{error}</p>}

      {folders.length === 0 ? (
        <p className="text-sm text-black/50 dark:text-white/50">No folders added yet.</p>
      ) : (
        <ul className="flex flex-col divide-y divide-black/10 dark:divide-white/10 border border-black/10 dark:border-white/10 rounded-lg overflow-hidden">
          {folders.map((folder) => (
            <li key={folder.id} className="flex items-center justify-between gap-3 px-3 py-2">
              <div className="min-w-0">
                <p className="text-sm truncate">{folder.path}</p>
                <p className="text-xs text-black/40 dark:text-white/40">
                  {folder.recursive ? "Includes subfolders" : "Top-level only"}
                </p>
              </div>
              <button
                type="button"
                disabled={isPending}
                onClick={() => handleRemove(folder.id)}
                className="text-xs text-red-500 hover:underline shrink-0 cursor-pointer"
              >
                Remove
              </button>
            </li>
          ))}
        </ul>
      )}

      {missingCount > 0 && (
        <p className="text-xs text-amber-600 dark:text-amber-400">
          {missingCount} screenshot{missingCount === 1 ? " is" : "s are"} missing from disk
          (moved or deleted outside ScreenNotes).
        </p>
      )}
    </div>
  );
}
