import Image from "next/image";
import { RecipeArt } from "./recipe-art";

// A dish's photo, or its drawing when there's no photo yet.
export function DishImage({ name, url, credit, className = "" }: { name: string; url?: string | null; credit?: string | null; className?: string }) {
  if (!url) return <RecipeArt name={name} className={className} />;
  return (
    <div className={`relative overflow-hidden ${className}`}>
      <Image src={url} alt={name} fill unoptimized sizes="(max-width: 640px) 100vw, 640px" className="pointer-events-none select-none object-cover" />
      {credit && <span className="absolute bottom-1 right-2 rounded bg-cream/85 px-1.5 text-[0.65rem] leading-tight">{credit}</span>}
    </div>
  );
}
