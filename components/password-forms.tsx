"use client";

import { useState } from "react";
import { AuthFrame, AuthLink, FormError, PasswordField } from "@/components/auth-ui";
import { authClient } from "@/lib/auth-client";
import { authErrorText } from "@/lib/auth-errors";

/** Zapomenuté heslo: pošle odkaz. Schválně neprozradí, jestli účet existuje. */
export function ForgotPasswordForm() {
  const [sentTo, setSentTo] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const email = String(new FormData(event.currentTarget).get("email")).trim();
    setPending(true);
    setError("");
    try {
      const { error } = await authClient.requestPasswordReset({ email, redirectTo: `${window.location.origin}/auth/reset-password` });
      if (error) throw error;
      setSentTo(email);
    } catch (e) {
      setError(authErrorText(e));
    }
    setPending(false);
  }

  const back = <AuthLink href="/auth/sign-in">Zpět na přihlášení</AuthLink>;

  if (sentTo) {
    return (
      <AuthFrame title="Podívejte se do e-mailu" footer={back}>
        <p role="status">
          Pokud k adrese <b className="break-all">{sentTo}</b> patří účet, poslali jsme na ni odkaz pro nové heslo. Platí jednu hodinu.
        </p>
      </AuthFrame>
    );
  }

  return (
    <AuthFrame title="Zapomenuté heslo" subtitle="Pošleme vám odkaz, přes který si nastavíte nové." footer={back}>
      <form onSubmit={submit} className="flex flex-col gap-4">
        <label>
          <span className="field-label">E-mail</span>
          <input name="email" type="email" required autoComplete="email" className="input" />
        </label>
        <FormError>{error}</FormError>
        <button disabled={pending} className="btn-primary min-h-14 rounded-2xl text-[17px]">
          {pending ? "Posílám…" : "Poslat odkaz"}
        </button>
      </form>
    </AuthFrame>
  );
}

/** Nové heslo z odkazu v e-mailu; bez platného tokenu nabídne nový odkaz. */
export function ResetPasswordForm({ token }: { token: string | null }) {
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const newPassword = String(form.get("password"));
    if (newPassword !== String(form.get("again"))) {
      setError("Hesla se neshodují.");
      return;
    }
    setPending(true);
    setError("");
    try {
      const { error } = await authClient.resetPassword({ newPassword, token: token! });
      if (error) throw error;
      window.location.replace("/auth/sign-in?heslo=1");
    } catch (e) {
      setError(authErrorText(e));
      setPending(false);
    }
  }

  const again = <AuthLink href="/auth/forgot-password">Poslat nový odkaz</AuthLink>;

  if (!token) return <AuthFrame title="Odkaz už neplatí" subtitle={<span role="alert">Odkaz platí jednu hodinu a jde použít jen jednou.</span>} footer={again} />;

  return (
    <AuthFrame title="Nové heslo" footer={again}>
      <form onSubmit={submit} className="flex flex-col gap-4">
        <PasswordField name="password" label="Nové heslo (aspoň 8 znaků)" isNew />
        <PasswordField name="again" label="Nové heslo znovu" isNew />
        <FormError>{error}</FormError>
        <button disabled={pending} className="btn-primary min-h-14 rounded-2xl text-[17px]">
          {pending ? "Ukládám…" : "Uložit heslo"}
        </button>
      </form>
    </AuthFrame>
  );
}
