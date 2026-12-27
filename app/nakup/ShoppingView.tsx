"use client";

import { useState, type FormEvent } from "react";
import { Empty } from "@/components/Empty";
import { FloatingBar } from "@/components/FloatingBar";
import { IconCart, IconCheck, IconCopy, IconPlus, IconX } from "@/components/Icons";
import { PageHeader } from "@/components/PageHeader";
import { useToast } from "@/components/Toast";
import { useLoad } from "@/hooks/useLoad";
import { formatAmount, plural } from "@/lib/format";
import { shoppingListText } from "@/lib/pantry-loop";
import type { ShoppingItem } from "@/lib/types";

export function ShoppingView() {
  const { data: items, loading, reload, repo } = useLoad((r) => r.listShopping());
  const [v, setV] = useState("");
  const toast = useToast();
  const list = items ?? [];
  const open = list.filter((i) => !i.checked);
  const done = list.filter((i) => i.checked);

  async function add(e: FormEvent) {
    e.preventDefault();
    if (!v.trim()) return;
    try {
      await repo.addShoppingItems([{ name: v, amount: null, unit: null }]);
      setV("");
    } catch {
      toast("Přidání se nepovedlo. Položka je moc dlouhá, nebo je seznam plný.", "error");
    }
    await reload();
  }

  async function clearAll() {
    if (!confirm("Smazat celý nákupní seznam? Nejde to vrátit.")) return;
    try {
      await repo.clearShopping();
      toast("Nákupní seznam je prázdný");
    } catch {
      toast("Smazání se nepovedlo", "error");
    }
    await reload();
  }

  /** Změna jedné nebo více položek; po chybě se seznam načte znovu, ať odpovídá skutečnosti. */
  async function change(action: () => Promise<unknown>) {
    try {
      await action();
    } catch {
      toast("Změna se nepovedla", "error");
    }
    await reload();
  }

  const group = (title: string, rows: ShoppingItem[]) => (
    <section className="flex flex-col gap-2">
      <h2 className="section-label">{title}</h2>
      <ul className="card divide-line-soft divide-y py-0 pr-1 pl-1">
        {rows.map((it) => (
          <li key={it.id} className="flex min-h-14 items-center" data-testid="shopping-item">
            <button
              type="button"
              role="checkbox"
              aria-checked={it.checked}
              aria-label={it.name}
              onClick={() => change(() => repo.setShoppingChecked(it.id, !it.checked))}
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl"
            >
              <span
                className={`flex h-[26px] w-[26px] items-center justify-center rounded-lg ${it.checked ? "bg-primary text-white" : "border-control border-2"}`}
              >
                {it.checked && <IconCheck width={16} height={16} strokeWidth={3.2} />}
              </span>
            </button>
            <span className={`min-w-0 flex-1 py-2 pl-1 leading-snug ${it.checked ? "text-muted font-medium line-through" : "font-semibold"}`}>{it.name}</span>
            {formatAmount(it) && (
              <span className={`text-muted pl-2 text-[15px] whitespace-nowrap ${it.checked ? "" : "font-semibold"}`} data-testid="shopping-amount">
                {formatAmount(it)}
              </span>
            )}
            <button
              type="button"
              aria-label={`Odebrat ${it.name}`}
              className="icon-btn text-muted hover:text-danger"
              onClick={() => change(() => repo.removeShoppingItem(it.id))}
            >
              <IconX width={16} height={16} strokeWidth={2.4} />
            </button>
          </li>
        ))}
      </ul>
    </section>
  );

  return (
    <div className={`flex flex-col gap-3.5 ${done.length ? "pb-20" : ""}`}>
      <div className="-mb-4">
        <PageHeader
          title="Nákupní seznam"
          subtitle={loading ? "Načítám…" : open.length ? `${open.length} k nákupu` : list.length ? "Vše nakoupeno" : "Nic k nákupu"}
          action={
            open.length > 0 ? (
              <button
                type="button"
                className="btn-secondary btn-sm shrink-0 gap-1.5 px-3.5"
                data-testid="copy-shopping"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(shoppingListText(list));
                    toast("Seznam je zkopírovaný, můžete ho vložit do zprávy nebo e-shopu.");
                  } catch {
                    toast("Kopírování se nepovedlo", "error");
                  }
                }}
              >
                <IconCopy width={18} height={18} /> Kopírovat
              </button>
            ) : undefined
          }
        />
      </div>

      <form onSubmit={add} className="flex gap-2">
        <input
          className="input"
          placeholder="Přidat položku"
          value={v}
          onChange={(e) => setV(e.target.value)}
          maxLength={200}
          aria-label="Nová položka"
        />
        <button className="btn-primary w-13 shrink-0 px-0" aria-label="Přidat" disabled={!v.trim()}>
          <IconPlus width={22} height={22} strokeWidth={2.6} />
        </button>
      </form>

      {loading ? (
        <p className="text-muted animate-pulse p-4 text-center">Načítám…</p>
      ) : list.length === 0 ? (
        <Empty icon={<IconCart />} title="Seznam je prázdný">
          Chybějící ingredience z navržených receptů sem skočí jedním klikem.
        </Empty>
      ) : (
        <>
          <div className="flex flex-col gap-3.5" data-testid="shopping-list">
            {open.length > 0 && group("K nákupu", open)}
            {done.length > 0 && group("Koupeno", done)}
          </div>
          <button type="button" className="btn-ghost btn-sm text-danger enabled:hover:bg-danger-soft self-center" onClick={clearAll} data-testid="clear-shopping">
            Smazat celý seznam
          </button>
        </>
      )}

      {done.length > 0 && (
        <FloatingBar>
          <div className="card-ink on-ink flex items-center gap-1 rounded-[18px] py-2.5 pr-2.5 pl-4 shadow-[0_12px_28px_-12px_rgba(20,36,61,0.6)]" data-testid="bought-panel">
            <p className="min-w-0 flex-1 text-[15px] leading-tight font-semibold">
              Koupeno {done.length} {plural(done.length, "položka", "položky", "položek")}
            </p>
            <button type="button" className="text-on-ink-muted min-h-11 rounded-xl px-2 text-sm font-semibold underline underline-offset-2 hover:text-white" onClick={() => change(() => repo.clearCheckedShopping())}>
              Jen smazat
            </button>
            <button
              type="button"
              className="btn-peach btn-sm shrink-0 px-3.5 text-[15px]"
              data-testid="move-to-pantry"
              onClick={() =>
                change(async () => {
                  const n = await repo.moveCheckedToPantry();
                  toast(`Do spíže přidáno: ${n}`);
                })
              }
            >
              Přesunout do spíže
            </button>
          </div>
        </FloatingBar>
      )}
    </div>
  );
}
