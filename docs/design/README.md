# Redesign appky – podklady

Návrh nového vzhledu a UX appky Nutrimation. Zadání pro implementaci je v issue „Redesign appky“.

- `NN-*.png` – obrázky obrazovek. Mobilní obrazovky jsou kreslené na šířku 390 px, `05-web.png` na 1280 px (obrázek je zmenšený). `02-vysledek.png` je také zmenšený; přesné hodnoty jsou v HTML.
- `hotovo/*.png` – snímky hotové appky (ukázkový účet, 390 px, `05-web.png` 1280 px).
- `src/*.dc.html` – zdroj návrhu. **Není to kód appky a nespouští se.** Slouží jako přesná předloha: barvy, velikosti, mezery, zaoblení, texty a ikony (inline SVG) jsou v atributech `style` a v obsahu značek.

Jak číst `src/*.dc.html`:
- `{{nazev}}` je místo pro hodnotu, kterou počítá skript na konci souboru (`renderVals()`).
- `<sc-for list="{{x}}" as="i">` opakuje obsah pro každou položku, `<sc-if value="{{x}}">` ho zobrazí podmíněně.
- Data ve skriptech jsou ukázková (z `lib/demo-seed.ts`), v appce je nahrazují skutečná data.
- `<helmet>` drží odkaz na písma a pár základních stylů.

| Soubor | Obrazovka | V appce |
|---|---|---|
| `Main` | Odlehčit (domů) | `app/odlehci` |
| `Vysledek` | Výsledek odlehčení | `app/odlehci` (výsledek), `app/kucharka/[id]` |
| `Recepty` | Moje recepty | `app/kucharka` |
| `Vareni` | Vaření krok po kroku | `app/varit/[id]` |
| `Web` | Úvodní stránka | `app/page.tsx` |
| `Nakup` | Nákupní seznam | `app/nakup` |
| `Spiz` | Spíž | `app/spiz` |
| `Rychlovka` | Rychlovka ze spíže | `app/co-uvarim` |
| `Prihlaseni` | Přihlášení | `app/auth/*`, `components/auth-form.tsx` |
