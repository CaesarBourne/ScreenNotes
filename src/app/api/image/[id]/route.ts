import fs from "node:fs/promises";
import { getItem } from "@/lib/db";
import { mimeTypeFor } from "@/lib/paths";

export async function GET(
  _req: Request,
  ctx: RouteContext<"/api/image/[id]">
) {
  const { id } = await ctx.params;
  const item = await getItem(id);
  if (!item) {
    return new Response("Not found", { status: 404 });
  }

  try {
    const data = await fs.readFile(item.filePath);
    return new Response(new Uint8Array(data), {
      headers: {
        "Content-Type": mimeTypeFor(item.filePath),
        "Cache-Control": "private, max-age=300",
      },
    });
  } catch {
    return new Response("File unavailable", { status: 404 });
  }
}
