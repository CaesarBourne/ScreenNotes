export type ScreenshotItem = {
  id: string;
  filePath: string;
  fileName: string;
  source: "upload" | "folder";
  folderId?: string;
  addedAt: string;
  mtimeMs: number;
  timerSeconds: number;
  missing?: boolean;
};

export type WatchedFolder = {
  id: string;
  path: string;
  addedAt: string;
  recursive: boolean;
};

export type Settings = {
  defaultTimerSeconds: number;
  loopCarousel: boolean;
};

export type Db = {
  items: ScreenshotItem[];
  folders: WatchedFolder[];
  settings: Settings;
};
