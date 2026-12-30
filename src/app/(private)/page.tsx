import { PageTransition } from "@/components/page-transition";
import Link from "next/link";
import { BookshelfSticker, FridgeSticker, WardrobeSticker } from "@/components/stickers";

export default function Home() {
  return (
    <PageTransition>
      <main className="gingham gingham-green flex flex-1 flex-col items-center px-4 py-8">
        <div className="paper flex w-full max-w-md items-center justify-between px-5 py-3">
          <h1 className="title-script text-4xl text-cherry">Inventory</h1>
          <Link href="/settings" transitionTypes={["nav-forward"]} className="btn btn-outline min-h-0 px-3 py-1 text-sm">
            Settings
          </Link>
        </div>

        <nav className="mt-10 grid w-full max-w-md grid-cols-2 gap-x-6 gap-y-10" aria-label="Sections">
          <Link href="/fridge" transitionTypes={["nav-forward"]} className="sticker flex flex-col items-center" style={{ "--tilt": "-4deg" } as React.CSSProperties}>
            <span className="h-40 w-32"><FridgeSticker /></span>
            <span className="paper mt-2 px-3 py-1 font-semibold">Fridge</span>
          </Link>
          <Link href="/wardrobe" transitionTypes={["nav-forward"]} className="sticker flex flex-col items-center" style={{ "--tilt": "3deg" } as React.CSSProperties}>
            <span className="h-40 w-32"><WardrobeSticker /></span>
            <span className="paper mt-2 px-3 py-1 font-semibold">Wardrobe</span>
          </Link>
          <Link href="/bookshelf" transitionTypes={["nav-forward"]} className="sticker col-span-2 flex flex-col items-center" style={{ "--tilt": "-2deg" } as React.CSSProperties}>
            <span className="h-32 w-32"><BookshelfSticker /></span>
            <span className="paper mt-2 px-3 py-1 font-semibold">Bookshelf · Coming soon</span>
          </Link>
        </nav>
      </main>
    </PageTransition>
  );
}
