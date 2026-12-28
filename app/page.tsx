import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { DemoLoginButtons } from "@/components/DemoLogin";
import { FeedbackLink } from "@/components/Feedback";
import { IconArrowRight, IconCart, IconFridge, IconSpeaker } from "@/components/Icons";
import { DemoPicker, type DemoDish } from "@/components/landing/DemoPicker";
import { LogoMark } from "@/components/Logo";
import { currentUser } from "@/lib/auth";
import { DEMO_HISTORY } from "@/lib/demo-seed";

export const metadata: Metadata = { title: { absolute: "Nutrimation – odlehčené recepty" } };

// Veřejná úvodní stránka; přihlášeného rovnou pošle na odlehčení receptu.
export default async function Home() {
  if (await currentUser()) redirect("/odlehci");
  return <Landing />;
}

const DISHES: DemoDish[] = [
  { short: "Kuřecí penne", find: "penne", title: "Stejné penne, lehčí omáčka" },
  { short: "Řízek", find: "řízek" },
  { short: "Guláš", find: "guláš" },
  { short: "Palačinky", find: "palačinky" },
].flatMap(({ short, find, title }) => {
  const result = DEMO_HISTORY.find((h) => h.result.title.includes(find))?.result;
  if (!result) return [];
  return [
    {
      short,
      from: result.original_title,
      title: title ?? result.title,
      original: result.original.kcal_per_serving,
      lightened: result.lightened.kcal_per_serving,
      swaps: result.substitutions.map((s) => ({ from: s.original, to: s.replacement, kcal: s.kcal_saved_per_serving })),
    },
  ];
});

const STEPS = [
  { title: "Vložte recept", text: "Název jídla, text, odkaz z webu nebo fotka z kuchařky. V jakékoliv podobě." },
  { title: "AI najde lehčí suroviny", text: "Vymění jen to, co má smysl, upraví postup a u každé výměny řekne, co udělá s chutí." },
  { title: "Uvařte lehčí verzi", text: "Dostanete ušetřené kalorie, nutriční hodnoty a nákupní seznam na jedno klepnutí." },
];

const COMPARE = [
  ["Kdy pomáhá", "Až po jídle", "Před vařením"],
  ["Oblíbená jídla", "Musíte je měnit sami", "Zůstávají, mění se jen suroviny"],
  ["Co dostanete", "Součet kalorií", "Lehčí recept, úsporu a nákupní seznam"],
];

const EXTRAS = [
  { Icon: IconFridge, title: "Rychlovka ze spíže", text: "Řekněte, co máte doma, a dostanete pár receptů, které z toho uvaříte." },
  { Icon: IconSpeaker, title: "Vaření nahlas", text: "Appka čte kroky a na „další“ se posune. Ruce od těsta nechte na těstě." },
  { Icon: IconCart, title: "Nákupní seznam", text: "Suroviny lehčí verze pošlete do seznamu jedním klepnutím." },
];

const WRAP = "mx-auto max-w-[1120px] px-6";
const HALVES = "grid grid-cols-[repeat(auto-fit,minmax(min(440px,100%),1fr))] items-center";
const THIRDS = "grid grid-cols-[repeat(auto-fit,minmax(min(280px,100%),1fr))]";

