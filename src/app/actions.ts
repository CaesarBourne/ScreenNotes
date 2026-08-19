"use server";

import { revalidatePath } from "next/cache";
import * as db from "@/lib/db";

export async function addFolderAction(formData: FormData) {
  const folderPath = String(formData.get("path") ?? "");
  const recursive = formData.get("recursive") === "on";
  if (!folderPath.trim()) {
    return { ok: false, error: "Enter a folder path." };
  }
  const result = await db.addFolder(folderPath, recursive);
  revalidatePath("/", "layout");
  return result;
}

export async function removeFolderAction(folderId: string, deleteItems: boolean) {
  await db.removeFolder(folderId, deleteItems);
  revalidatePath("/", "layout");
}

export async function rescanAction() {
  await db.listItems();
  revalidatePath("/", "layout");
}

export async function updateItemTimerAction(id: string, timerSeconds: number) {
  await db.updateItemTimer(id, timerSeconds);
  revalidatePath("/", "layout");
}

export async function deleteItemAction(id: string) {
  await db.deleteItem(id);
  revalidatePath("/", "layout");
}

export async function updateSettingsAction(formData: FormData) {
  const defaultTimerSeconds = Number(formData.get("defaultTimerSeconds"));
  const loopCarousel = formData.get("loopCarousel") === "on";
  await db.updateSettings({
    ...(Number.isFinite(defaultTimerSeconds)
      ? { defaultTimerSeconds: Math.max(1, Math.round(defaultTimerSeconds)) }
      : {}),
    loopCarousel,
  });
  revalidatePath("/", "layout");
}
