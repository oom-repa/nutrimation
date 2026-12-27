import assert from "node:assert/strict";
import { test } from "node:test";
import { savedWithSwaps, swapCount } from "../lib/swaps.ts";

const swaps = [110, 65, 50].map((kcal_saved_per_serving) => ({ kcal_saved_per_serving }));

test("úspora se počítá ze zapnutých výměn", () => {
  assert.equal(savedWithSwaps(swaps, 225, []), 225);
  assert.equal(savedWithSwaps(swaps, 225, [1]), 160);
  assert.equal(savedWithSwaps(swaps, 225, [0, 1, 2]), 0);
});

test("když součet výměn nesedí s celkem, vypnutí úsporu nikdy nezvýší", () => {
  assert.equal(savedWithSwaps(swaps, 200, []), 200);
  assert.equal(savedWithSwaps(swaps, 170, [2]), 170);
  assert.equal(savedWithSwaps(swaps, 300, [2]), 175);
});

test("počet výměn se skloňuje", () => {
  assert.deepEqual([0, 1, 3, 5].map(swapCount), ["bez výměn", "1 chytrá výměna", "3 chytré výměny", "5 chytrých výměn"]);
});
