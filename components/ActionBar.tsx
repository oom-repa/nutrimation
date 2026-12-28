import type { ReactNode } from "react";

/** Lišta s akcemi přilepená nad spodní okraj displeje; dokud je na stránce, AppShell schová navigaci. */
export function ActionBar({ children }: { children: ReactNode }) {
  return (
    <div
      data-actionbar
      className="border-line bg-surface fixed inset-x-0 bottom-0 z-40 border-t"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      <div className="mx-auto flex max-w-3xl gap-2 px-4 pt-3 pb-5 *:min-h-13">{children}</div>
    </div>
  );
}
