"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Empty } from "@/components/Empty";
import { FavoriteButton } from "@/components/FavoriteButton";
import { IconBook, IconPlus, IconSearch, IconUser } from "@/components/Icons";
import { KcalBar } from "@/components/KcalBar";
import { PageHeader } from "@/components/PageHeader";
import { useLoad } from "@/hooks/useLoad";
import { plural, recipeFacts, recipeTitle } from "@/lib/format";
import { savingsSummary } from "@/lib/impact";
import type { Recipe } from "@/lib/types";

function strip(s: string) {
  return s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
}

type Filter = "all" | "lightened" | "favorite";
const FILTERS: { id: Filter; label: string; match: (r: Recipe) => boolean; testId?: string }[] = [
  { id: "all", label: "Vše", match: () => true },
  { id: "lightened", label: "Odlehčené", match: (r) => r.lightening !== null, testId: "filter-lightened" },
  { id: "favorite", label: "Oblíbené", match: (r) => r.is_favorite },
];

export function CookbookView({ initialLightened = false }: { initialLightened?: boolean }) {
  const { data: recipes, loading, reload } = useLoad((r) => r.listRecipes());
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<Filter>(initialLightened ? "lightened" : "all");

  const filtered = useMemo(() => {
    const query = strip(q.trim());
    const { match } = FILTERS.find((f) => f.id === filter)!;
    return (recipes ?? []).filter(
      (r) => match(r) && (!query || strip(r.title).includes(query) || r.ingredients.some((i) => strip(i.name).includes(query))),
    );
  }, [recipes, q, filter]);
  const summary = savingsSummary(recipes ?? []);

  return (
    <div className="flex flex-col gap-3">
      <div className="-mb-4">
        <PageHeader
          title="Moje recepty"
          action={
            <div className="flex shrink-0 items-center gap-1">
              <Link href="/ucet" className="icon-btn hover:bg-surface-2" aria-label="Účet">
                <IconUser />
              </Link>
              <Link href="/kucharka/novy" className="btn-secondary btn-sm gap-1.5 px-3.5" aria-label="Nový recept">
                <IconPlus width={16} height={16} strokeWidth={2.6} /> Nový
              </Link>
            </div>
          }
        />
      </div>

      {summary.count > 0 && (
        <dl className="card-ink grid grid-cols-3 gap-2 rounded-[18px] px-4 py-3.5">
          <Stat value={summary.count} label={plural(summary.count, "odlehčený recept", "odlehčené recepty", "odlehčených receptů")} />
          <Stat value={`−${summary.avgSaved}`} label="kcal průměrně" accent />
          <Stat value={`−${summary.bestSaved}`} label="kcal nejvíc" accent />
        </dl>
      )}

      <label className="input flex items-center gap-2.5 py-0 focus-within:border-primary focus-within:ring-primary focus-within:ring-1">
        <IconSearch width={20} height={20} className="text-muted shrink-0" />
        <input
          type="search"
          className="placeholder:text-muted h-12 min-w-0 flex-1 bg-transparent outline-none"
          placeholder="Hledat recept nebo surovinu"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          aria-label="Hledat"
        />
      </label>

      <div role="group" aria-label="Filtr" className="flex flex-wrap gap-2">
        {FILTERS.map((f) => (
          <button
            key={f.id}
            type="button"
            aria-pressed={filter === f.id}
            className={`chip ${filter === f.id ? "bg-ink border-ink text-white" : "hover:border-primary"}`}
            onClick={() => setFilter(f.id)}
            data-testid={f.testId}
          >
            {f.label}
            {recipes && ` · ${recipes.filter(f.match).length}`}
          </button>
        ))}
      </div>

      {loading ? (
        <p className="text-muted animate-pulse p-4 text-center">Načítám…</p>
      ) : filtered.length === 0 ? (
        <Empty icon={<IconBook />} title={recipes?.length ? "Nic nenalezeno" : "Zatím žádné recepty"}>
          <Link href="/odlehci" className="text-primary font-bold underline">Odlehčete</Link> svůj oblíbený recept a uložte ho, nebo{" "}
          <Link href="/kucharka/novy" className="text-primary font-bold underline">založte vlastní</Link>.
        </Empty>
      ) : (
        <ul className="flex flex-col gap-2.5" data-testid="cookbook-list">
          {filtered.map((r) => (
            <RecipeCard key={r.id} recipe={r} onChanged={reload} />
          ))}
        </ul>
      )}
    </div>
  );
}

function Stat({ value, label, accent }: { value: string | number; label: string; accent?: boolean }) {
  return (
    <div className="flex flex-col-reverse justify-end gap-0.5">
      <dt className="text-on-ink-muted text-xs font-semibold">{label}</dt>
      <dd className={`display text-2xl leading-tight font-bold ${accent ? "text-peach-light" : ""}`}>{value}</dd>
    </div>
  );
}

function RecipeCard({ recipe: r, onChanged }: { recipe: Recipe; onChanged: () => Promise<void> }) {
  const saved = r.lightening?.total_kcal_saved_per_serving ?? 0;
  const kcal = r.kcal_estimate ?? 0;
  return (
    <li className="card flex flex-col pt-1.5 pr-2 pb-3.5" data-testid="cookbook-item">
      <div className="flex items-start gap-1">
        <Link href={`/kucharka/${r.id}`} className="min-w-0 flex-1 rounded-lg pt-2">
          <h2 className="leading-tight font-bold">{recipeTitle(r)}</h2>
          <p className="text-muted mt-1 text-[13px]">{recipeFacts({ ...r, kcal: r.kcal_estimate })}</p>
        </Link>
        <FavoriteButton id={r.id} favorite={r.is_favorite} onChanged={onChanged} />
      </div>
      <div className="flex items-center gap-3 pr-1.5">
        {r.lightening ? (
          <div className="flex min-w-0 flex-1 items-center gap-2">
            <div className="flex-1">
              <KcalBar original={r.lightening.original_kcal_per_serving ?? kcal + saved} lightened={kcal} size="sm" tone="light" />
            </div>
            <span className="text-primary text-[13px] font-bold whitespace-nowrap">−{saved} kcal</span>
          </div>
        ) : (
          <Link href={`/odlehci?recept=${r.id}`} className="text-peach-text flex min-h-11 min-w-0 flex-1 items-center text-[13px] font-bold hover:underline">
            Ještě neodlehčeno · odlehčit
          </Link>
        )}
        <Link href={`/varit/${r.id}`} className="btn-sm bg-primary-soft text-primary-dark hover:bg-surface-2 flex shrink-0 items-center font-bold" aria-label={`Vařit: ${recipeTitle(r)}`}>
          Vařit
        </Link>
      </div>
    </li>
  );
}
