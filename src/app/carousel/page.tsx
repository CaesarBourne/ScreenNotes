import { redirect } from "next/navigation";
import { listItems } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function CarouselIndexPage() {
  const items = await listItems();
  if (items.length === 0) {
    redirect("/");
  }
  redirect(`/carousel/${items[0].id}`);
}
