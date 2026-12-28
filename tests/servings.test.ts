import assert from "node:assert/strict";
import { test } from "node:test";
import { initialServings, parseServings, scaleIngredients, scaleReplaced } from "../lib/servings.ts";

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

test("přepočítá se i množství uvnitř textu", () => {
  for (const [text, doubled] of [
    ["tvrdý sýr 60 g", "tvrdý sýr 120 g"],
    ["30% smetana 200 ml", "30% smetana 400 ml"],
    ["máslo (50 g)", "máslo (100 g)"],
    ["100 g másla a 2 lžíce oleje", "200 g másla a 4 lžíce oleje"],
    ["česnek 2–3 stroužky", "česnek 4–6 stroužky"],
    ["1/2 lžičky", "1 lžičky"],
    ["voda 1 000 ml", "voda 2000 ml"],
    ["2× 100 g", "4× 100 g"],
    ["2 vejce", "4 vejce"],
  ])
    assert.equal(scaleReplaced(text, 2, 4), doubled);
  for (const text of ["mouka typ 00", "mléko 3,5 %", "sýr 30% tuku", "mouka 450 hladká"]) assert.equal(scaleReplaced(text, 2, 4), text);
});

test("výsledek se otevře na počet porcí z receptu, uložená volba má přednost", () => {
  assert.equal(initialServings(2), 2);
  assert.equal(initialServings(6), 6);
  assert.equal(initialServings(2, 5), 5);
  assert.equal(initialServings(48), 20);
});
