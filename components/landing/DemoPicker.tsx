"use client";

import { useState } from "react";
import { KcalBar } from "@/components/KcalBar";
import { savedPercent } from "@/lib/impact";

export type DemoDish = {
  short: string;
  from: string;
  title: string;
  original: number;
  lightened: number;
  swaps: { from: string; to: string; kcal: number }[];
};

/** Ukázka na úvodní stránce: čtyři jídla s pevnými daty, bez volání AI. */
export function DemoPicker({ dishes }: { dishes: DemoDish[] }) {
  const [picked, setPicked] = useState(0);
  const d = dishes[picked];
  const saved = d.original - d.lightened;
  return (
    <div className="flex min-w-0 flex-col gap-3.5" data-testid="landing-demo">
      <div role="group" aria-label="Vyberte ukázkové jídlo" className="flex flex-wrap gap-2">
        {dishes.map((dish, i) => (
          <button
            key={dish.short}
            type="button"
            aria-pressed={i === picked}
            onClick={() => setPicked(i)}
            className={`chip px-4 text-[15px] font-bold ${i === picked ? "bg-ink border-ink text-white" : "hover:border-primary"}`}
          >
            {dish.short}
          </button>
        ))}
      </div>
      <div className="bg-ink flex flex-col gap-5 rounded-[28px] p-7 text-white shadow-[0_30px_60px_-30px_rgba(20,36,61,0.55)]" aria-live="polite">
        <p>
          <span className="text-on-ink-muted block text-sm font-semibold">{d.from}</span>
          <span className="display mt-1 block text-2xl leading-tight font-bold">{d.title}</span>
        </p>
        <p className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <span className="display text-peach-light text-[72px] leading-[0.95] font-extrabold">−{saved}</span>
          <span className="text-on-ink-muted font-semibold">
            kcal na porci · o {savedPercent(d.original, saved)} % méně
          </span>
        </p>
        <div className="flex flex-col gap-2">
          <KcalBar original={d.original} lightened={d.lightened} />
          <p className="flex justify-between text-sm font-semibold">
            <span className="text-mint-text">Nově {d.lightened} kcal</span>
            <span className="text-on-ink-muted">Původně {d.original} kcal</span>
          </p>
        </div>
        <ul>
          {d.swaps.map((s) => (
            <li key={s.from} className="flex items-baseline gap-3 border-t border-[#2c4366] py-3">
              <span className="min-w-0 flex-1">
                <s className="text-on-ink-muted block text-sm">{s.from}</s>
                <b className="mt-0.5 block text-[17px] leading-snug">{s.to}</b>
              </span>
              <span className="text-mint-text text-[15px] font-bold whitespace-nowrap">−{s.kcal} kcal</span>
            </li>
          ))}
        </ul>
        <p className="text-on-ink-muted text-[13px]">Ukázka. Čísla jsou orientační odhady AI.</p>
      </div>
    </div>
  );
}
