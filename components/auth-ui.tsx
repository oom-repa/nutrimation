"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";
import { IconEye, IconEyeOff } from "@/components/Icons";
import { LogoMark } from "@/components/Logo";

/** Společný rámec stránek /auth/*: logo, nadpis, obsah a dole odkaz na druhou cestu. */
export function AuthFrame({ title, subtitle, children, footer }: { title: string; subtitle?: ReactNode; children?: ReactNode; footer?: ReactNode }) {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-[440px] flex-col gap-7 px-6 pt-14 pb-7">
      <header>
        <Link href="/" aria-label="Nutrimation – úvodní stránka" className="inline-flex rounded-xl">
          <LogoMark size={44} />
        </Link>
        <h1 className="h1 mt-3.5 text-[34px] leading-[1.08]">{title}</h1>
        {subtitle && <p className="text-muted mt-1.5">{subtitle}</p>}
      </header>
      {children}
      <footer className="text-muted mt-auto flex flex-col items-center">
        {footer && <p className="flex min-h-11 flex-wrap items-center justify-center gap-x-1.5 text-[15px]">{footer}</p>}
        <nav className="flex gap-5 text-[13px]">
          <Link href="/o-demu" className="flex min-h-11 items-center underline">
            O testovací verzi
          </Link>
          <Link href="/udaje" className="flex min-h-11 items-center underline">
            Zpracování údajů
          </Link>
        </nav>
      </footer>
    </main>
  );
}

/** Zvýrazněný odkaz v patičce nebo pod formulářem. */
export function AuthLink({ href, children, className = "" }: { href: string; children: ReactNode; className?: string }) {
  return (
    <Link href={href} className={`text-primary hover:text-primary-dark inline-flex min-h-11 items-center text-[15px] font-bold underline underline-offset-2 ${className}`}>
      {children}
    </Link>
  );
}

export function FormError({ children }: { children: ReactNode }) {
  if (!children) return null;
  return (
    <p className="text-danger text-sm font-semibold" role="alert">
      {children}
    </p>
  );
}

export function PasswordField({ name, label, isNew = false }: { name: string; label: string; isNew?: boolean }) {
  const [visible, setVisible] = useState(false);
  return (
    <div className="relative">
      <label>
        <span className="field-label">{label}</span>
        <input
          name={name}
          type={visible ? "text" : "password"}
          required
          minLength={isNew ? 8 : undefined}
          maxLength={128}
          autoComplete={isNew ? "new-password" : "current-password"}
          autoCapitalize="none"
          spellCheck={false}
          className="input pr-13"
        />
      </label>
      <button
        type="button"
        className="icon-btn text-muted hover:text-ink absolute right-1.5 bottom-1"
        aria-label="Zobrazit heslo"
        aria-pressed={visible}
        onClick={() => setVisible((v) => !v)}
      >
        {visible ? <IconEyeOff width={22} height={22} /> : <IconEye width={22} height={22} />}
      </button>
    </div>
  );
}
