import type { ReactNode } from "react";

/** Plovoucí prvek nad spodní navigací (72 px). */
export function FloatingBar({ children }: { children: ReactNode }) {
  return (
    <div className="pointer-events-none fixed inset-x-0 z-30 px-3" style={{ bottom: "calc(84px + env(safe-area-inset-bottom))" }}>
      <div className="pointer-events-auto mx-auto max-w-3xl">{children}</div>
    </div>
  );
}
