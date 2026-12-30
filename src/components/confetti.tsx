import type { CSSProperties } from "react";

// A shower of hearts, cherries and flowers. Render it with a new `key` to replay.
const PIECES = ["♥", "✿", "●", "★", "♥", "❀"];
const COLORS = ["#a93f45", "#d98c9a", "#8fa98a", "#e6c65c", "#f4c9ce"];
const COUNT = 28;

export function Confetti() {
  return (
    <div className="pointer-events-none fixed inset-0 z-40 overflow-hidden" aria-hidden>
      {Array.from({ length: COUNT }, (_, i) => {
        // Spread pieces evenly with a little jitter, without Math.random, so renders stay pure.
        const x = ((i * 37) % 100) + ((i * 13) % 7) - 3;
        const style = {
          left: `${x}%`,
          color: COLORS[i % COLORS.length],
          "--fall-delay": `${(i % 7) * 70}ms`,
          "--fall-time": `${1400 + ((i * 53) % 700)}ms`,
          "--sway": `${((i * 29) % 60) - 30}px`,
          "--spin": `${((i * 71) % 540) - 270}deg`,
          fontSize: `${0.9 + ((i * 17) % 10) / 10}rem`,
        } as CSSProperties;
        return (
          <span key={i} className="confetti" style={style}>
            {PIECES[i % PIECES.length]}
          </span>
        );
      })}
    </div>
  );
}
