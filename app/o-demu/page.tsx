import type { Metadata } from "next";
import Link from "next/link";
import { DemoLoginButtons } from "@/components/DemoLogin";
import { IconChevronLeft } from "@/components/Icons";
import { RegenerateDemoButton } from "@/components/RegenerateDemo";
import { currentUser } from "@/lib/auth";
import { isDemoEmail } from "@/lib/demo-account-public";

export const metadata: Metadata = { title: "O testovací verzi" };

// Stejný text je v README, sekce „Testovací verze“. Při změně upravit obojí.
const TRY = [
  "Založte si účet. Pro začátek v něm najdete pár ukázkových receptů.",
  "V „Odlehčit“ vložte do pole vlastní recept, potom zkuste odkaz z webu a fotku z kuchařky.",
  "Podívejte se na ušetřené kalorie a na to, co se vyměnilo. Uvařili byste to takhle? Výměnu, kterou nechcete, vypněte a recept přepočítejte.",
  "Recept uložte a suroviny pošlete do Nákupu.",
  "Uvařte ho, třeba krok po kroku nahlas, a po dovaření dejte palec nahoru, nebo dolů.",
];

const WORKS = [
  "Odlehčení receptu (hlavní funkce): napíšete název jídla nebo vložíte text, odkaz či fotku a AI (Claude) vrátí týž recept v lehčí verzi. Z názvu se vezme běžná receptura.",
  "Ušetřené kalorie na porci, procento úspory a pruh, který porovná novou a původní porci.",
  "Přehled výměn s dopadem na chuť, suroviny s označením vyměněných, bílkoviny, tuky, sacharidy a postup.",
  "Vypnutí výměny, kterou nechcete: úspora se přepočítá hned, suroviny a postup po klepnutí na „Přepočítat recept“ (počítá se do denního stropu AI).",
  "„Malá změna, velká proměna“: kolik by úspora udělala za rok, když jídlo uvaříte 1×, 2×, 3× nebo 5× týdně.",
  "Volba počtu porcí s přepočtem surovin, suroviny jedním klikem do nákupního seznamu, uložení do Mých receptů.",
  "Historie: posledních 30 odlehčení se pamatuje samo, i neuložená.",
  "Sdílení receptu jako textu; příjemce nepotřebuje účet.",
  "Navíc: v záložce Vaření rychlovka ze spíže a spíž, u každého receptu vaření krok po kroku nahlas.",
];

const MISSING = [
  "Kalorie a živiny jsou odhady AI, vlastní nutriční databáze zatím chybí.",
  "Některé weby automatické načtení odkazu blokují, pak pomůže vložit recept jako text.",
  "Nákupní seznam nejde odeslat do e-shopu, jen zkopírovat jako text.",
  "Veřejný odkaz na recept je zatím jen atrapa; recept jde poslat jako text.",
  "Spíž se neplní z účtenek. Placená verze a reklamy nejsou.",
  "Hlas a čtení nahlas závisí na prohlížeči (nejlépe Chrome).",
  "AI má denní strop na účet i na celou appku. Když se vyčerpá, funguje zase další den.",
];

export default async function AboutDemoPage() {
  const user = await currentUser();
  return (
    <main className={`mx-auto flex w-full max-w-2xl flex-col gap-4 ${user ? "" : "px-5 py-8"}`}>
      <header>
        <Link href={user ? "/odlehci" : "/"} className="text-primary inline-flex min-h-11 items-center gap-1 text-[15px] font-semibold">
          <IconChevronLeft width={18} height={18} /> {user ? "Zpět do appky" : "Úvodní stránka"}
        </Link>
        <h1 className="h1 mt-1">O testovací verzi</h1>
        <p className="mt-2">
          Nutrimation odlehčí jakýkoliv recept: vložíte text, odkaz nebo fotku a dostanete zdravější verzi oblíbeného jídla
          s přehledem ušetřených kalorií, nutričními hodnotami a nákupním seznamem. Navíc umí navrhnout jídlo ze spíže
          a provést vařením nahlas.
        </p>
      </header>

      <section className="bg-peach-soft rounded-[18px] p-4 text-[15px]">
        <h2 className="h2">Testovací provoz</h2>
        <p className="mt-2">
          Appka se teprve zkouší. Může být chvíli nedostupná a data můžeme kdykoliv smazat, důležité recepty si proto nechte i jinde.
          Chyby a nápady pište přes tlačítko <b>Zpětná vazba</b> na pravém okraji každé stránky. Každý účet vidí jen svá data;
          ukázkový účet je společný a každou noc se vrací do výchozího stavu.
        </p>
        <Link href="/udaje" className="mt-1 inline-flex min-h-11 items-center font-bold underline">
          Co se ukládá a kam se to posílá
        </Link>
      </section>

      <section className="card">
        <h2 className="h2">Co vyzkoušet</h2>
        <ol className="mt-2 list-decimal pl-5 text-[15px]">
          {TRY.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ol>
      </section>

      <section className="card">
        <h2 className="h2">Co funguje</h2>
        <ul className="mt-2 list-disc pl-5 text-[15px]">
          {WORKS.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
      </section>

      <section className="card">
        <h2 className="h2">Co zatím chybí</h2>
        <ul className="mt-2 list-disc pl-5 text-[15px]">
          {MISSING.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
      </section>

      {user && isDemoEmail(user.email) && (
        <section className="card flex flex-col gap-2">
          <h2 className="h2">Vrátit ukázkový účet do výchozího stavu</h2>
          <p className="text-muted text-sm">
            Smaže recepty, historii odlehčení, spíž a nákupní seznam ukázkového účtu a nahraje výchozí ukázku znovu, s daty k dnešku.
          </p>
          <RegenerateDemoButton />
        </section>
      )}

      {!user && (
        <section className="card flex flex-col gap-3">
          <Link href="/auth/sign-up" className="btn-primary">
            Založit účet
          </Link>
          <DemoLoginButtons />
        </section>
      )}
    </main>
  );
}
