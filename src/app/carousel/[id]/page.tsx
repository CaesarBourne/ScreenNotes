import { notFound } from "next/navigation";
import { listItems, readDb } from "@/lib/db";
import Carousel from "@/components/Carousel";

export const dynamic = "force-dynamic";

export default async function CarouselPage(props: PageProps<"/carousel/[id]">) {
  const { id } = await props.params;
  const [items, db] = await Promise.all([listItems(), readDb()]);

  const startIndex = items.findIndex((item) => item.id === id);
  if (startIndex === -1) {
    notFound();
  }

  return (
    <Carousel items={items} startIndex={startIndex} loopDefault={db.settings.loopCarousel} />
  );
}
