"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { IconChevronRight } from "@/components/Icons";
import { LightenHistory } from "@/components/LightenHistory";
import { Logo } from "@/components/Logo";
import { useToast } from "@/components/Toast";
import { useLoad } from "@/hooks/useLoad";
import { plural, recipeToText } from "@/lib/format";
import type { HistoryInput } from "@/lib/history";
import { resizeImage, type EncodedImage } from "@/lib/image-resize";
import { savingsSummary } from "@/lib/impact";
import { inputKind, isReady } from "@/lib/lighten-input";
import { fetchStructured } from "@/lib/llm/client";
import { normalizeLighten } from "@/lib/llm/normalize";
import { LightenResultSchema, type LightenResult } from "@/lib/llm/schemas";
import { useRepo } from "@/lib/repo/provider";
import { DEFAULT_SERVINGS, scaleIngredients } from "@/lib/servings";
import { detectTimerSeconds } from "@/lib/timer-detect";
import { LightenForm } from "./LightenForm";
import { LightenResultView } from "./LightenResultView";

/** Parametr adresy se zobrazeným výsledkem: díky němu se systémové zpět vrátí na formulář. */
const PARAM = "vysledek";

type Shown = {
  key: string;
  result: LightenResult;
  input: HistoryInput;
  /** Fotka se do historie neukládá, pro přepočet ji držíme jen tady. */
  photo: EncodedImage | null;
};

type Run = {
  body: { recipe_text?: string; url?: string; image?: { media_type: string; data: string } };
  input: HistoryInput;
  photo: EncodedImage | null;
  servings: number;
};

const photoBody = (p: EncodedImage) => ({ image: { media_type: p.media_type, data: p.data } });

