"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { ActionBar } from "@/components/ActionBar";
import { AddToShoppingButton } from "@/components/AddToShoppingButton";
import { IconCheck } from "@/components/Icons";
import { IngredientsSection, StepsCard, SwapServingsNote } from "@/components/RecipeParts";
import { ImpactCard, NutritionTable, SavingsBadge } from "@/components/Savings";
import { ShareButton } from "@/components/ShareButton";
import { SubstitutionTable } from "@/components/SubstitutionTable";
import { TopBar } from "@/components/TopBar";
import type { LightenResult } from "@/lib/llm/schemas";
import { scaleIngredients } from "@/lib/servings";
import { savedWithSwaps, swapCount } from "@/lib/swaps";

/** Výsledek odlehčení. Vypnuté výměny (`off`) mění jen úsporu, suroviny a postup až po přepočtu. */
export function LightenResultView({
  result,
  servings,
  off,
  savedId,
  saving,
  error,
  onBack,
  onServings,
  onToggle,
  onSave,
  onCook,
  onRecalculate,
}: {
  result: LightenResult;
  servings: number;
  off: number[];
  savedId: string | null;
  saving: boolean;
  error: string | null;
  onBack: () => void;
  onServings: (n: number) => void;
  onToggle: (index: number) => void;
  onSave: () => void;
  onCook: () => void;
  onRecalculate: () => void;
}) {
  const titleRef = useRef<HTMLHeadingElement>(null);
  // Čtečka i klávesnice pokračují od nadpisu výsledku, ne od zmizelého formuláře.
  useEffect(() => titleRef.current?.focus({ preventScroll: true }), []);

  const renamed = result.original_title.trim() !== "" && result.original_title.trim().toLowerCase() !== result.title.trim().toLowerCase();
  const stale = off.length > 0;
  const original = result.original.kcal_per_serving;
  const saved = savedWithSwaps(result.substitutions, result.total_kcal_saved_per_serving, off);
  const kcal = stale ? original - saved : result.lightened.kcal_per_serving;
  const ingredients = scaleIngredients(result.lightened.ingredients, result.servings, servings);

  return (
    <section className="animate-pop flex flex-col gap-6" aria-label="Výsledek" data-testid="lighten-result">
      <div>
        <TopBar label="Odlehčený recept" onBack={onBack}>
          <ShareButton
            disabled={stale}
            recipe={{
              title: result.title,
              servings,
              ingredients,
              steps: result.lightened.steps,
              time_min: result.time_min,
              kcal: result.lightened.kcal_per_serving,
              savings: { original_kcal: original, saved_kcal: result.total_kcal_saved_per_serving },
              base_servings: result.servings,
            }}
          />
        </TopBar>
        <h1 ref={titleRef} tabIndex={-1} className="h1 mt-1 outline-none">
          {result.title}
        </h1>
        {renamed && (
          <p className="text-muted mt-1.5 text-sm" data-testid="original-title">
            Původně: {result.original_title}
          </p>
        )}
        <p className="text-muted mt-1.5 text-sm">
          {result.time_min ? `${result.time_min} min · ` : ""}stejné jídlo, {swapCount(result.substitutions.length - off.length)}
        </p>
      </div>

      {error && (
        <p className="bg-danger-soft text-danger rounded-2xl p-4 text-sm font-semibold" role="alert">
          {error}
        </p>
      )}

      <SavingsBadge original={original} lightened={kcal} saved={saved} />

      <section className="flex flex-col gap-2.5">
        <div className="flex flex-wrap items-baseline justify-between gap-x-3">
          <h2 className="h2">Co měníme</h2>
          {result.substitutions.length > 0 && <p className="text-muted text-[13px]">Výměnu, kterou nechcete, vypněte</p>}
        </div>
        {result.substitutions.length > 0 && <SwapServingsNote servings={servings} base={result.servings} />}
        <SubstitutionTable rows={result.substitutions} off={off} disabled={saving} onToggle={onToggle} />
      </section>

      {stale && (
        <p className="bg-peach-soft text-peach-text -mb-3 rounded-2xl px-4 py-3 text-sm font-semibold" role="status" data-testid="swaps-pending">
          Suroviny a postup ještě počítají se všemi výměnami.
        </p>
      )}
      <IngredientsSection
        ingredients={ingredients}
        servings={servings}
        base={result.servings}
        onServings={onServings}
        estimated={result.original_estimated}
      />
      <NutritionTable original={result.original.nutrition} lightened={result.lightened.nutrition} />
      <ImpactCard savedPerServing={saved} />
      <StepsCard steps={result.lightened.steps} />
      <p className="text-muted text-center text-[13px]">Kalorie a živiny jsou odhady AI, ne přesná nutriční data.</p>

      <ActionBar>
        {savedId ? (
          <Link href={`/kucharka/${savedId}`} className="btn-secondary px-3 text-[15px]">
            <IconCheck width={18} height={18} /> Uloženo
          </Link>
        ) : (
          <button type="button" className="btn-secondary px-4 text-[15px]" disabled={stale || saving} onClick={onSave} data-testid="save-lightened">
            {saving ? "Ukládám…" : "Uložit"}
          </button>
        )}
        <AddToShoppingButton ingredients={ingredients} servings={servings} disabled={stale} className="btn-secondary px-3.5 text-[15px]" />
        {stale ? (
          <button type="button" className="btn-primary flex-1 px-2 leading-tight" onClick={onRecalculate} data-testid="recalculate">
            Přepočítat recept
          </button>
        ) : (
          <button type="button" className="btn-primary flex-1 px-2" disabled={saving} onClick={onCook} data-testid="cook-lightened">
            Uvařit
          </button>
        )}
      </ActionBar>
    </section>
  );
}
