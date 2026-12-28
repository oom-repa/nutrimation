import assert from "node:assert/strict";
import { test } from "node:test";
import { DEMO_HISTORY } from "../lib/demo-seed.ts";
import { normalizeLighten } from "../lib/llm/normalize.ts";
import { recalcUserPrompt } from "../lib/llm/prompts.ts";
import { LightenRequestSchema, type RecalcResponse } from "../lib/llm/schemas.ts";
import { applyRecalc, recalcRequest } from "../lib/recalc.ts";

const shown = DEMO_HISTORY.find((h) => h.result.title.includes("penne"))!.result; // 890 → 665 kcal, výměny 110 + 65 + 50
const response: RecalcResponse = {
  title: "Jemnější kuřecí penne",
  time_min: null,
  lightened: {
    ingredients: [{ name: "máslo", amount: 50, unit: "g", replaces: null }],
    steps: [{ text: "Maso orestujte na másle.", timer_seconds: null }],
    nutrition: { protein_g: 50, fat_g: 25, carbs_g: 76 },
  },
};

test("zadání přepočtu: původní recept, jen ponechané výměny a kcal po vypnutí", () => {
  const recalc = recalcRequest(shown, [1]);
  assert.deepEqual(recalc.base.original, shown.original);
  assert.deepEqual(recalc.base.substitutions, [shown.substitutions[0], shown.substitutions[2]]);
  assert.deepEqual(recalc.keep_original, ["50 g másla"]);
  assert.equal(recalc.base.total_kcal_saved_per_serving, 160);
  assert.equal(recalc.base.lightened.kcal_per_serving, 730);
  assert.ok(LightenRequestSchema.safeParse({ recalc }).success);
  assert.equal(LightenRequestSchema.safeParse({ recalc, recipe_text: "Svíčková" }).success, false, "původní vstup se neposílá");
});

test("další přepočet si pamatuje dřív vypnuté výměny", () => {
  assert.deepEqual(recalcRequest(shown, [0], ["50 g másla"]).keep_original, ["50 g másla", "30% smetana ke šlehání"]);
});

test("odpověď modelu nezmění původní recept, ponechané výměny ani úsporu", () => {
  const sneaky = { ...response, original: { kcal_per_serving: 1055 }, substitutions: [], servings: 2 };
  const result = normalizeLighten(applyRecalc(recalcRequest(shown, [1]), sneaky));
  assert.deepEqual(result.original, shown.original);
  assert.equal(result.original_title, shown.original_title);
  assert.equal(result.servings, shown.servings);
  assert.deepEqual(result.substitutions, [shown.substitutions[0], shown.substitutions[2]]);
  assert.equal(result.total_kcal_saved_per_serving, 160);
  assert.equal(result.lightened.kcal_per_serving, 730);
  assert.equal(result.time_min, shown.time_min);
  assert.deepEqual(result.lightened.ingredients, response.lightened.ingredients);
});

test("úspora po přepočtu nestoupne, ani když součet výměn nesedí s celkem", () => {
  const off = { ...shown, total_kcal_saved_per_serving: 150, lightened: { ...shown.lightened, kcal_per_serving: 740 } };
  assert.equal(normalizeLighten(applyRecalc(recalcRequest(off, [2]), response)).total_kcal_saved_per_serving, 150);
  const none = normalizeLighten(applyRecalc(recalcRequest(shown, [0, 1, 2]), response));
  assert.equal(none.total_kcal_saved_per_serving, 0);
  assert.equal(none.lightened.kcal_per_serving, 890);
});

test("prompt přepočtu vyjmenuje vypnuté i ponechané výměny", () => {
  const prompt = recalcUserPrompt(recalcRequest(shown, [1]));
  assert.match(prompt, /do původního stavu:\n- 50 g másla\n\n/);
  assert.match(prompt, /žádné jiné:\n- 30% smetana ke šlehání → 12% smetana na vaření\n- 100 g parmazánu → 50 g parmazánu a petržel\n/);
  assert.match(prompt, /730 kcal na porci\.$/);
  assert.match(recalcUserPrompt(recalcRequest(shown, [0, 1, 2])), /žádné jiné:\n- žádné/);
});
