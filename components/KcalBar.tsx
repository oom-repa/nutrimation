/** Pruh kalorií: zelená část je odlehčená porce, broskvový zbytek ušetřené kalorie. */
export function KcalBar({
  original,
  lightened,
  size = "lg",
  tone = "ink",
}: {
  original: number;
  lightened: number;
  size?: "lg" | "sm";
  /** Podklad, na kterém pruh leží. */
  tone?: "ink" | "light";
}) {
  const pct = original > 0 ? Math.max(0, Math.min(100, (lightened / original) * 100)) : 100;
  return (
    <div
      role="img"
      aria-label={`Nově ${lightened} kcal z původních ${original} kcal na porci`}
      className={`bg-peach flex overflow-hidden rounded-full ${size === "lg" ? "h-3.5" : "h-2"}`}
    >
      <div className={`transition-[width] duration-300 ${tone === "ink" ? "bg-mint" : "bg-primary"}`} style={{ width: `${pct}%` }} />
      {size === "lg" && (
        <div className="flex-1 bg-[repeating-linear-gradient(135deg,var(--peach)_0_5px,var(--peach-dark)_5px_8px)]" />
      )}
    </div>
  );
}
