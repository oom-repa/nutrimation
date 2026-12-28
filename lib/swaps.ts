import type { TasteImpact } from "./llm/schemas.ts";
import { plural } from "./format.ts";
import type { Substitution } from "./types.ts";

// Výměny ve výsledku odlehčení a jejich vypínání. Čisté funkce, testy v tests/swaps.test.ts.

export const TASTE_LABELS: Record<TasteImpact, string> = {
  same: "Chuť skoro stejná",
  slight: "Chuť trochu jiná",
  notable: "Chuť znatelně jiná",
};

/**
 * Úspora na porci se zapnutými výměnami (`off` = pořadí vypnutých). Se všemi platí celková úspora receptu.
 * Model občas uvede výměny, které dají dohromady víc než celkový rozdíl; vypnutí pak nesmí úsporu zvýšit.
 */
export function savedWithSwaps(swaps: Pick<Substitution, "kcal_saved_per_serving">[], total: number, off: number[]): number {
  if (off.length === 0) return total;
  const sum = swaps.reduce((acc, s, i) => (off.includes(i) ? acc : acc + s.kcal_saved_per_serving), 0);
  return Math.max(0, Math.min(total, sum));
}

/** „3 chytré výměny“, „1 chytrá výměna“, „bez výměn“. */
export function swapCount(n: number): string {
  return n === 0 ? "bez výměn" : `${n} ${plural(n, "chytrá výměna", "chytré výměny", "chytrých výměn")}`;
}
