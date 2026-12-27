"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { isDemoEmail } from "@/lib/demo-account-public";
import { useRepo } from "@/lib/repo/provider";
import { IconBook, IconCart, IconFork, IconLeaf } from "./Icons";

// Hlavní je odlehčení receptu; Rychlovka a Spíž jsou pod Vařením, účet je v hlavičce Receptů.
const NAV = [
  { href: "/odlehci", label: "Odlehčit", Icon: IconLeaf, also: [] as string[] },
  { href: "/kucharka", label: "Recepty", Icon: IconBook, also: ["/ucet"] },
  { href: "/nakup", label: "Nákup", Icon: IconCart, also: [] },
  { href: "/co-uvarim", label: "Vaření", Icon: IconFork, also: ["/spiz"] },
];

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { user } = useRepo();
  // Bez přihlášení (úvodní stránka, O testovací verzi) a při vaření bez spodní navigace.
  const fullscreen = !user || pathname.startsWith("/varit/") || pathname.startsWith("/auth/");

  if (fullscreen) return <>{children}</>;

  return (
    <div className="group/shell mx-auto flex min-h-dvh w-full max-w-3xl flex-col">
      <main className="flex-1 px-5 pt-4 pb-28">
        {isDemoEmail(user.email) && (
          <p className="bg-peach-soft text-ink mb-3 rounded-2xl px-4 py-2 text-sm" data-testid="demo-banner">
            Sdílený ukázkový účet, nevkládejte nic osobního.{" "}
            <Link href="/auth/sign-up" className="font-bold underline">
              Vlastní účet si založíte zde.
            </Link>
          </p>
        )}
        {children}
      </main>
      {/* Obrazovka s vlastní přilepenou lištou (components/ActionBar) navigaci schová. */}
      <nav
        aria-label="Hlavní navigace"
        className="border-line bg-surface fixed inset-x-0 bottom-0 z-40 border-t group-has-[[data-actionbar]]/shell:hidden"
        style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
      >
        <ul className="mx-auto grid h-[71px] max-w-3xl grid-cols-4">
          {NAV.map(({ href, label, Icon, also }) => {
            const active = [href, ...also].some((h) => pathname === h || pathname.startsWith(h + "/"));
            return (
              <li key={href}>
                <Link
                  href={href}
                  aria-current={active ? "page" : undefined}
                  className={`flex h-full flex-col items-center justify-center gap-1 text-xs -outline-offset-4 ${
                    active ? "text-primary font-bold" : "text-muted hover:text-ink font-semibold"
                  }`}
                >
                  <Icon />
                  {label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  );
}
