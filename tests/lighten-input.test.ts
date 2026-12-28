import assert from "node:assert/strict";
import { test } from "node:test";
import { inputKind, isReady } from "../lib/lighten-input.ts";

test("samotný odkaz se pozná, odkaz uvnitř textu je text", () => {
  assert.equal(inputKind("  https://www.recepty.cz/recept/gulas \n"), "url");
  assert.equal(inputKind("http://a.cz/b?c=d"), "url");
  for (const text of ["svíčková", "Recept z https://a.cz/b", "https://a.cz/b a k tomu knedlík", "https://", "www.recepty.cz"]) {
    assert.equal(inputKind(text), "text", text);
  }
});

test("odeslat jde až od tří znaků", () => {
  assert.equal(isReady(" gu "), false);
  assert.equal(isReady("rýže"), true);
});
