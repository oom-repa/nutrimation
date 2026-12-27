"use client";

import { useState } from "react";
import { IconX } from "@/components/Icons";
import type { HistoryItem } from "@/lib/history";

const PREVIEW = 3;
const day = (iso: string) => new Date(iso).toLocaleDateString("cs-CZ", { day: "numeric", month: "numeric", year: "numeric" });

/** „Naposledy odlehčeno“: poslední záznamy, po rozbalení celá historie s mazáním. */
export function LightenHistory({
  items,
  onOpen,
  onRemove,
}: {
  items: HistoryItem[];
  onOpen: (id: string) => void;
  onRemove: (id: string) => void;
}) {
  const [all, setAll] = useState(false);
  if (!items.length) return null;
  return (
    <section aria-label="Naposledy odlehčeno" data-testid="lighten-history">
      <h2 className="section-label">{all ? "Celá historie" : "Naposledy odlehčeno"}</h2>
      <ul className="divide-line divide-y">
        {(all ? items : items.slice(0, PREVIEW)).map((it) => (
          <li key={it.id} className="flex items-center gap-1" data-testid="history-item">
            <button type="button" className="flex min-h-13 min-w-0 flex-1 items-center gap-3 rounded-lg py-1 text-left" onClick={() => onOpen(it.id)}>
              <span className="min-w-0 flex-1 text-[15px] leading-snug font-semibold">
                {it.title}
                {all && (
                  <span className="text-muted block text-[13px] font-normal">
                    {day(it.created_at)}
                    {it.recipe_id && " · uloženo"}
                  </span>
                )}
              </span>
              <span className="text-primary text-sm font-bold whitespace-nowrap">−{it.kcal_saved} kcal</span>
            </button>
            {all && (
              <button
                type="button"
                aria-label={`Smazat z historie: ${it.title}`}
                className="icon-btn text-muted hover:text-danger -mr-3"
                onClick={() => onRemove(it.id)}
              >
                <IconX width={18} height={18} />
              </button>
            )}
          </li>
        ))}
      </ul>
      <button type="button" className="text-primary min-h-11 text-sm font-bold underline underline-offset-2" aria-expanded={all} onClick={() => setAll(!all)}>
        {all ? "Zobrazit méně" : "Celá historie"}
      </button>
    </section>
  );
}
