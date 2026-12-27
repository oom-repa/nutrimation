import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { IconChevronLeft } from "@/components/Icons";
import { currentUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Zpracování údajů" };

/** Doplní majitel projektu (jméno nebo firma a kontaktní e-mail) před rozesláním testerům. */
const OPERATOR: { name: string; email: string } | null = null as { name: string; email: string } | null;

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="card text-[15px]">
      <h2 className="h2 mb-2">{title}</h2>
      {children}
    </section>
  );
}

export default async function PrivacyPage() {
  const user = await currentUser();
  return (
    <main className={`mx-auto flex w-full max-w-2xl flex-col gap-4 ${user ? "" : "px-5 py-8"}`}>
      <header>
        <Link href={user ? "/ucet" : "/"} className="text-primary inline-flex min-h-11 items-center gap-1 text-[15px] font-semibold">
          <IconChevronLeft width={18} height={18} /> {user ? "Zpět na účet" : "Úvodní stránka"}
        </Link>
        <h1 className="h1 mt-1">Zpracování údajů v testovacím provozu</h1>
      </header>

      <Section title="Kdo appku provozuje">
        <p>{OPERATOR ? `${OPERATOR.name}, ${OPERATOR.email}` : "Údaje o provozovateli doplňujeme. Zatím nám pište přes tlačítko Zpětná vazba."}</p>
      </Section>

      <Section title="Co ukládáme">
        <ul className="list-disc pl-5">
          <li>E-mail, jméno a heslo k účtu (heslo jen zašifrovaně) a informaci, z jakého odkazu jste přišli.</li>
          <li>Recepty, historii odlehčení, spíž a nákupní seznam.</li>
          <li>U přihlášení IP adresu a prohlížeč. Kvůli ochraně před zneužitím ještě den otisk IP adresy.</li>
          <li>Počet volání AI za den.</li>
          <li>Zpětnou vazbu, kterou pošlete.</li>
        </ul>
      </Section>

      <Section title="Kam se data posílají">
        <ul className="list-disc pl-5">
          <li>
            Recept, odkaz, fotka nebo obsah spíže jdou ke zpracování do AI společnosti Anthropic (USA). Fotku u sebe neukládáme.
          </li>
          <li>
            Ke zpětné vazbě přikládáme e-mail účtu, adresu stránky, prohlížeč, velikost okna, počet položek ve spíži a poslední chybu.
            Čte ji tým appky v soukromém repozitáři na GitHubu.
          </li>
          <li>Appka běží na službě Vercel, databáze a účty na službě Neon ve Frankfurtu, e-maily k účtu a potvrzení zpětné vazby rozesílá Cloudflare.</li>
        </ul>
      </Section>

      <Section title="S čím počítat">
        <p>
          Jde o testovací provoz: data můžeme smazat a appka může být nedostupná. Kalorie a živiny jsou odhady, ne zdravotní ani
          výživové doporučení. Alergeny si vždy ověřte sami.
        </p>
      </Section>

      <Section title="Jak data smazat">
        <p>
          Na stránce <b>Účet</b> (ikona vpravo nahoře v Receptech) smažete svá data i celý účet. Text zpětné vazby v appce zůstane bez jména a e-mailu; pokud ho chcete
          odstranit i z repozitáře týmu, napište nám přes Zpětnou vazbu.
        </p>
      </Section>
    </main>
  );
}
