"use client";

import { createContext, use, useCallback, useRef, useState, type CSSProperties, type ReactNode } from "react";

// Confirmations pop up like a little recipe card with a stamp, and can carry an Undo.
type Toast = { id: number; message: string; stamp: string; undo?: () => Promise<void> };
type Show = (message: string, opts?: { stamp?: string; undo?: () => Promise<void> }) => void;

const ToastContext = createContext<Show>(() => {});
export const useToast = () => use(ToastContext);

const STAMPS = ["Saved!", "Done!", "Lovely!", "Noted!"];
const SHOW_MS = 6000;

export function Toaster({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const nextId = useRef(1);

  const dismiss = useCallback((id: number) => setToasts((ts) => ts.filter((t) => t.id !== id)), []);

  const show = useCallback<Show>(
    (message, opts) => {
      const id = nextId.current++;
      const stamp = opts?.stamp ?? STAMPS[id % STAMPS.length];
      setToasts((ts) => [...ts.slice(-2), { id, message, stamp, undo: opts?.undo }]);
      setTimeout(() => dismiss(id), SHOW_MS);
    },
    [dismiss],
  );

  return (
    <ToastContext value={show}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 bottom-4 z-50 flex flex-col items-center gap-2 px-4" aria-live="polite">
        {toasts.map((t, i) => (
          <div
            key={t.id}
            className="toast pointer-events-auto relative w-full max-w-sm overflow-hidden rounded-xl bg-cream shadow-lg ring-1 ring-olive/20"
            style={{ "--tilt": i % 2 ? "1.2deg" : "-1.2deg" } as CSSProperties}
          >
            <div className="gingham gingham-pink h-2.5" />
            <div className="flex items-center gap-3 px-4 py-3 pr-20">
              <p className="font-semibold">{t.message}</p>
              {t.undo && (
                <button
                  type="button"
                  className="btn btn-outline min-h-0 shrink-0 px-3 py-1 text-sm"
                  onClick={async () => {
                    dismiss(t.id);
                    await t.undo?.();
                    show("Put back as it was.", { stamp: "Undone" });
                  }}
                >
                  Undo
                </button>
              )}
            </div>
            <span className="stamp" aria-hidden>{t.stamp}</span>
          </div>
        ))}
      </div>
    </ToastContext>
  );
}
