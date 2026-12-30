import Link from "next/link";
import type { CSSProperties } from "react";
import { Doodles } from "@/components/doodles";
import { PageTransition } from "@/components/page-transition";
import { StickerLink } from "@/components/sticker-link";
import { BookshelfSticker, FridgeSticker, WardrobeSticker } from "@/components/stickers";
import { greetingFor } from "@/lib/greeting";
import { getLocalTime } from "@/lib/today";

export default async function Home() {
  const { hour, dateLabel } = await getLocalTime();
  const greeting = greetingFor(hour);

  return (
    <PageTransition>
      <main className="gingham gingham-green relative flex flex-1 flex-col items-center px-4 py-8">
        <Doodles />

        <div className="paper relative w-full max-w-md px-5 py-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h1 className="title-script wave-in pr-2 text-3xl leading-snug text-cherry" aria-label={greeting}>
                {[...greeting].map((ch, i) => (
                  <span key={i} aria-hidden style={{ "--i": i } as CSSProperties}>
                    {ch === " " ? "\u00a0" : ch}
                  </span>
                ))}
              </h1>
              {dateLabel && <p className="text-sm">{dateLabel}</p>}
            </div>
            <Link href="/settings" transitionTypes={["nav-forward"]} className="btn btn-outline min-h-0 shrink-0 px-3 py-1 text-sm">
              Settings
            </Link>
          </div>
        </div>

        <nav className="relative mt-10 grid w-full max-w-md grid-cols-2 gap-x-6 gap-y-10" aria-label="Sections">
          <StickerLink href="/fridge" label="Fridge" tilt="-4deg" bobDelay="0s">
            <span className="block h-40 w-32"><FridgeSticker /></span>
          </StickerLink>
          <StickerLink href="/wardrobe" label="Wardrobe" tilt="3deg" bobDelay="-1.2s">
            <span className="block h-40 w-32"><WardrobeSticker /></span>
          </StickerLink>
          <div className="col-span-2 flex justify-center">
            <StickerLink href="/bookshelf" label="Bookshelf · Coming soon" tilt="-2deg" bobDelay="-2.4s">
              <span className="block h-32 w-32"><BookshelfSticker /></span>
            </StickerLink>
          </div>
        </nav>
      </main>
    </PageTransition>
  );
}
