"use client";

import { useState } from "react";
import { IconChevronRight } from "@/components/Icons";
import { ServingsStepper } from "@/components/ServingsStepper";
import { formatAmount, plural, porce } from "@/lib/format";
import { scaleReplaced } from "@/lib/servings";
import type { Ingredient } from "@/lib/types";

// Společné kusy výsledku odlehčení a detailu receptu.

/** Suroviny s volbou porcí. `replaces` je původní surovina nebo množství na `base` porcí; bez něj se tečky nekreslí. */
export function IngredientsSection({
  ingredients,
  servings,
  base,
  onServings,
  estimated,
}: {
  ingredients: (Ingredient & { replaces?: string | null })[];
  servings: number;
  base: number;
  onServings: (n: number) => void;
  estimated?: boolean;
}) {
  const marked = ingredients.some((i) => i.replaces);
  return (
    <section className="flex flex-col gap-2.5">
      <div className="flex items-center justify-between gap-3">
        <h2 className="h2">Suroviny</h2>
        <ServingsStepper value={servings} onChange={onServings} />
      </div>
      {estimated && (
        <p className="text-muted text-sm" data-testid="original-estimated">
          Odhad běžné receptury, ne váš recept.
        </p>
      )}
      <div className="card py-1">
        <ul>
          {ingredients.map((i, idx) => (
            <li key={idx} className="border-line-soft flex items-baseline gap-2.5 border-b py-[11px] text-[15px] leading-snug last:border-0">
              {marked && <span className={`h-2 w-2 shrink-0 -translate-y-px rounded-full ${i.replaces ? "bg-primary" : "bg-line"}`} aria-hidden />}
              <span className={`min-w-0 flex-1 ${i.replaces ? "font-bold" : "font-medium"}`}>
                {i.name}{" "}
                {i.replaces &&
                  (i.replaces === "nově" ? (
                    <span className="text-muted text-[13px] font-medium">nově</span>
                  ) : (
                    <s className="text-muted text-[13px] font-medium">{scaleReplaced(i.replaces, base, servings)}</s>
                  ))}
              </span>
              <span className="font-semibold whitespace-nowrap">{formatAmount(i)}</span>
            </li>
          ))}
        </ul>
        {marked && (
          <p className="text-muted border-line-soft flex items-center gap-2 border-t py-3 text-[13px]">
            <span className="bg-primary h-2 w-2 rounded-full" aria-hidden /> zelená tečka = vyměněná surovina
          </p>
        )}
      </div>
      {servings !== base && (
        <p className="text-muted text-[13px]">
          Suroviny jsou přepočítané. Množství zmíněná v postupu a ve výměnách platí pro {porce(base)}.
        </p>
      )}
    </section>
  );
}

/** U výměn: jejich text od AI se nepřepočítává, platí pro porce z receptu. */
export function SwapServingsNote({ servings, base }: { servings: number; base: number }) {
  if (servings === base) return null;
  return (
    <p className="text-muted -mt-1 text-[13px]" data-testid="swaps-servings">
      Množství ve výměnách platí pro {porce(base)}.
    </p>
  );
}

/** Postup sbalený do jednoho řádku s úryvkem prvního kroku. */
export function StepsCard({ steps, open: initial = false }: { steps: { text: string }[]; open?: boolean }) {
  const [open, setOpen] = useState(initial);
  if (steps.length === 0) return null;
  return (
    <section className="card p-0" data-testid="steps-card">
      <h2>
        <button
          type="button"
          aria-expanded={open}
          className="flex min-h-11 w-full items-center gap-3 rounded-[18px] px-4 py-3.5 text-left"
          onClick={() => setOpen(!open)}
        >
          <span className="min-w-0 flex-1">
            <span className="block font-bold">
              Postup · {steps.length} {plural(steps.length, "krok", "kroky", "kroků")}
            </span>
            {!open && <span className="text-muted mt-0.5 block truncate text-sm">{steps[0].text}</span>}
          </span>
          <IconChevronRight width={20} height={20} strokeWidth={2.2} className={`shrink-0 transition-transform ${open ? "rotate-90" : ""}`} />
        </button>
      </h2>
      {open && (
        <ol className="flex flex-col gap-3 px-4 pb-4 text-[15px] leading-relaxed">
          {steps.map((s, i) => (
            <li key={i} className="flex gap-3">
              <span className="display text-primary w-5 shrink-0 font-bold">{i + 1}</span>
              <span>{s.text}</span>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
