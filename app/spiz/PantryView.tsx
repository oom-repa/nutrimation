"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { CookingTabs } from "@/components/CookingTabs";
import { Empty } from "@/components/Empty";
import { FloatingBar } from "@/components/FloatingBar";
import { IconArrowRight, IconCheck, IconFridge, IconPlus, IconX } from "@/components/Icons";
import { PageHeader } from "@/components/PageHeader";
import { useToast } from "@/components/Toast";
import { useLoad } from "@/hooks/useLoad";
import { catalog, defaultStaples, normalizeName } from "@/lib/catalog";
import { plural } from "@/lib/format";
import type { CatalogItem, PantryItem } from "@/lib/types";
import { IngredientInput } from "@/components/IngredientInput";

export function PantryView() {
  const toast = useToast();
  const { data, loading, error, reload, repo } = useLoad(async (r) => {
    await r.ensureDefaultStaples();
    return { pantry: await r.listPantry() };
  });
  const [staplesOpen, setStaplesOpen] = useState(false);

  const pantry = useMemo(() => data?.pantry ?? [], [data]);
  const items = useMemo(() => pantry.filter((p) => !p.is_staple), [pantry]);
  const staples = useMemo(() => pantry.filter((p) => p.is_staple), [pantry]);

  const staplesCatalog = useMemo<CatalogItem[]>(() => {
    const names = new Set(catalog.filter((c) => c.is_staple_default).map((c) => c.name));
    defaultStaples.forEach((s) => names.add(s));
    staples.forEach((s) => names.add(s.name));
    return [...names].map(
      (n) => catalog.find((c) => c.name === n) ?? { name: n, category: "Základní", is_staple_default: true },
    );
  }, [staples]);

  async function add(name: string) {
    const norm = normalizeName(name);
    if (!norm) return;
    if (pantry.some((p) => normalizeName(p.name) === norm)) {
      toast(`„${norm}“ už ve spíži máte.`);
      return;
    }
    try {
      await repo.addPantryItem(norm, false);
      await reload();
    } catch {
      toast("Přidání se nepovedlo", "error");
    }
  }

  async function remove(item: PantryItem) {
    try {
      await repo.removePantryItem(item.id);
    } catch {
      toast("Odebrání se nepovedlo", "error");
    }
    await reload();
  }

  async function toggleStaple(name: string, on: boolean) {
    const existing = pantry.find((p) => normalizeName(p.name) === normalizeName(name));
    try {
      if (on) await repo.addPantryItem(name, true);
      else if (existing) await repo.removePantryItem(existing.id);
    } catch {
      toast("Změna se nepovedla", "error");
    }
    await reload();
  }

  const grouped = useMemo(() => {
    const byCat = new Map<string, PantryItem[]>();
    for (const it of items) {
      const cat = catalog.find((c) => c.name === it.name)?.category ?? "Ostatní";
      byCat.set(cat, [...(byCat.get(cat) ?? []), it]);
    }
    return [...byCat.entries()].sort((a, b) => a[0].localeCompare(b[0], "cs"));
  }, [items]);

  return (
    <div className="flex flex-col gap-4 pb-20">
      <div className="-mb-4">
        <CookingTabs active="/spiz" />
        <PageHeader
          title="Spíž"
          subtitle={
            items.length
              ? `${items.length} ${plural(items.length, "surovina", "suroviny", "surovin")} · z nich navrhneme, co uvařit`
              : "Zadejte, co máte doma, a navrhneme, co uvařit."
          }
        />
      </div>

      <IngredientInput catalog={catalog} exclude={pantry.map((p) => p.name)} onAdd={add} />

      {error && (
        <p className="text-danger text-sm font-semibold" role="alert">
          {error}
        </p>
      )}

      {loading ? (
        <p className="text-muted animate-pulse p-4 text-center">Načítám spíž…</p>
      ) : items.length === 0 ? (
        <Empty icon={<IconFridge />} title="Spíž je prázdná">
          Přidejte pár surovin nahoře – třeba <em>cibule</em>, <em>vejce</em>, <em>rýže</em>.
        </Empty>
      ) : (
        <section aria-label="Suroviny ve spíži" className="flex flex-col gap-4">
          {grouped.map(([cat, list]) => (
            <div key={cat} className="flex flex-col gap-2">
              <h2 className="section-label">{cat}</h2>
              <ul className="flex flex-wrap gap-2">
                {list.map((it) => (
                  <li key={it.id} className="chip animate-pop gap-0 pr-0 text-[15px]" data-testid="pantry-item">
                    {it.name}
                    <button
                      type="button"
                      aria-label={`Odebrat ${it.name}`}
                      onClick={() => remove(it)}
                      className="text-muted hover:text-danger flex h-11 w-11 items-center justify-center rounded-full"
                    >
                      <IconX width={14} height={14} strokeWidth={2.6} />
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </section>
      )}

      <section className="card flex flex-col gap-2.5 py-3.5" aria-label="Základní potraviny">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="font-bold">Základní potraviny</h2>
            <p className="text-muted mt-0.5 text-[13px]">Počítáme s nimi vždy, nemusíte je zadávat.</p>
          </div>
          <button type="button" className="btn-secondary btn-sm shrink-0 px-3" onClick={() => setStaplesOpen((o) => !o)} aria-expanded={staplesOpen}>
            {staplesOpen ? "Hotovo" : "Upravit"}
          </button>
        </div>
        {staplesOpen ? (
          <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {staplesCatalog.map((c) => {
              const on = staples.some((s) => normalizeName(s.name) === normalizeName(c.name));
              return (
                <li key={c.name}>
                  <label
                    className={`has-[:focus-visible]:outline-primary flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border px-3 text-sm font-semibold has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 ${
                      on ? "border-primary bg-primary-soft text-primary-dark" : "border-line"
                    }`}
                  >
                    <input type="checkbox" className="sr-only" checked={on} onChange={(e) => toggleStaple(c.name, e.target.checked)} />
                    <span
                      className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md ${on ? "bg-primary text-white" : "border-control border-2"}`}
                      aria-hidden
                    >
                      {on && <IconCheck width={14} height={14} strokeWidth={3} />}
                    </span>
                    {c.name}
                  </label>
                </li>
              );
            })}
            <li className="col-span-full">
              <StapleAdder onAdd={(n) => toggleStaple(n, true)} />
            </li>
          </ul>
        ) : (
          staples.length > 0 && (
            <ul className="flex flex-wrap gap-1.5">
              {staples.map((s) => (
                <li key={s.id} className="bg-primary-soft text-primary-dark flex h-[34px] items-center rounded-full px-3 text-sm font-semibold">
                  {s.name}
                </li>
              ))}
            </ul>
          )
        )}
      </section>

      <FloatingBar>
        <Link href="/co-uvarim" className="btn-primary min-h-14 w-full rounded-2xl text-[17px] shadow-[0_12px_28px_-12px_rgba(15,76,55,0.7)]">
          Co z toho uvařit? <IconArrowRight width={18} height={18} strokeWidth={2.4} />
        </Link>
      </FloatingBar>
    </div>
  );
}

function StapleAdder({ onAdd }: { onAdd: (name: string) => void }) {
  const [v, setV] = useState("");
  return (
    <form
      className="flex gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        if (v.trim()) {
          onAdd(v.trim());
          setV("");
        }
      }}
    >
      <input
        className="input min-h-11 py-2"
        placeholder="Další základní potravina"
        value={v}
        onChange={(e) => setV(e.target.value)}
        aria-label="Přidat základní potravinu"
      />
      <button className="btn-secondary btn-sm w-11 shrink-0 px-0" aria-label="Přidat">
        <IconPlus width={18} height={18} />
      </button>
    </form>
  );
}
