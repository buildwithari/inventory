import { ViewTransition, type ReactNode } from "react";

// Pages slide like turning a recipe book: deeper pages come in from the right,
// going back slides them away to the right. Links choose the direction with
// transitionTypes={["nav-forward"]} or ["nav-back"].
export function PageTransition({ children }: { children: ReactNode }) {
  const types = { "nav-forward": "nav-forward", "nav-back": "nav-back", default: "none" };
  return (
    <ViewTransition enter={types} exit={types} default="none">
      <div className="flex flex-1 flex-col">{children}</div>
    </ViewTransition>
  );
}
