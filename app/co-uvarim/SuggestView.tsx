"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { CookingTabs } from "@/components/CookingTabs";
import { Empty } from "@/components/Empty";
import { ThumbsRating } from "@/components/Feedback";
import { IconCheck } from "@/components/Icons";
import { PageHeader } from "@/components/PageHeader";
import { useToast } from "@/components/Toast";
import { useLoad } from "@/hooks/useLoad";
import { useStoredState } from "@/hooks/useStoredState";
import { formatIngredient, plural, porce } from "@/lib/format";
import { fetchStructured } from "@/lib/llm/client";
import { normalizeSuggest } from "@/lib/llm/normalize";
import { SuggestResponseSchema, type SuggestRequest, type SuggestedRecipe } from "@/lib/llm/schemas";
import { detectTimerSeconds } from "@/lib/timer-detect";
import type { Ingredient } from "@/lib/types";

const PREFS_KEY = "nutrimation:prefs";
type Prefs = Pick<SuggestRequest, "servings" | "max_time_min" | "meal_type" | "diet">;
const DEFAULT_PREFS: Prefs = { servings: 4, max_time_min: null, meal_type: "dinner", diet: "none" };
const MEALS: Record<Prefs["meal_type"], string> = { lunch: "Oběd", dinner: "Večeře", sweet: "Sladké" };
const DIETS: Record<Prefs["diet"], { label: string; short: string }> = {
  none: { label: "Bez omezení", short: "Bez" },
  vege: { label: "Vegetariánské", short: "Vege" },
  gluten_free: { label: "Bez lepku", short: "Bez lepku" },
};

