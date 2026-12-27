// Jedno pole na Odlehčit: pozná, jestli je v něm odkaz, nebo recept či název jídla. Testy v tests/lighten-input.test.ts.

/** Celý obsah je jeden odkaz → "url", jinak "text". */
export function inputKind(value: string): "url" | "text" {
  const v = value.trim();
  return /^https?:\/\/\S+\.\S+/.test(v) && !/\s/.test(v) ? "url" : "text";
}

/** Je co poslat? */
export const isReady = (value: string) => value.trim().length >= 3;
