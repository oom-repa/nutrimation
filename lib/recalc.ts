import type { LightenRequest, LightenResult, RecalcResponse } from "./llm/schemas.ts";
import { savedWithSwaps } from "./swaps.ts";

// Přepočet odlehčeného receptu po vypnutí výměn. Vychází ze zobrazeného výsledku, ne z původního vstupu:
// model dopočítá jen odlehčenou verzi, všechno ostatní zůstává. Čisté funkce, testy v tests/recalc.test.ts.

export type Recalc = NonNullable<LightenRequest["recalc"]>;

/**
 * Zadání přepočtu. V `base` už jsou jen ponechané výměny a úspora i kcal, které z nich plynou (stejná čísla,
 * jaká appka ukázala po vypnutí); suroviny a postup jsou ještě ty staré.
 * `off` = pořadí vypnutých výměn, `kept` = vypnuté v předchozích přepočtech.
 */
export function recalcRequest(result: LightenResult, off: number[], kept: string[] = []): Recalc {
  const saved = savedWithSwaps(result.substitutions, result.total_kcal_saved_per_serving, off);
  const turnedOff = off.map((i) => result.substitutions[i].original.trim().slice(0, 1000)).filter(Boolean);
  return {
    base: {
      ...result,
      lightened: { ...result.lightened, kcal_per_serving: Math.max(0, result.original.kcal_per_serving - saved) },
      substitutions: result.substitutions.filter((_, i) => !off.includes(i)),
      total_kcal_saved_per_serving: saved,
    },
    keep_original: [...new Set([...kept, ...turnedOff])].slice(-50),
  };
}

/** Zadání + odpověď modelu → nový výsledek. Původní recept, výměny ani úsporu odpověď změnit nemůže. */
export function applyRecalc({ base }: Recalc, response: RecalcResponse): LightenResult {
  return {
    ...base,
    title: response.title.trim() || base.title,
    time_min: response.time_min ?? base.time_min,
    lightened: { ...response.lightened, kcal_per_serving: base.lightened.kcal_per_serving },
  };
}
