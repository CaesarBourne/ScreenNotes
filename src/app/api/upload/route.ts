import fs from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { addUploadItems } from "@/lib/db";
import { UPLOADS_DIR, isImageFile } from "@/lib/paths";

export async function POST(req: Request) {
  const formData = await req.formData();
  const files = formData.getAll("files").filter((f): f is File => f instanceof File);

  if (files.length === 0) {
    return NextResponse.json({ ok: false, error: "No files received." }, { status: 400 });
  }

  await fs.mkdir(UPLOADS_DIR, { recursive: true });

  const saved: { filePath: string; fileName: string; mtimeMs: number }[] = [];
  for (const file of files) {
    if (!isImageFile(file.name)) continue;
    const ext = path.extname(file.name).toLowerCase();
    const diskName = `${randomUUID()}${ext}`;
    const filePath = path.join(UPLOADS_DIR, diskName);
    const buffer = Buffer.from(await file.arrayBuffer());
    await fs.writeFile(filePath, buffer);
    saved.push({ filePath, fileName: file.name, mtimeMs: Date.now() });
  }

  if (saved.length === 0) {
    return NextResponse.json(
      { ok: false, error: "No valid image files in upload." },
      { status: 400 }
    );
  }

  const items = await addUploadItems(saved);
  return NextResponse.json({ ok: true, items });
}
