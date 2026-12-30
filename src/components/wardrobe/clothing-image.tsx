import Image from "next/image";

// An item's picture on a soft card, or a little hanger while it has none.
export function ClothingImage({ url, alt, sizes = "50vw" }: { url?: string; alt: string; sizes?: string }) {
  return (
    <div className="relative aspect-square overflow-hidden rounded-lg bg-[#fbf6ee]">
      {url ? (
        <Image src={url} alt={alt} fill unoptimized sizes={sizes} className="object-contain" />
      ) : (
        <Hanger className="absolute inset-0 m-auto h-1/2 w-1/2 text-olive/40" />
      )}
    </div>
  );
}

export function Hanger({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 40" className={className} fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M32 12a5 5 0 1 1 5-5" />
      <path d="M32 12v4L5 33a3 3 0 0 0 2 5h50a3 3 0 0 0 2-5L32 16" />
    </svg>
  );
}
