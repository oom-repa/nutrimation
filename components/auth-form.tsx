"use client";

import Link from "next/link";
import { useState } from "react";
import { DemoLoginButtons } from "@/components/DemoLogin";
import { ResendVerification, verifiedUrl } from "@/components/ResendVerification";
import { AuthFrame, AuthLink, FormError, PasswordField } from "@/components/auth-ui";
import { authClient } from "@/lib/auth-client";
import { authErrorCode, authErrorText } from "@/lib/auth-errors";

/** `notice` = hláška nad formulářem (e-mail potvrzený, heslo změněné). */
export function AuthForm({ mode, notice, noticeIsError = false }: { mode: "sign-in" | "sign-up"; notice?: string; noticeIsError?: boolean }) {
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  /** E-mail, který čeká na potvrzení. */
  const [waiting, setWaiting] = useState<{ email: string; justSent: boolean } | null>(null);
  const signUp = mode === "sign-up";

  // onSubmit místo `action`: React po akci formulář vyprázdní a po špatném hesle by zmizel i e-mail.
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setPending(true);
    setError("");
    const email = String(form.get("email")).trim();
    const password = String(form.get("password"));
    try {
      // @neon/auth při chybě (např. špatné heslo) výjimku vyhazuje, jindy ji vrací v `error`.
      if (signUp) {
        const { data, error } = await authClient.signUp.email({ email, password, name: String(form.get("name")), callbackURL: verifiedUrl() });
        if (error) throw error;
        // Bez tokenu účet čeká na potvrzení e-mailu.
        if (!data?.token) {
          setWaiting({ email, justSent: true });
          setPending(false);
          return;
        }
      } else {
        const { error } = await authClient.signIn.email({ email, password });
        if (error) throw error;
      }
      window.location.replace("/");
    } catch (e) {
      if (authErrorCode(e) === "EMAIL_NOT_VERIFIED") setWaiting({ email, justSent: false });
      else setError(authErrorText(e));
      setPending(false);
    }
  }

  if (waiting) {
    return (
      <AuthFrame title={waiting.justSent ? "Poslali jsme vám e-mail" : "Potvrďte svůj e-mail"}>
        <section className="flex flex-col gap-4" data-testid="verify-email">
          <p>
            {waiting.justSent ? "Klikněte na odkaz ve zprávě pro" : "Účet začne fungovat po kliknutí na odkaz ve zprávě pro"} <b className="break-all">{waiting.email}</b>.
          </p>
          <p className="text-muted text-[15px]">Nic nepřišlo? Podívejte se do spamu. Pokud už účet máte, zpráva nepřijde a stačí se přihlásit.</p>
          <ResendVerification email={waiting.email} />
          <Link
            href="/auth/sign-in"
            className="text-primary flex min-h-11 items-center self-center text-[15px] font-bold underline underline-offset-2"
            onClick={() => setWaiting(null)}
          >
            Zpět na přihlášení
          </Link>
        </section>
      </AuthFrame>
    );
  }

  return (
    <AuthFrame
      title={signUp ? "Založit účet" : "Vítejte zpět"}
      subtitle={signUp ? "Vložte recept a uvidíte výsledek během chvilky." : "Vaše recepty a úspory čekají."}
      footer={
        signUp ? (
          <>
            Už účet máte? <AuthLink href="/auth/sign-in">Přihlaste se</AuthLink>
          </>
        ) : (
          <>
            Ještě nemáte účet? <AuthLink href="/auth/sign-up">Založit účet</AuthLink>
          </>
        )
      }
    >
      {notice && (
        <p
          className={`rounded-2xl p-4 text-sm font-semibold ${noticeIsError ? "bg-danger-soft text-danger" : "bg-primary-soft text-primary-dark"}`}
          role={noticeIsError ? "alert" : "status"}
        >
          {notice}
        </p>
      )}
      <form onSubmit={submit} className="flex flex-col gap-4">
        {signUp && (
          <label>
            <span className="field-label">Jméno</span>
            <input name="name" required maxLength={100} autoComplete="name" className="input" />
          </label>
        )}
        <label>
          <span className="field-label">E-mail</span>
          {/* Při přihlášení type=text: projde i jméno ukázkového účtu. */}
          <input
            name="email"
            type={signUp ? "email" : "text"}
            inputMode="email"
            required
            autoComplete={signUp ? "email" : "username"}
            autoCapitalize="none"
            className="input"
          />
        </label>
        <PasswordField name="password" label={signUp ? "Heslo (aspoň 8 znaků)" : "Heslo"} isNew={signUp} />
        <FormError>{error}</FormError>
        {signUp && (
          <p className="text-muted text-[13px]">
            Založením účtu souhlasíte s podmínkami testovacího provozu a se{" "}
            <Link href="/udaje" className="underline">
              zpracováním údajů
            </Link>
            .
          </p>
        )}
        <button disabled={pending} className="btn-primary mt-1 min-h-14 rounded-2xl text-[17px]">
          {pending ? "Moment…" : signUp ? "Založit účet" : "Přihlásit se"}
        </button>
        {!signUp && (
          <AuthLink href="/auth/forgot-password" className="self-center font-semibold">
            Zapomněli jste heslo?
          </AuthLink>
        )}
      </form>
      {!signUp && (
        <>
          <p className="text-muted before:bg-line after:bg-line flex items-center gap-3 text-[13px] font-semibold before:h-px before:flex-1 after:h-px after:flex-1">nebo</p>
          <section className="card flex flex-col gap-3" aria-label="Ukázkový účet">
            <div>
              <h2 className="font-bold">Jen se podívat</h2>
              <p className="text-muted mt-0.5 text-sm">Sdílený ukázkový účet s hotovými recepty. Nevkládejte do něj nic osobního.</p>
            </div>
            <DemoLoginButtons />
          </section>
        </>
      )}
    </AuthFrame>
  );
}
