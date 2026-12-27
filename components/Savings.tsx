"use client";

import { useState } from "react";
import { KcalBar } from "@/components/KcalBar";
import { formatKg, kgPerYear, savedPercent } from "@/lib/impact";
import type { Nutrition } from "@/lib/types";

/** Hlavní číslo výsledku: kolik kalorií odlehčení ušetří na porci. */
export function SavingsBadge({ original, lightened, saved }: { original: number; lightened: number; saved: number }) {
  const pct = savedPercent(original, saved);
  return (
    <div className="bg-ink flex flex-col gap-4 rounded-3xl p-5 text-white" data-testid="savings-badge">
      <div className="flex items-end justify-between gap-3">
        <p className="flex flex-col gap-0.5">
          <span className="text-on-ink-muted text-[13px] font-semibold">Ušetříte na porci</span>
          <span className="display text-peach-light text-[56px] leading-none font-extrabold" aria-live="polite" data-testid="kcal-saved">
            {saved > 0 ? `−${saved}` : 0}
          </span>
        </p>
        <p className="flex flex-col items-end gap-0.5 pb-1">
          <span className="display text-[22px] leading-tight font-bold">kcal</span>
          {pct > 0 && <span className="text-on-ink-muted text-[13px] font-semibold">o {pct} % méně</span>}
        </p>
      </div>
      <div className="flex flex-col gap-2">
        <KcalBar original={original} lightened={lightened} />
        <p className="flex justify-between gap-3 text-[13px] font-semibold">
          <span className="text-mint-text">Nově {lightened} kcal</span>
          <span className="text-on-ink-muted">Původně {original} kcal</span>
        </p>
      </div>
    </div>
  );
}

const FREQUENCIES = [1, 2, 3, 5];

/** „Malá změna, velká proměna“: co úspora znamená za rok, když takové jídlo jíte pravidelně. */
export function ImpactCard({ savedPerServing }: { savedPerServing: number }) {
  const [perWeek, setPerWeek] = useState(3);
  if (savedPerServing <= 0) return null;
  const kg = kgPerYear((savedPerServing * perWeek) / 7);
  return (
    <section className="bg-primary-soft flex flex-col gap-3 rounded-[20px] p-[18px] text-[15px] leading-normal" data-testid="impact-card">
      <h2 className="h2 text-primary-dark">Malá změna, velká proměna</h2>
      <p>Kolikrát týdně tohle jídlo uvaříte?</p>
      <div role="group" aria-label="Kolikrát týdně" className="grid grid-cols-4 gap-1.5">
        {FREQUENCIES.map((n) => (
          <button
            key={n}
            type="button"
            aria-pressed={perWeek === n}
            onClick={() => setPerWeek(n)}
            className={`h-11 rounded-xl border font-bold ${perWeek === n ? "bg-primary border-primary text-white" : "bg-surface border-[#c5d6cb]"}`}
          >
            {n}×
          </button>
        ))}
      </div>
      <p aria-live="polite">
        Za rok ušetříte asi <b>{Math.round(savedPerServing * perWeek * 52).toLocaleString("cs-CZ")} kcal</b>, zhruba{" "}
        <b className="display text-primary-dark text-[22px] whitespace-nowrap">−{formatKg(kg)}</b>.
      </p>
      <p className="text-muted-strong text-[13px]">Orientační odhad, ne lékařská předpověď.</p>
    </section>
  );
}

const MACROS: { key: keyof Nutrition; label: string }[] = [
  { key: "protein_g", label: "Bílkoviny" },
  { key: "fat_g", label: "Tuky" },
  { key: "carbs_g", label: "Sacharidy" },
];

/** Živiny odlehčené porce a pod nimi původní hodnota. */
export function NutritionTable({ original, lightened }: { original?: Nutrition | null; lightened?: Nutrition | null }) {
  if (!original || !lightened) return null;
  return (
    <section className="flex flex-col gap-2.5">
      <h2 className="h2">Živiny na porci</h2>
      <dl className="grid grid-cols-3 gap-2" data-testid="nutrition-table">
        {MACROS.map(({ key, label }) => (
          <div key={key} className="card flex flex-col gap-1 rounded-2xl p-3">
            <dt className="text-muted text-[13px] font-semibold">{label}</dt>
            <dd className="display text-2xl leading-none font-bold">{lightened[key]} g</dd>
            <dd className="text-muted text-[13px]">z {original[key]} g</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
