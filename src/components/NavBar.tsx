import Link from "next/link";

export default function NavBar() {
  return (
    <header className="border-b border-black/10 dark:border-white/10 sticky top-0 z-10 bg-[var(--background)]/90 backdrop-blur">
      <nav className="mx-auto max-w-6xl px-4 h-14 flex items-center justify-between">
        <Link href="/" className="font-semibold tracking-tight">
          ScreenNotes
        </Link>
        <div className="flex items-center gap-4 text-sm">
          <Link href="/" className="hover:underline underline-offset-4">
            Gallery
          </Link>
          <Link href="/carousel" className="hover:underline underline-offset-4">
            Carousel
          </Link>
          <Link href="/settings" className="hover:underline underline-offset-4">
            Settings
          </Link>
        </div>
      </nav>
    </header>
  );
}
