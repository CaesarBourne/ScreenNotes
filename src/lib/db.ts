import fs from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { DATA_DIR, DB_PATH, UPLOADS_DIR, isImageFile } from "./paths";
import type { Db, ScreenshotItem, WatchedFolder } from "./types";

const DEFAULT_DB: Db = {
  items: [],
  folders: [],
  settings: {
    defaultTimerSeconds: 5,
    loopCarousel: true,
  },
};

// Serializes reads-then-writes so concurrent requests don't clobber each
// other (the JSON file has no row-level locking of its own).
let queue: Promise<unknown> = Promise.resolve();

function enqueue<T>(fn: () => Promise<T>): Promise<T> {
  const run = queue.then(fn, fn);
  queue = run.catch(() => undefined);
  return run;
}

async function ensureDirs() {
  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.mkdir(UPLOADS_DIR, { recursive: true });
}

async function readDbRaw(): Promise<Db> {
  await ensureDirs();
  try {
    const raw = await fs.readFile(DB_PATH, "utf-8");
    const parsed = JSON.parse(raw) as Partial<Db>;
    return {
      items: parsed.items ?? [],
      folders: parsed.folders ?? [],
      settings: { ...DEFAULT_DB.settings, ...parsed.settings },
    };
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === "ENOENT") {
      await writeDbRaw(DEFAULT_DB);
      return DEFAULT_DB;
    }
    throw err;
  }
}

async function writeDbRaw(db: Db): Promise<void> {
  await ensureDirs();
  const tmpPath = `${DB_PATH}.tmp`;
  await fs.writeFile(tmpPath, JSON.stringify(db, null, 2), "utf-8");
  await fs.rename(tmpPath, DB_PATH);
}

export function readDb(): Promise<Db> {
  return enqueue(readDbRaw);
}

async function withDb<T>(mutator: (db: Db) => T | Promise<T>): Promise<T> {
  return enqueue(async () => {
    const db = await readDbRaw();
    const result = await mutator(db);
    await writeDbRaw(db);
    return result;
  });
}

const MAX_SCAN_DEPTH = 6;

async function walkDir(
  dir: string,
  recursive: boolean,
  depth = 0
): Promise<{ filePath: string; mtimeMs: number }[]> {
  let entries: import("node:fs").Dirent[];
  try {
    entries = await fs.readdir(dir, { withFileTypes: true });
  } catch {
    return [];
  }

  const results: { filePath: string; mtimeMs: number }[] = [];
  for (const entry of entries) {
    if (entry.name.startsWith(".")) continue;
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (recursive && depth < MAX_SCAN_DEPTH) {
        results.push(...(await walkDir(fullPath, recursive, depth + 1)));
      }
      continue;
    }
    if (entry.isFile() && isImageFile(entry.name)) {
      try {
        const stat = await fs.stat(fullPath);
        results.push({ filePath: fullPath, mtimeMs: stat.mtimeMs });
      } catch {
        // file disappeared mid-scan; skip it
      }
    }
  }
  return results;
}

/** Scans all watched folders, adds newly-found images, flags missing ones. */
async function syncFoldersInPlace(db: Db): Promise<void> {
  const byPath = new Map(db.items.map((item) => [item.filePath, item]));

  for (const folder of db.folders) {
    const found = await walkDir(folder.path, folder.recursive);
    const foundPaths = new Set(found.map((f) => f.filePath));

    for (const { filePath, mtimeMs } of found) {
      const existing = byPath.get(filePath);
      if (existing) {
        existing.missing = false;
        existing.mtimeMs = mtimeMs;
      } else {
        const item: ScreenshotItem = {
          id: randomUUID(),
          filePath,
          fileName: path.basename(filePath),
          source: "folder",
          folderId: folder.id,
          addedAt: new Date(mtimeMs).toISOString(),
          mtimeMs,
          timerSeconds: db.settings.defaultTimerSeconds,
        };
        db.items.push(item);
        byPath.set(filePath, item);
      }
    }

    for (const item of db.items) {
      if (item.folderId === folder.id && !foundPaths.has(item.filePath)) {
        item.missing = true;
      }
    }
  }

  // Folders that were removed from db.folders leave their items alone
  // (they stay as-is; use removeFolder to clean them up explicitly).
}

export async function listItems(): Promise<ScreenshotItem[]> {
  return withDb(async (db) => {
    await syncFoldersInPlace(db);
    return [...db.items].sort((a, b) => a.mtimeMs - b.mtimeMs);
  });
}

export async function getItem(id: string): Promise<ScreenshotItem | undefined> {
  const db = await readDb();
  return db.items.find((item) => item.id === id);
}

export async function addFolder(
  folderPath: string,
  recursive: boolean
): Promise<{ ok: true; folder: WatchedFolder } | { ok: false; error: string }> {
  const resolved = path.resolve(folderPath.trim());
  try {
    const stat = await fs.stat(resolved);
    if (!stat.isDirectory()) {
      return { ok: false, error: "That path is not a folder." };
    }
  } catch {
    return { ok: false, error: "Folder not found on disk." };
  }

  return withDb((db) => {
    const existing = db.folders.find((f) => f.path === resolved);
    if (existing) {
      return { ok: true, folder: existing };
    }
    const folder: WatchedFolder = {
      id: randomUUID(),
      path: resolved,
      addedAt: new Date().toISOString(),
      recursive,
    };
    db.folders.push(folder);
    return { ok: true, folder };
  });
}

export async function removeFolder(folderId: string, deleteItems: boolean): Promise<void> {
  await withDb((db) => {
    db.folders = db.folders.filter((f) => f.id !== folderId);
    if (deleteItems) {
      db.items = db.items.filter((item) => item.folderId !== folderId);
    }
  });
}

export async function addUploadItems(
  files: { filePath: string; fileName: string; mtimeMs: number }[]
): Promise<ScreenshotItem[]> {
  return withDb((db) => {
    const added: ScreenshotItem[] = files.map((f) => ({
      id: randomUUID(),
      filePath: f.filePath,
      fileName: f.fileName,
      source: "upload",
      addedAt: new Date().toISOString(),
      mtimeMs: f.mtimeMs,
      timerSeconds: db.settings.defaultTimerSeconds,
    }));
    db.items.push(...added);
    return added;
  });
}

export async function updateItemTimer(id: string, timerSeconds: number): Promise<void> {
  await withDb((db) => {
    const item = db.items.find((i) => i.id === id);
    if (item) item.timerSeconds = Math.max(1, Math.round(timerSeconds));
  });
}

export async function deleteItem(id: string): Promise<void> {
  await withDb(async (db) => {
    const item = db.items.find((i) => i.id === id);
    if (!item) return;
    db.items = db.items.filter((i) => i.id !== id);
    if (item.source === "upload") {
      try {
        await fs.unlink(item.filePath);
      } catch {
        // already gone
      }
    }
  });
}

export async function updateSettings(
  partial: Partial<Db["settings"]>
): Promise<void> {
  await withDb((db) => {
    db.settings = { ...db.settings, ...partial };
  });
}
