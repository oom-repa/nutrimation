import { porce } from "@/lib/format";
import { MAX_SERVINGS } from "@/lib/servings";

/** Volba porcí minus / plus do nadpisu Surovin. */
export function ServingsStepper({ value, onChange }: { value: number; onChange: (n: number) => void }) {
  const btn = "h-11 w-11 rounded-full text-[22px] leading-none disabled:opacity-40";
  return (
    <div className="border-line bg-surface flex items-center gap-1 rounded-full border px-0.5" data-testid="servings-stepper">
      <button type="button" className={btn} aria-label="Méně porcí" disabled={value <= 1} onClick={() => onChange(value - 1)}>
        −
      </button>
      <span className="min-w-[62px] text-center text-[15px] font-bold" aria-live="polite">
        <span data-testid="servings-value">{value}</span> {porce(value).replace(/^\S+\s/, "")}
      </span>
      <button type="button" className={btn} aria-label="Více porcí" disabled={value >= MAX_SERVINGS} onClick={() => onChange(value + 1)}>
        +
      </button>
    </div>
  );
}
