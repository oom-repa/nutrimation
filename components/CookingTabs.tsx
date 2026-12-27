import Link from "next/link";

const TABS = [
  { href: "/co-uvarim", label: "Rychlovka" },
  { href: "/spiz", label: "Spíž" },
];

/** Přepínač dvou obrazovek pod záložkou Vaření. */
export function CookingTabs({ active }: { active: "/co-uvarim" | "/spiz" }) {
  return (
    <nav aria-label="Vaření" className="bg-surface-2 mb-4 grid grid-cols-2 gap-1 rounded-[14px] p-1">
      {TABS.map((t) => (
        <Link
          key={t.href}
          href={t.href}
          aria-current={t.href === active ? "page" : undefined}
          className={`flex h-11 items-center justify-center rounded-[10px] text-[15px] ${
            t.href === active ? "bg-surface text-ink font-bold shadow-[0_1px_3px_rgba(20,36,61,0.18)]" : "text-muted-strong font-semibold"
          }`}
        >
          {t.label}
        </Link>
      ))}
    </nav>
  );
}