export function SuggestView() {
  const toast = useToast();
  const { data: pantry, loading, repo } = useLoad(async (r) => {
    await r.ensureDefaultStaples();
    return r.listPantry();
  });
  const [prefs, setPrefs] = useStoredState<Prefs>(PREFS_KEY, DEFAULT_PREFS);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [asked, setAsked] = useState(false);
  const [recipes, setRecipes] = useState<SuggestedRecipe[] | null>(null);

  const items = (pantry ?? []).filter((p) => !p.is_staple).map((p) => p.name);
  const staples = (pantry ?? []).filter((p) => p.is_staple).map((p) => p.name);

  async function suggest() {
    setBusy(true);
    setError(null);
    setRecipes(null);
    setProgress(0);
    try {
      const body: SuggestRequest = { pantry: items, staples, ...prefs };
      const result = await fetchStructured("/api/llm/suggest", body, SuggestResponseSchema, setProgress);
      setRecipes(normalizeSuggest(result, prefs.servings).recipes);
      setAsked(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Návrh receptů selhal.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col gap-3.5">
      <div className="-mb-4">
        <CookingTabs active="/co-uvarim" />
        <PageHeader title="Co dnes uvařit?" subtitle="Recept nevybíráte. Řeknete, co máte doma." />
      </div>

      <Link href="/spiz" className="card-ink on-ink flex items-center gap-3 px-3.5 py-3">
        <span className="min-w-0 flex-1">
          <span className="text-on-ink-muted block text-xs font-semibold">
            Ve spíži
            {!loading && ` · ${items.length} ${plural(items.length, "surovina", "suroviny", "surovin")}${staples.length ? ` a ${staples.length} základních` : ""}`}
          </span>
          <span className="mt-0.5 line-clamp-2 text-[15px] leading-snug font-semibold">
            {loading ? "Načítám…" : items.length ? items.join(", ") : "Nejdřív přidejte suroviny do spíže."}
          </span>
        </span>
        <span className="text-peach-light text-sm font-bold">{items.length || loading ? "Upravit" : "Přidat"}</span>
      </Link>

      <div className="grid grid-cols-4 gap-1.5" role="group" aria-label="Co má recept splnit">
        <Choice label="Porce" shown={String(prefs.servings)} value={prefs.servings} onChange={(v) => setPrefs({ ...prefs, servings: Number(v) })}>
          {[1, 2, 3, 4, 5, 6, 8].map((n) => (
            <option key={n} value={n}>
              {n}
            </option>
          ))}
        </Choice>
        <Choice
          label="Čas"
          shown={prefs.max_time_min ? `${prefs.max_time_min} min` : "Libovolný"}
          value={prefs.max_time_min ?? ""}
          onChange={(v) => setPrefs({ ...prefs, max_time_min: v ? Number(v) : null })}
        >
          <option value="">Nezáleží</option>
          {[15, 20, 30, 45, 60, 90].map((n) => (
            <option key={n} value={n}>
              do {n} min
            </option>
          ))}
        </Choice>
        <Choice label="Jídlo" shown={MEALS[prefs.meal_type]} value={prefs.meal_type} onChange={(v) => setPrefs({ ...prefs, meal_type: v as Prefs["meal_type"] })}>
          {Object.entries(MEALS).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </Choice>
        <Choice label="Dieta" shown={DIETS[prefs.diet].short} value={prefs.diet} onChange={(v) => setPrefs({ ...prefs, diet: v as Prefs["diet"] })}>
          {Object.entries(DIETS).map(([value, { label }]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </Choice>
      </div>

      <button
        type="button"
        className="btn-primary min-h-13 w-full"
        onClick={suggest}
        disabled={busy || loading || items.length === 0}
        data-testid="suggest-button"
      >
        {busy ? (progress ? "Píšu recepty…" : "Přemýšlím…") : asked ? "Navrhnout jiné recepty" : "Navrhnout recepty"}
      </button>

      {error && (
        <p className="bg-danger-soft text-danger rounded-2xl p-4 text-sm font-semibold" role="alert">
          {error}
        </p>
      )}

      {busy && (
        <div className="flex flex-col gap-2.5" aria-busy>
          {[0, 1, 2].map((i) => (
            <div key={i} className="card h-36 animate-pulse" />
          ))}
        </div>
      )}

      {recipes && recipes.length === 0 && <Empty title="Nic nás nenapadlo">Zkuste přidat víc surovin.</Empty>}

      {recipes && recipes.length > 0 && (
        <section aria-label="Navržené recepty" className="flex flex-col gap-2.5">
          <h2 className="section-label">Návrhy z vaší spíže</h2>
          {recipes.map((r, i) => (
            <SuggestedCard
              key={i}
              recipe={r}
              onSave={async () => {
                const saved = await repo.saveRecipe({
                  title: r.title,
                  description: r.description,
                  servings: r.servings,
                  time_min: r.time_min,
                  kcal_estimate: r.kcal_per_serving,
                  source: "generated",
                  lightening: null,
                  ingredients: r.ingredients.map(({ name, amount, unit }) => ({ name, amount, unit })),
                  steps: r.steps.map((s) => ({
                    text: s.text,
                    timer_seconds: s.timer_seconds ?? detectTimerSeconds(s.text),
                  })),
                }).catch(() => null);
                if (!saved) {
                  toast("Uložení se nepovedlo. Recept je možná moc dlouhý, nebo máte účet plný.", "error");
                  return undefined;
                }
                toast("Uloženo do Mých receptů");
                return saved.id;
              }}
              onShop={async (missing) => {
                try {
                  await repo.addShoppingItems(missing);
                  toast(`Do nákupu přidáno: ${missing.length}`);
                  return true;
                } catch {
                  toast("Přidání do nákupu se nepovedlo", "error");
                  return false;
                }
              }}
            />
          ))}
          <p className="text-muted text-center text-[13px]">Kalorické hodnoty jsou jen hrubé odhady.</p>
        </section>
      )}
    </div>
  );
}

function SuggestedCard({
  recipe: r,
  onSave,
  onShop,
}: {
  recipe: SuggestedRecipe;
  onSave: () => Promise<string | undefined>;
  onShop: (missing: Ingredient[]) => Promise<boolean>;
}) {
  const router = useRouter();
  const [savedId, setSavedId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [shopped, setShopped] = useState(false);
  const [open, setOpen] = useState(false);
  const missing = r.ingredients.filter((i) => !i.have);

  async function save() {
    if (savedId) return savedId;
    setSaving(true);
    try {
      const id = await onSave();
      if (id) setSavedId(id);
      return id;
    } finally {
      setSaving(false);
    }
  }

  async function saveAndGo(href: (id: string) => string) {
    const id = await save();
    if (id) router.push(href(id));
  }

  return (
    <article className="card animate-pop flex flex-col gap-2.5" data-testid="recipe-card">
      <div>
        <h3 className="text-[17px] leading-tight font-bold">{r.title}</h3>
        <p className="text-muted mt-1 text-[13px]">
          {[r.time_min && `${r.time_min} min`, r.kcal_per_serving && `${r.kcal_per_serving} kcal`].filter(Boolean).map((t) => `${t} · `)}
          {missing.length > 0 ? <b className="text-peach-text">chybí {missing.length}</b> : <b className="text-primary">máte vše</b>}
        </p>
        {r.description && <p className="mt-1.5 text-sm leading-snug">{r.description}</p>}
      </div>

      <ul className="flex flex-wrap gap-1.5 text-[13px]">
        {[...r.ingredients.filter((i) => i.have), ...missing].map((i, idx) =>
          i.have ? (
            <li key={idx} className="bg-primary-soft text-primary-dark flex min-h-[30px] items-center rounded-full px-2.5 font-semibold" data-testid="ingredient-have">
              {i.name}
            </li>
          ) : (
            <li
              key={idx}
              className="text-peach-text bg-surface flex min-h-[30px] items-center rounded-full border-[1.5px] border-dashed border-[#b0692a] px-2.5 font-bold"
              data-testid="ingredient-missing"
            >
              chybí: {i.name}
            </li>
          ),
        )}
      </ul>

      <button type="button" className="text-primary min-h-11 self-start text-sm font-bold underline underline-offset-2" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        {open ? "Skrýt postup" : `Zobrazit postup (${r.steps.length} ${plural(r.steps.length, "krok", "kroky", "kroků")})`}
      </button>
      {open && (
        <div className="flex flex-col gap-3 text-[15px] leading-snug">
          <p>
            <b>Suroviny ({porce(r.servings)}):</b> {r.ingredients.map(formatIngredient).join(", ")}
          </p>
          <ol className="flex list-decimal flex-col gap-1.5 pl-5">
            {r.steps.map((s, idx) => (
              <li key={idx}>{s.text}</li>
            ))}
          </ol>
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        {missing.length > 0 ? (
          <button
            type="button"
            className="btn-primary btn-sm px-3.5"
            data-testid="add-missing"
            disabled={shopped}
            onClick={async () => {
              setShopped(await onShop(missing.map(({ name, amount, unit }) => ({ name, amount, unit }))));
            }}
          >
            {shopped ? "V nákupním seznamu" : "Chybějící do nákupu"}
          </button>
        ) : (
          <button type="button" className="btn-primary btn-sm px-3.5" data-testid="cook-suggestion" disabled={saving} onClick={() => saveAndGo((id) => `/varit/${id}`)}>
            Uvařit
          </button>
        )}
        {savedId ? (
          <Link href={`/kucharka/${savedId}`} className="btn-secondary btn-sm px-3.5">
            <IconCheck width={18} height={18} /> Uloženo
          </Link>
        ) : (
          <button type="button" className="btn-secondary btn-sm px-3.5" data-testid="save-recipe" disabled={saving} onClick={save}>
            Uložit
          </button>
        )}
        {/* Návrh se nejdřív uloží, ať se odchodem na Odlehčit neztratí; tam se předvyplní jako recept z kuchařky. */}
        <button type="button" className="btn-secondary btn-sm px-3.5" data-testid="lighten-suggestion" disabled={saving} onClick={() => saveAndGo((id) => `/odlehci?recept=${id}`)}>
          Odlehčit
        </button>
      </div>

      <div className="border-line-soft border-t pt-2.5">
        <ThumbsRating topic="recipe_suggestion" subject={r.title} question="Líbí se vám návrh?" reasons />
      </div>
    </article>
  );
}

/** Dlaždice s popiskem a hodnotou; výběr dělá nativní select přes celou plochu. */
function Choice({
  label,
  shown,
  value,
  onChange,
  children,
}: {
  label: string;
  shown: string;
  value: string | number;
  onChange: (value: string) => void;
  children: ReactNode;
}) {
  return (
    <label className="border-line bg-surface hover:border-primary has-[:focus-visible]:outline-primary relative flex h-14 min-w-0 flex-col justify-center rounded-[14px] border px-2.5 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2">
      <span className="text-muted text-xs font-semibold">{label}</span>
      <span className={`truncate leading-tight font-bold ${shown.length > 7 ? "text-[13px]" : "text-[15px]"}`} aria-hidden>
        {shown}
      </span>
      <select className="absolute inset-0 h-full w-full cursor-pointer appearance-none text-base opacity-0" value={value} onChange={(e) => onChange(e.target.value)}>
        {children}
      </select>
    </label>
  );
}