/** `recipeId` = uložený recept z kuchařky, kterým se předvyplní text. */
export function LightenView({ recipeId }: { recipeId?: string }) {
  const toast = useToast();
  const router = useRouter();
  const urlKey = useSearchParams().get(PARAM);
  const { repo } = useRepo();
  const { data: recipes, reload: reloadRecipes } = useLoad((r) => r.listRecipes(), []);
  const { data: history, reload: reloadHistory } = useLoad((r) => r.listLightenHistory(), []);
  const { data: stored } = useLoad((r) => (recipeId ? r.getRecipe(recipeId) : Promise.resolve(null)), [recipeId ?? ""]);
  /** Záznam historie k zobrazenému výsledku (promise: zápis může ještě běžet). */
  const historyId = useRef<Promise<string | null>>(Promise.resolve(null));

  const [typed, setTyped] = useState<string | null>(null);
  const text = typed ?? (stored ? recipeToText(stored) : "");
  const [image, setImage] = useState<EncodedImage | null>(null);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const [shown, setShown] = useState<Shown | null>(null);
  const [off, setOff] = useState<number[]>([]);
  const [servings, setServings] = useState(DEFAULT_SERVINGS);
  const [savedId, setSavedId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const active = shown !== null && shown.key === urlKey ? shown : null;
  const view = busy ? "busy" : active ? "result" : "form";
  const summary = savingsSummary(recipes ?? []);

  // Odlehčení může doběhnout až po odchodu ze stránky; adresu jiné stránky pak nesmí změnit.
  const alive = useRef(false);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  const lastView = useRef(view);
  useEffect(() => {
    if (lastView.current !== view) window.scrollTo(0, 0);
    lastView.current = view;
  }, [view]);

  function show(next: Omit<Shown, "key">, startServings: number, recipe: string | null) {
    const params = new URLSearchParams(window.location.search);
    const current = params.get(PARAM);
    const replacing = shown !== null && current === shown.key; // přepočet zobrazeného výsledku
    const key = replacing ? shown.key : String(Date.now());
    setShown({ ...next, key });
    setOff([]);
    setServings(startServings);
    setSavedId(recipe);
    setError(null);
    if (!replacing && alive.current) {
      params.set(PARAM, key);
      window.history.pushState(null, "", `?${params}`);
    }
  }

  async function openHistory(id: string) {
    try {
      const entry = await repo.getLightenHistory(id);
      if (!entry) {
        toast("Záznam už v historii není", "error");
        void reloadHistory();
        return;
      }
      historyId.current = Promise.resolve(entry.id);
      show({ result: entry.result, input: entry.input, photo: null }, entry.servings, entry.recipe_id);
    } catch {
      toast("Záznam se nepodařilo otevřít", "error");
    }
  }

  async function removeHistory(id: string) {
    if (!confirm("Smazat z historie?")) return;
    try {
      await repo.removeLightenHistory(id);
    } catch {
      toast("Smazání se nepovedlo", "error");
    }
    void reloadHistory();
  }

  async function pickPhoto(file: File | null) {
    setError(null);
    if (!file) {
      setImage(null);
      return;
    }
    try {
      setImage(await resizeImage(file));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Fotku se nepodařilo načíst.");
    }
  }

  async function run({ body, input, photo, servings }: Run) {
    setBusy(true);
    setError(null);
    setProgress(0);
    try {
      const raw = await fetchStructured(
        "/api/llm/lighten",
        input.keep_original?.length ? { ...body, keep_original: input.keep_original } : body,
        LightenResultSchema,
        setProgress,
      );
      if (!raw.is_recipe || raw.lightened.ingredients.length === 0)
        throw new Error("V tomhle jsme žádný recept nenašli. Zkuste jiný odkaz, ostřejší fotku, nebo napište název jídla či celý recept.");
      const result = normalizeLighten(raw);
      show({ result, input, photo }, servings, null);
      historyId.current = repo.addLightenHistory({ input, result, servings }).catch((e) => {
        console.error("Odlehčení se nepodařilo zapsat do historie", e); // výsledek je vidět i bez ní
        return null;
      });
      void historyId.current.then(() => reloadHistory());
    } catch (e) {
      setError(e instanceof Error ? e.message : "Odlehčení selhalo.");
    } finally {
      setBusy(false);
    }
  }

  function lightenText(value: string) {
    const trimmed = value.trim();
    if (!isReady(trimmed)) return;
    // Recept z kuchařky si nechá svůj počet porcí, jinak začínáme na 4.
    const start = stored && value === text && typed === null ? stored.servings : DEFAULT_SERVINGS;
    if (inputKind(trimmed) === "url") {
      void run({ body: { url: trimmed }, input: { kind: "url", original: `Recept z odkazu: ${trimmed}`, url: trimmed }, photo: null, servings: start });
    } else {
      void run({ body: { recipe_text: value }, input: { kind: "text", original: value, url: null }, photo: null, servings: start });
    }
  }

  function submit() {
    if (image) void run({ body: photoBody(image), input: { kind: "photo", original: "Recept z fotky", url: null }, photo: image, servings: DEFAULT_SERVINGS });
    else lightenText(text);
  }

  /** Stejný vstup znovu, vypnuté výměny zůstanou původní (i ty z předchozích přepočtů). */
  function recalculate() {
    if (!active) return;
    const { result, input, photo } = active;
    const keep = [...(input.keep_original ?? []), ...off.map((i) => result.substitutions[i].original.slice(0, 1000))];
    const body =
      input.kind === "url" && input.url
        ? { url: input.url }
        : input.kind !== "photo"
          ? { recipe_text: input.original }
          : photo
            ? photoBody(photo)
            : // Fotka z historie už není, zbyl z ní přečtený původní recept.
              { recipe_text: recipeToText({ title: result.original_title, servings: result.servings, ingredients: result.original.ingredients, steps: [] }) };
    void run({ body, input: { ...input, keep_original: [...new Set(keep)].slice(-50) }, photo, servings });
  }

  async function save(): Promise<string | null> {
    if (!active || saving) return null;
    if (savedId) return savedId;
    const { result, input } = active;
    setSaving(true);
    const saved = await repo
      .saveRecipe({
        title: `${result.title} (odlehčený)`,
        description: `Odlehčená verze, ušetří ~${result.total_kcal_saved_per_serving} kcal na porci.`,
        servings,
        time_min: result.time_min,
        kcal_estimate: result.lightened.kcal_per_serving,
        source: "lightened",
        lightening: {
          original_text: input.original,
          original_kcal_per_serving: result.original.kcal_per_serving,
          original_ingredients: scaleIngredients(result.original.ingredients, result.servings, servings),
          substitutions: result.substitutions,
          total_kcal_saved_per_serving: result.total_kcal_saved_per_serving,
          original_nutrition: result.original.nutrition,
          lightened_nutrition: result.lightened.nutrition,
          input_kind: input.kind,
          source_url: input.url,
          original_estimated: result.original_estimated,
          base_servings: result.servings,
          replaces: result.lightened.ingredients.map((i) => i.replaces ?? null),
        },
        ingredients: scaleIngredients(result.lightened.ingredients, result.servings, servings).map(({ name, amount, unit }) => ({ name, amount, unit })),
        steps: result.lightened.steps.map((s) => ({
          text: s.text,
          timer_seconds: s.timer_seconds ?? detectTimerSeconds(s.text),
        })),
      })
      .catch(() => null);
    setSaving(false);
    if (!saved) {
      toast("Uložení se nepovedlo. Recept je možná moc dlouhý, nebo máte účet plný.", "error");
      return null;
    }
    setSavedId(saved.id);
    void reloadRecipes();
    void historyId.current
      .then((id) => (id ? repo.linkLightenHistory(id, saved.id) : undefined))
      .then(() => reloadHistory())
      .catch((e) => console.error("Uložení se nepodařilo poznamenat do historie", e));
    toast("Uloženo do Mých receptů");
    return saved.id;
  }

  if (view === "busy") return <Skeleton label={progress ? "Hledám lehčí suroviny a počítám kalorie…" : "Čtu recept…"} />;

  if (active) {
    return (
      <LightenResultView
        key={active.key}
        result={active.result}
        servings={servings}
        off={off}
        savedId={savedId}
        saving={saving}
        error={error}
        onBack={() => window.history.back()}
        // Po uložení má recept pevný počet porcí, další změna by se do něj nepropsala → uloží se jako nový.
        onServings={(n) => {
          setServings(n);
          setSavedId(null);
        }}
        onToggle={(i) => setOff((cur) => (cur.includes(i) ? cur.filter((x) => x !== i) : [...cur, i]))}
        onSave={save}
        onCook={async () => {
          const id = await save();
          if (id) router.push(`/varit/${id}`);
        }}
        onRecalculate={recalculate}
      />
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex h-11 items-center justify-between">
        <Link href="/odlehci" aria-label="Nutrimation – odlehčit recept" className="flex min-h-11 items-center">
          <Logo size={30} />
        </Link>
        <Link href="/o-demu" className="flex min-h-11 items-center" data-testid="test-badge">
          <span className="border-line bg-surface text-muted rounded-full border px-2.5 py-1.5 text-xs font-semibold">Testovací verze</span>
        </Link>
      </div>
      <header>
        <h1 className="h1 text-[32px]">Co dnes odlehčíme?</h1>
        <p className="text-muted mt-1 text-[15px]">Jídlo zůstane, kalorie půjdou dolů.</p>
      </header>

      {error && (
        <p className="bg-danger-soft text-danger rounded-2xl p-4 text-sm font-semibold" role="alert">
          {error}
        </p>
      )}

      <LightenForm
        text={text}
        image={image}
        onText={setTyped}
        onPhoto={pickPhoto}
        onSubmit={submit}
        onQuick={(dish) => {
          setImage(null);
          setTyped(dish);
          lightenText(dish);
        }}
      />

      {summary.count > 0 && (
        <Link href="/kucharka?odlehcene=1" className="card-ink flex items-center gap-3 px-3.5 py-3" data-testid="savings-summary">
          <span className="min-w-0 flex-1">
            <span className="text-on-ink-muted block text-xs font-semibold">
              Vaše úspory · {summary.count} {plural(summary.count, "odlehčený recept", "odlehčené recepty", "odlehčených receptů")}
            </span>
            <span className="display mt-0.5 block text-xl font-bold">
              průměrně <span className="text-peach-light">−{summary.avgSaved} kcal</span> na porci
            </span>
          </span>
          <IconChevronRight width={20} height={20} strokeWidth={2.2} />
        </Link>
      )}

      <LightenHistory items={history ?? []} onOpen={openHistory} onRemove={removeHistory} />
    </div>
  );
}

/** Kostra výsledku po dobu odlehčování. */
function Skeleton({ label }: { label: string }) {
  return (
    <div className="flex flex-col gap-6 pt-2" aria-busy data-testid="lighten-progress">
      <p className="text-muted flex h-10 items-center justify-center text-[15px] font-semibold" role="status">
        {label}
      </p>
      <div className="flex animate-pulse flex-col gap-6" aria-hidden>
        <div className="flex flex-col gap-2.5">
          <div className="bg-line h-7 w-4/5 rounded-lg" />
          <div className="bg-line h-4 w-1/2 rounded-md" />
        </div>
        <div className="bg-ink flex h-[178px] flex-col justify-between rounded-3xl p-5">
          <div className="bg-ink-2 h-4 w-32 rounded-md" />
          <div className="bg-ink-2 h-12 w-40 rounded-xl" />
          <div className="bg-ink-2 h-3.5 w-full rounded-full" />
        </div>
        <div className="flex flex-col gap-2.5">
          <div className="bg-line h-6 w-32 rounded-lg" />
          <div className="card h-28" />
          <div className="card h-28" />
        </div>
      </div>
    </div>
  );
}
