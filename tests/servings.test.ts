import assert from "node:assert/strict";
import { test } from "node:test";
import { parseServings, scaleIngredients, scaleReplaced } from "../lib/servings.ts";

const ingredients = [
  { name: "mouka", amount: 500, unit: "g" },
  { name: "vejce", amount: 1, unit: "ks" },
  { name: "sůl", amount: null, unit: null },
];

test("suroviny se přepočítají na zvolený počet porcí", () => {
  assert.deepEqual(scaleIngredients(ingredients, 4, 6).map((i) => i.amount), [750, 1.5, null]);
  assert.deepEqual(scaleIngredients(ingredients, 6, 4).map((i) => i.amount), [333, 0.67, null]);
  assert.equal(scaleIngredients(ingredients, 4, 4), ingredients);
});

test("počet porcí z adresy", () => {
  assert.equal(parseServings("6"), 6);
  for (const bad of [undefined, "", "0", "-2", "2.5", "abc", "999"]) assert.equal(parseServings(bad), null);
});

test("přeškrtnutá původní hodnota se přepočítá, jen když je to množství", () => {
  assert.equal(scaleReplaced("100 g", 4, 2), "50 g");
  assert.equal(scaleReplaced("1,5 lžíce", 4, 6), "2,25 lžíce");
  assert.equal(scaleReplaced("100 g", 4, 4), "100 g");
  for (const text of ["máslo", "30%", "30 %", "nově", "s majonézou"]) assert.equal(scaleReplaced(text, 4, 2), text);
});
