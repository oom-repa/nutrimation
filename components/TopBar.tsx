import type { ReactNode } from "react";
import { IconChevronLeft } from "./Icons";

/** Horní řádek obrazovky receptu: šipka zpět, popisek a akce vpravo. */
export function TopBar({ label, onBack, children }: { label: string; onBack: () => void; children?: ReactNode }) {
  return (
    <div className="-mx-3 -mt-2 flex h-14 items-center justify-between">
      <button type="button" className="icon-btn hover:bg-surface-2" aria-label="Zpět" onClick={onBack} data-testid="back">
        <IconChevronLeft />
      </button>
      <span className="text-muted text-sm font-semibold">{label}</span>
      <div className="flex min-w-11 justify-end">{children}</div>
    </div>
  );
}
