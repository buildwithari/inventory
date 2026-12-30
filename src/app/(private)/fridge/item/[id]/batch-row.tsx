"use client";

import { useState, useTransition } from "react";
import { describeUseBy, shortDate } from "@/lib/food/dates";
import { formatQty } from "@/lib/food/quantity";
import type { Batch, Measure } from "@/lib/food/types";
import { markOpened, setUseBy } from "../../actions";

export function BatchRow({ batch, measure, unit, today }: { batch: Batch; measure: Measure; unit: string; today: string }) {
  const [pending, start] = useTransition();
  const [message, setMessage] = useState<string | null>(null);

  return (
    <li className="space-y-2 py-3">
      <div className="flex items-baseline justify-between gap-3">
        <span className="font-semibold">{formatQty(batch.qty, measure, unit)}</span>
        <span className="text-sm">
          Bought {shortDate(batch.bought_on)}
          {batch.opened_on && ` · Opened ${shortDate(batch.opened_on)}`}
        </span>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <label className="flex items-center gap-2">
          <span className="text-sm">Use by</span>
          <input
            type="date"
            defaultValue={batch.use_by ?? ""}
            disabled={pending}
            onChange={(e) => {
              const v = e.target.value;
              if (v) start(async () => setMessage((await setUseBy(batch.id, v))?.message ?? null));
            }}
            className="rounded-lg border-2 border-sage bg-white px-2 py-1"
          />
        </label>
        {!batch.opened_on && (
          <button
            type="button"
            className="btn btn-outline min-h-0 px-3 py-1 text-sm"
            disabled={pending}
            onClick={() => start(async () => setMessage((await markOpened(batch.id))?.message ?? null))}
          >
            Opened
          </button>
        )}
      </div>
      <p className="text-sm" role="status">
        {message ?? (batch.use_by ? describeUseBy(batch.use_by, today) : "")}
      </p>
    </li>
  );
}
