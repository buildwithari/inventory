"use client";

import { useRef, type ReactNode } from "react";
import type { Measure } from "@/lib/food/types";
import { QuickActions } from "./quick-actions";

type Props = { itemId: string; name: string; measure: Measure; unit: string; total: number; children: ReactNode };

// The amount on a list row. Tapping it opens a sheet to fix the amount, use some or throw some out.
export function QuickSheet({ children, ...item }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button
        type="button"
        onClick={() => ref.current?.showModal()}
        className="flex shrink-0 flex-col items-end gap-1 rounded-lg px-2 py-1 hover:bg-blush/40"
        aria-label={`Change amount of ${item.name}`}
      >
        {children}
      </button>
      <dialog
        ref={ref}
        className="sheet m-auto mb-0 w-full max-w-lg rounded-t-2xl bg-cream p-0 text-olive backdrop:bg-olive/40 sm:mb-auto sm:rounded-2xl"
        onClick={(e) => e.target === ref.current && ref.current?.close()}
      >
        <div className="gingham gingham-green h-3" />
        <div className="space-y-4 p-5">
          <div className="flex items-center justify-between">
            <h2 className="title-script pr-2 text-2xl text-cherry">{item.name}</h2>
            <button type="button" className="btn btn-outline min-h-0 px-3 py-1 text-sm" onClick={() => ref.current?.close()}>
              Close
            </button>
          </div>
          <QuickActions {...item} onDone={() => ref.current?.close()} />
        </div>
      </dialog>
    </>
  );
}
