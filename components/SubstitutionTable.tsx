import { IconArrowRight } from "@/components/Icons";
import { TASTE_LABELS } from "@/lib/swaps";
import type { Substitution } from "@/lib/types";

/** Výměny surovin jako karty; s `onToggle` má každá přepínač (`off` = pořadí vypnutých). */
export function SubstitutionTable({
  rows,
  off = [],
  disabled,
  onToggle,
}: {
  rows: Substitution[];
  off?: number[];
  disabled?: boolean;
  onToggle?: (index: number) => void;
}) {
  if (rows.length === 0) return <p className="text-muted text-[15px]">Žádné náhrady – recept je už lehký.</p>;
  return (
    <ul className="flex flex-col gap-2.5" data-testid="substitution-table">
      {rows.map((s, i) => {
        const on = !off.includes(i);
        return (
          <li key={i} className="card flex gap-3 py-3.5 pr-3.5">
            <div className={`flex min-w-0 flex-1 flex-col gap-1.5 ${on ? "" : "opacity-60"}`}>
              <s className="text-muted text-sm">{s.original}</s>
              <p className="flex items-center gap-2 text-[17px] leading-tight font-bold">
                <IconArrowRight width={16} height={16} strokeWidth={2.6} className="text-primary shrink-0" />
                {s.replacement}
              </p>
              {s.note && <p className="text-muted text-sm leading-snug">{s.note}</p>}
              <p className="flex flex-wrap gap-1.5 pt-0.5 text-[13px]">
                <span className="bg-primary-soft text-primary-dark rounded-full px-2.5 py-1 font-bold">−{s.kcal_saved_per_serving} kcal</span>
                {s.taste_impact && (
                  <span className="bg-peach-soft text-peach-text rounded-full px-2.5 py-1 font-semibold">{TASTE_LABELS[s.taste_impact]}</span>
                )}
              </p>
            </div>
            {onToggle && (
              <button
                type="button"
                role="switch"
                aria-checked={on}
                aria-label={`Použít výměnu: ${s.replacement}`}
                disabled={disabled}
                onClick={() => onToggle(i)}
                className="flex h-11 w-[52px] shrink-0 items-start rounded-xl py-1.5 disabled:opacity-50"
                data-testid="swap-toggle"
              >
                <span className={`relative block h-[30px] w-[52px] rounded-full transition-colors ${on ? "bg-primary" : "bg-control"}`}>
                  <span
                    className={`absolute top-[3px] h-6 w-6 rounded-full bg-white shadow-[0_1px_3px_rgba(20,36,61,0.35)] transition-[left] ${
                      on ? "left-[25px]" : "left-[3px]"
                    }`}
                  />
                </span>
              </button>
            )}
          </li>
        );
      })}
    </ul>
  );
}
