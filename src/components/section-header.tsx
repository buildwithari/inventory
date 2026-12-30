import Link from "next/link";
import { Bunting } from "./bunting";

type Props = {
  title: string;
  pattern: "green" | "pink" | "butter";
  back?: { href: string; label: string };
};

export function SectionHeader({
  title,
  pattern,
  back = { href: "/", label: "Home" },
}: Props) {
  return (
    <>
      <header className={`gingham gingham-${pattern} px-4 py-3`}>
        <div className="paper mx-auto flex max-w-3xl items-center gap-3 px-3 py-2">
          <Link
            href={back.href}
            transitionTypes={["nav-back"]}
            className="btn btn-outline min-h-0 shrink-0 px-3 py-1 text-sm"
            aria-label={`Back to ${back.label}`}
          >
            ← {back.label}
          </Link>
          <h1 className="title-script truncate pr-2 text-3xl leading-normal text-cherry">
            {title}
          </h1>
        </div>
      </header>
      <div className="px-3">
        <Bunting pattern={pattern} />
      </div>
    </>
  );
}
