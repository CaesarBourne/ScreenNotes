import { readDb, listItems } from "@/lib/db";
import FolderManager from "@/components/FolderManager";
import { updateSettingsAction, rescanAction } from "@/app/actions";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const [db, items] = await Promise.all([readDb(), listItems()]);
  const missingCount = items.filter((i) => i.missing).length;

  return (
    <div className="mx-auto max-w-2xl w-full px-4 py-6 flex flex-col gap-8">
      <section>
        <h1 className="text-lg font-semibold mb-1">Watched folders</h1>
        <p className="text-sm text-black/60 dark:text-white/60 mb-3">
          Point ScreenNotes at a folder on your Mac (e.g. your Desktop screenshots folder) and it
          will pick up the images from there — no need to upload them.
        </p>
        <FolderManager folders={db.folders} missingCount={missingCount} />
      </section>

      <section>
        <h2 className="text-lg font-semibold mb-3">Defaults</h2>
        <form action={updateSettingsAction} className="flex flex-col gap-3">
          <label className="flex items-center gap-2 text-sm">
            Default timer per screenshot
            <input
              type="number"
              name="defaultTimerSeconds"
              min={1}
              defaultValue={db.settings.defaultTimerSeconds}
              className="w-20 rounded border border-black/15 dark:border-white/15 bg-transparent px-2 py-1"
            />
            seconds
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              name="loopCarousel"
              defaultChecked={db.settings.loopCarousel}
            />
            Loop the carousel by default
          </label>
          <button
            type="submit"
            className="self-start px-3 py-1.5 rounded-md bg-blue-600 text-white text-sm hover:bg-blue-700 cursor-pointer"
          >
            Save defaults
          </button>
        </form>
      </section>

      <section>
        <h2 className="text-lg font-semibold mb-2">Library</h2>
        <p className="text-sm text-black/60 dark:text-white/60 mb-3">
          {items.length} screenshot{items.length === 1 ? "" : "s"} total
          {missingCount > 0 ? ` — ${missingCount} missing from disk` : ""}.
        </p>
        <form action={rescanAction}>
          <button
            type="submit"
            className="px-3 py-1.5 rounded-md border border-black/15 dark:border-white/15 text-sm hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer"
          >
            Rescan folders now
          </button>
        </form>
      </section>
    </div>
  );
}
