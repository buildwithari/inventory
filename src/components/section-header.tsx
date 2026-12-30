import Link from "next/link";

type Props = { title: string; pattern: "green" | "pink" | "butter" };

export function SectionHeader({ title, pattern }: Props) {
  return (
    <header className={`gingham gingham-${pattern} px-4 py-3`}>
      <div className="paper mx-auto flex max-w-3xl items-center gap-3 px-3 py-2">
        <Link href="/" className="btn btn-outline min-h-0 px-3 py-1 text-sm" aria-label="Back to home">
          ← Home
        </Link>
        <h1 className="title-script text-3xl text-cherry">{title}</h1>
      </div>
    </header>
  );
}
