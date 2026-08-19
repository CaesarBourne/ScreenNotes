import { listItems } from "@/lib/db";
import Gallery from "@/components/Gallery";
import UploadDropzone from "@/components/UploadDropzone";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const items = await listItems();

  return (
    <div className="mx-auto max-w-6xl w-full px-4 py-6 flex flex-col gap-6">
      <UploadDropzone />
      <Gallery items={items} />
    </div>
  );
}