function H2({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <h2 className={`display text-[clamp(28px,3.4vw,40px)] leading-[1.1] font-extrabold ${className}`}>{children}</h2>;
}

function BigNumber({ value, label }: { value: string; label: string }) {
  return (
    <p>
      <span className="display text-primary-dark block text-[clamp(32px,3.8vw,48px)] leading-none font-extrabold whitespace-nowrap">{value}</span>
      <span className="font-semibold">{label}</span>
    </p>
  );
}

function Landing() {
  return (
    <div className="text-[17px] leading-normal">
      <header className="border-line bg-bg sticky top-0 z-20 border-b">
        <div className={`${WRAP} flex items-center justify-between gap-3 py-2.5 max-[400px]:px-4`}>
          <p className="flex items-center gap-2.5">
            <LogoMark size={34} />
            <span className="display text-[22px] font-bold max-[560px]:sr-only">Nutrimation</span>
            <span className="border-line bg-surface text-muted rounded-full border px-2.5 py-1 text-xs font-semibold max-[560px]:hidden">Testovací verze</span>
          </p>
          <nav aria-label="Účet" className="flex items-center gap-2">
            <Link href="/auth/sign-in" className="hover:text-primary flex min-h-11 items-center px-3.5 text-[15px] font-bold max-[400px]:px-2">
              Přihlásit se
            </Link>
            <Link href="/auth/sign-up" className="btn-primary btn-sm px-[18px] text-[15px]">
              Založit účet
            </Link>
          </nav>
        </div>
      </header>

      <main>
        <section className={`${WRAP} ${HALVES} gap-12 pt-10 pb-18`}>
          <div className="flex min-w-0 flex-col gap-5">
            <h1 className="display text-[clamp(40px,5.4vw,68px)] leading-[1.02] font-extrabold tracking-[-0.03em] text-balance">
              Vaše oblíbené jídlo. Jen lehčí.
            </h1>
            <p className="text-muted-strong max-w-[30em] text-[19px]">
              Vložte recept, odkaz nebo fotku. Nutrimation vymění pár surovin, zachová chuť a ukáže, kolik kalorií ušetříte. Bez
              diet a bez počítání.
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <Link href="/auth/sign-up" className="btn-primary min-h-14 rounded-2xl px-[26px] text-lg">
                Odlehčit můj recept
              </Link>
              <DemoLoginButtons
                label="Jen se podívat na ukázkový účet"
                className="text-primary hover:text-primary-dark min-h-14 px-3 text-left text-base font-bold underline underline-offset-2 disabled:opacity-50"
              />
            </div>
            <p className="text-muted text-sm">
              Appka je v testování s prvními uživateli. Vložte vlastní recept a napište nám, co nefunguje.
            </p>
          </div>
          <DemoPicker dishes={DISHES} />
        </section>

        <section className="border-line bg-surface border-y">
          <div className={`${WRAP} flex flex-col gap-8 py-16`}>
            <H2>Tři kroky, žádné počítání</H2>
            <ol className={`${THIRDS} gap-8`}>
              {STEPS.map((s, i) => (
                <li key={s.title} className="flex flex-col gap-2">
                  <span className="display text-peach-dark text-[44px] leading-none font-extrabold" aria-hidden>
                    {i + 1}
                  </span>
                  <h3 className="text-xl font-bold">{s.title}</h3>
                  <p className="text-muted-strong">{s.text}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className={`${WRAP} ${HALVES} gap-12 py-18`}>
          <div className="flex min-w-0 flex-col gap-4">
            <H2>Pomáhá před vařením, ne až po jídle</H2>
            <p className="text-muted-strong max-w-[30em]">
              Kalorický deník vám řekne, co jste snědli. Nutrimation změní recept dřív, než zapnete plotnu.
            </p>
          </div>
          <div className="border-line bg-surface min-w-0 overflow-x-auto rounded-[20px] border" role="region" aria-label="Srovnání s kalorickými deníky" tabIndex={0}>
            <table className="w-full min-w-[440px] border-separate border-spacing-0 text-left text-base [&_tr:not(:last-child)>*]:border-b [&_td]:border-line [&_td]:p-4 [&_th]:border-line [&_th]:p-4">
              <thead className="[&_tr>*]:border-b">
                <tr>
                  <td className="w-[26%]" />
                  <th scope="col" className="text-muted w-[34%] font-bold">
                    Kalorické deníky
                  </th>
                  <th scope="col" className="bg-primary-soft text-primary-dark w-[40%] font-bold">
                    Nutrimation
                  </th>
                </tr>
              </thead>
              <tbody>
                {COMPARE.map(([what, diary, us]) => (
                  <tr key={what}>
                    <th scope="row" className="text-muted font-semibold">
                      {what}
                    </th>
                    <td>{diary}</td>
                    <td className="bg-primary-soft font-bold">{us}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="bg-primary-soft">
          <div className={`${WRAP} ${HALVES} gap-8 py-16`}>
            <div className="flex flex-col gap-3">
              <H2 className="text-primary-dark">Malá změna, velká proměna</H2>
              <p className="max-w-[30em]">Jedna lehčí večeře nic nezmění. Stejná úspora den co den už ano.</p>
              <p className="text-muted-strong text-sm">Orientační hodnota, ne lékařské doporučení.</p>
            </div>
            <div className="flex flex-wrap items-center gap-x-7 gap-y-5">
              <BigNumber value="−300 kcal" label="denně" />
              <IconArrowRight width={32} height={32} strokeWidth={2.2} className="text-primary-dark" />
              <BigNumber value="asi 10 kg" label="za rok" />
            </div>
          </div>
        </section>

        <section className={`${WRAP} flex flex-col gap-8 py-18`}>
          <H2>A když už vaříte</H2>
          <ul className={`${THIRDS} gap-4`}>
            {EXTRAS.map(({ Icon, title, text }) => (
              <li key={title} className="card flex flex-col gap-2.5 rounded-[20px] p-6">
                <Icon width={28} height={28} className="text-primary" />
                <h3 className="text-xl font-bold">{title}</h3>
                <p className="text-muted-strong">{text}</p>
              </li>
            ))}
          </ul>
        </section>

        <section className={`${WRAP} pb-18`}>
          <div className="bg-ink on-ink flex flex-wrap items-center justify-between gap-6 rounded-[28px] p-[clamp(28px,5vw,56px)] text-white">
            <div className="flex flex-[1_1_360px] flex-col gap-2 max-[560px]:flex-auto">
              <H2>Který recept odlehčíme jako první?</H2>
              <p className="text-on-ink-muted">Založte si účet, vložte recept a uvidíte výsledek během chvilky.</p>
            </div>
            <Link href="/auth/sign-up" className="btn-peach min-h-14 rounded-2xl px-[26px] text-lg">
              Odlehčit můj recept
            </Link>
          </div>
        </section>
      </main>

      <footer className={`${WRAP} text-primary flex flex-wrap gap-x-6 gap-y-2 pb-10 text-[15px] [&>*]:flex [&>*]:min-h-11 [&>*]:items-center [&>*]:underline [&>*]:underline-offset-2`}>
        <Link href="/o-demu">O testovací verzi</Link>
        <Link href="/udaje">Zpracování údajů</Link>
        <FeedbackLink />
      </footer>
    </div>
  );
}
