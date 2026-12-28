import type { Ingredient } from "./types.ts";

// Přepočet surovin na jiný počet porcí. Čisté funkce, testy v tests/servings.test.ts.

export const DEFAULT_SERVINGS = 4;
export const MAX_SERVINGS = 20;

/** Od 10 výš celá čísla (333 g), pod tím dvě desetinná místa (0,25 ks). */
function round(n: number) {
  return n >= 10 ? Math.round(n) : Math.round(n * 100) / 100;
}

/** Suroviny pro `from` porcí přepočítané na `to` porcí. Volat vždy z původních hodnot, ať se nesčítá zaokrouhlení. */
export function scaleIngredients<T extends Ingredient>(ingredients: T[], from: number, to: number): T[] {
  if (from <= 0 || to <= 0 || from === to) return ingredients;
  return ingredients.map((i) => (i.amount === null ? i : { ...i, amount: round((i.amount * to) / from) }));
}

/** Na kolik porcí výsledek otevřít: uložená volba, jinak podle receptu (nejvýš tolik, kolik jde nastavit). */
export function initialServings(recipeServings: number, saved?: number): number {
  return Math.min(MAX_SERVINGS, Math.max(1, saved ?? recipeServings));
}

const NUMBER = String.raw`\d+\/\d+|[1-9]\d{0,2}(?: \d{3})+|\d+(?:[.,]\d+)?`;
/** Číslo nebo rozmezí na začátku slova, případně „2× 100“ (přepočítá se jen počet), a slovo za ním. */
const AMOUNT = new RegExp(String.raw`(^|[\s(])(${NUMBER})(?:([–-])(${NUMBER}))?(\s*[x×]\s*(?:${NUMBER}))?(?=\s*([^\s\d%]\p{L}*)?)`, "gu");
const UNIT =
  /^(mg|g|dkg|dag|kg|ml|cl|dl|l|cm|ks|kus(y|ů)?|lžíc(e|i|í)?|lžič(ka|ky|ku|ek)|stroužek|stroužk(y|ů)|hrst(i|í)?|špet(ka|ky|ku|ek)|plát(ek|ky|ků)|snít(ka|ky|ek)|hrn(ek|ky|ků)|šál(ek|ky|ků)|kelím(ek|ky|ků)|balení|konzerv(a|y)?|plechov(ka|ky|ek)|kost(ka|ky|ek)|svaz(ek|ky|ků))$/iu;

/**
 * Přeškrtnutá původní hodnota („100 g“, „tvrdý sýr 60 g“) přepočítaná na `to` porcí. Uvnitř textu se počítá jen
 * číslo se známou jednotkou; texty bez množství („máslo“, „30%“, „mouka typ 00“) zůstanou.
 */
export function scaleReplaced(replaced: string, from: number, to: number): string {
  if (from <= 0 || to <= 0 || from === to) return replaced;
  const scale = (text: string) => {
    const [top, bottom = "1"] = text.replace(/ /g, "").replace(",", ".").split("/");
    return Number(bottom) ? String(round((Number(top) * to) / (Number(bottom) * from))).replace(".", ",") : text;
  };
  return replaced.replace(AMOUNT, (all, before: string, low: string, dash = "", high = "", times = "", word = "", offset: number) => {
    if (!word || (offset + before.length > 0 && !UNIT.test(word))) return all;
    return before + scale(low) + (high ? dash + scale(high) : "") + times;
  });
}

/** Počet porcí z adresy (?porce=6); nesmysl = null. */
export function parseServings(value: string | undefined): number | null {
  const n = Number(value);
  return Number.isInteger(n) && n >= 1 && n <= MAX_SERVINGS ? n : null;
}
