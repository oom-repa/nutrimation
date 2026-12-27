import type { ReactNode } from "react";

export function Empty({ icon, title, children }: { icon?: ReactNode; title: string; children?: ReactNode }) {
  return (
    <div className="card flex flex-col items-center gap-2 py-10 text-center">
      {icon && <div className="bg-primary-soft text-primary mb-1 flex h-14 w-14 items-center justify-center rounded-2xl">{icon}</div>}
      <p className="h2">{title}</p>
      {children && <div className="text-muted max-w-sm text-[15px]">{children}</div>}
    </div>
  );
}
