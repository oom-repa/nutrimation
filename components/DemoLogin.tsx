"use client";

import { useState } from "react";
import { authClient } from "@/lib/auth-client";
import { DEMO_ACCOUNTS, DEMO_PASSWORD_INPUT } from "@/lib/demo-account-public";

/** „Jen se podívat“: jedno kliknutí přihlásí do sdíleného ukázkového účtu (bez psaní hesla). */
export function DemoLoginButtons({ label = "Otevřít ukázkový účet", className = "btn-secondary border-ink w-full" }: { label?: string; className?: string }) {
  const [pending, setPending] = useState<string | null>(null);
  const [error, setError] = useState("");

  async function signIn(login: string) {
    setPending(login);
    setError("");
    try {
      const { error } = await authClient.signIn.email({ email: login, password: DEMO_PASSWORD_INPUT });
      if (error) throw error;
      window.location.replace("/odlehci");
    } catch {
      setError("Ukázku se teď nepodařilo otevřít, zkuste to prosím znovu.");
      setPending(null);
    }
  }

  return (
    <div className="flex flex-col gap-2" data-testid="demo-login">
      {DEMO_ACCOUNTS.map((a) => (
        <button key={a.login} type="button" className={className} disabled={pending !== null} onClick={() => signIn(a.login)}>
          {pending === a.login ? "Otevírám ukázku…" : label}
        </button>
      ))}
      {error && (
        <p className="text-danger text-sm font-semibold" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
