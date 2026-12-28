"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { IconArrowRight, IconFork, IconMic, IconRepeat, IconSpeaker, IconX } from "@/components/Icons";
import { ThumbsRating } from "@/components/Feedback";
import { UsedUpPanel } from "@/components/UsedUpPanel";
import { useLoad } from "@/hooks/useLoad";
import { useSpeechRecognition, useSpeechSynthesis, type VoiceCommand } from "@/hooks/useSpeech";
import { useCountdown } from "@/hooks/useTimer";
import { useWakeLock } from "@/hooks/useWakeLock";
import { askedThisVisit, markAsked } from "@/lib/feedback-client";
import { formatDuration, formatIngredient, humanDuration, plural, recipeTitle } from "@/lib/format";
import { scaleIngredients } from "@/lib/servings";
import { ingredientsForStep } from "@/lib/step-ingredients";
import { detectTimerSeconds } from "@/lib/timer-detect";

/** Dlouhý krok se zmenší, aby se vešel na displej bez posouvání. */
function stepSize(text: string): number {
  if (text.length <= 70) return 36;
  if (text.length <= 120) return 32;
  if (text.length <= 180) return 28;
  return 26;
}

export function CookMode({ id, servings }: { id: string; servings: number | null }) {
  const router = useRouter();
  const { data: stored, loading } = useLoad((r) => r.getRecipe(id), [id]);
  // Suroviny na počet porcí zvolený v detailu receptu.
  const recipe = useMemo(
    () => stored && servings ? { ...stored, ingredients: scaleIngredients(stored.ingredients, stored.servings, servings) } : stored,
    [stored, servings],
  );
  const [started, setStarted] = useState(false);
  const [index, setIndex] = useState(0); // 0 = přehled ingrediencí, 1..n kroky, n+1 hotovo
  const [showIngredients, setShowIngredients] = useState(false);
  const [voiceOn, setVoiceOn] = useState(true);
  const [ttsOn, setTtsOn] = useState(true);
  // „Povedlo se?“ po dovaření: nejvýš jednou za návštěvu, jde zavřít.
  const [askCooked, setAskCooked] = useState<boolean | null>(null);

  const steps = useMemo(() => recipe?.steps ?? [], [recipe]);
  const total = steps.length;
  const isOverview = index === 0;
  const isDone = index === total + 1;
  const step = !isOverview && !isDone ? steps[index - 1] : null;
  const stepTimer = step ? (step.timer_seconds ?? detectTimerSeconds(step.text)) : null;
  const stepIngredients = useMemo(
    () => (step && recipe ? ingredientsForStep(step.text, recipe.ingredients) : []),
    [step, recipe],
  );

  const { active: wakeActive, supported: wakeSupported } = useWakeLock(started);
  const tts = useSpeechSynthesis();
  const { timer, start: startTimer, cancel: cancelTimer, addSeconds } = useCountdown(() => {
    if (ttsOn) tts.speak("Časovač doběhl.");
  });

  const textForIndex = useCallback(
    (i: number) => {
      if (!recipe) return "";
      if (i === 0) {
        return `${recipeTitle(recipe)}. Budete potřebovat: ${recipe.ingredients.map(formatIngredient).join(", ")}. Řekněte další.`;
      }
      if (i === total + 1) return "Hotovo. Dobrou chuť!";
      const s = steps[i - 1];
      const t = s.timer_seconds ?? detectTimerSeconds(s.text);
      return `Krok ${i} z ${total}. ${s.text}${t ? " Můžete spustit časovač." : ""}`;
    },
    [recipe, steps, total],
  );

  const speakIndex = useCallback(
    (i: number) => {
      if (!ttsOn) return;
      tts.speak(textForIndex(i));
    },
    [tts, textForIndex, ttsOn],
  );

  const goTo = useCallback(
    (i: number) => {
      const clamped = Math.max(0, Math.min(total + 1, i));
      if (clamped === total + 1 && askCooked === null) {
        setAskCooked(!askedThisVisit("cook_done"));
        markAsked("cook_done");
      }
      setIndex(clamped);
      setShowIngredients(false);
      speakIndex(clamped);
    },
    [total, speakIndex, askCooked],
  );

  const indexRef = useRef(index);
  const stepTimerRef = useRef(stepTimer);
  useEffect(() => {
    indexRef.current = index;
    stepTimerRef.current = stepTimer;
  });

  const handleCommand = useCallback(
    (cmd: VoiceCommand) => {
      switch (cmd) {
        case "next":
          goTo(indexRef.current + 1);
          break;
        case "prev":
          goTo(indexRef.current - 1);
          break;
        case "repeat":
          speakIndex(indexRef.current);
          break;
        case "ingredients": {
          setShowIngredients(true);
          const list = recipe
            ? (indexRef.current > 0 && indexRef.current <= total
                ? ingredientsForStep(steps[indexRef.current - 1].text, recipe.ingredients)
                : recipe.ingredients
              ).map(formatIngredient)
            : [];
          if (ttsOn) tts.speak(list.length ? list.join(", ") : "Tento krok nemá žádné konkrétní ingredience.");
          break;
        }
        case "timer":
          if (stepTimerRef.current) {
            startTimer(stepTimerRef.current);
            if (ttsOn) tts.speak(`Časovač ${humanDuration(stepTimerRef.current)} spuštěn.`);
          }
          break;
        case "stop":
          tts.stop();
          router.push(`/kucharka/${id}`);
          break;
      }
    },
    [goTo, speakIndex, recipe, steps, total, tts, ttsOn, startTimer, router, id],
  );

  const rec = useSpeechRecognition({
    enabled: started && voiceOn,
    paused: tts.speaking,
    onCommand: handleCommand,
  });

  // klávesnice jako další fallback
  useEffect(() => {
    if (!started) return;
    const onKey = (e: KeyboardEvent) => {
      const target = e.target instanceof Element ? e.target : null;
      if (target?.closest("input:not([type=checkbox]), textarea, select")) return;
      if (e.key === " ") {
        if (target?.closest("button, a, input")) return; // mezerník patří zaměřenému prvku
        e.preventDefault();
        goTo(indexRef.current + 1);
      } else if (e.key === "ArrowRight") goTo(indexRef.current + 1);
      else if (e.key === "ArrowLeft") goTo(indexRef.current - 1);
      else if (e.key === "r") speakIndex(indexRef.current);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [started, goTo, speakIndex]);

  if (loading) {
    return (
      <main className="bg-ink on-ink flex min-h-dvh items-center justify-center text-white">
        <p className="animate-pulse text-xl">Načítám recept…</p>
      </main>
    );
  }
  if (!recipe) {
    return (
      <main className="bg-ink on-ink flex min-h-dvh flex-col items-center justify-center gap-4 p-6 text-center text-white">
        <p className="h1">Recept nenalezen</p>
        <Link href="/kucharka" className="btn-peach">
          Do Mých receptů
        </Link>
      </main>
    );
  }

  const title = recipeTitle(recipe);

  if (!started) {
    return (
      <main className="bg-ink on-ink flex min-h-dvh flex-col items-center justify-center gap-6 p-6 text-center text-white">
        <p className="section-label text-mint-text">Režim vaření</p>
        <h1 className="display max-w-xl text-4xl leading-tight font-extrabold">{title}</h1>
        <p className="text-on-ink-muted max-w-md text-[17px] leading-normal">
          {total} {plural(total, "krok", "kroky", "kroků")}. Appka čte kroky nahlas a poslouchá povely{" "}
          <strong className="text-white">„další“, „zpět“, „opakuj“, „suroviny“, „časovač“</strong>.
        </p>
        <div className="flex flex-col text-[15px]">
          <label className="flex min-h-11 items-center gap-3">
            <input type="checkbox" className="accent-mint h-6 w-6" checked={ttsOn} onChange={(e) => setTtsOn(e.target.checked)} />
            Číst kroky nahlas {!tts.supported && "(nepodporováno)"}
          </label>
          <label className="flex min-h-11 items-center gap-3 text-left">
            <input
              type="checkbox"
              className="accent-mint h-6 w-6"
              checked={voiceOn && rec.supported}
              disabled={!rec.supported}
              onChange={(e) => setVoiceOn(e.target.checked)}
            />
            Hlasové ovládání {!rec.supported && "(prohlížeč nepodporuje – použijte tlačítka)"}
          </label>
        </div>
        <button
          type="button"
          className="btn-peach min-h-[72px] rounded-[20px] px-12 text-xl"
          data-testid="start-cooking"
          onClick={() => {
            setStarted(true);
            // první promluva musí být z uživatelské akce (autoplay policy)
            if (ttsOn) tts.speak(textForIndex(0));
          }}
        >
          Začít vařit
        </button>
        <Link href={`/kucharka/${recipe.id}`} className="text-on-ink-muted flex min-h-11 items-center underline">
          Zpět na recept
        </Link>
      </main>
    );
  }

  const nextStep = step && index < total ? steps[index] : null;
  const shownIngredients = showIngredients && stepIngredients.length === 0 ? recipe.ingredients : stepIngredients;
  const toggle = "flex h-11 w-11 shrink-0 items-center justify-center rounded-xl disabled:opacity-40";
  const darkBtn = "flex h-[72px] items-center justify-center rounded-[20px] border-[1.5px] border-[#4b6185] text-[17px] font-bold disabled:opacity-40";

  return (
    <main className="bg-ink on-ink min-h-dvh text-white" style={{ paddingBottom: "env(safe-area-inset-bottom)" }}>
      <div className="mx-auto flex min-h-dvh max-w-3xl flex-col">
        <header className="flex h-16 items-center gap-2 px-2 pt-2">
          <button
            type="button"
            className="icon-btn"
            aria-label="Ukončit vaření"
            onClick={() => {
              tts.stop();
              router.push(`/kucharka/${recipe.id}`);
            }}
          >
            <IconX strokeWidth={2.2} />
          </button>
          <p className="text-on-ink-muted min-w-0 flex-1 truncate text-sm font-semibold">{title}</p>
          <button
            type="button"
            aria-pressed={ttsOn}
            aria-label="Čtení nahlas"
            className={`${toggle} ${ttsOn ? "bg-ink-2 text-white" : "text-on-ink-muted"}`}
            onClick={() => {
              if (ttsOn) tts.stop();
              setTtsOn((v) => !v);
            }}
          >
            <IconSpeaker width={22} height={22} />
          </button>
          <button
            type="button"
            aria-pressed={voiceOn && rec.supported}
            aria-label="Hlasové ovládání"
            disabled={!rec.supported}
            className={`${toggle} mr-2 ${voiceOn && rec.supported ? "bg-primary text-white" : "text-on-ink-muted"} ${rec.listening ? "listening" : ""}`}
            onClick={() => setVoiceOn((v) => !v)}
          >
            <IconMic width={22} height={22} />
          </button>
        </header>

        <div className="flex flex-col gap-2.5 px-6 pt-4">
          <div className="flex gap-1.5" aria-hidden>
            {steps.map((_, i) => (
              <span key={i} className={`h-1.5 flex-1 rounded-full ${i + 1 < index ? "bg-mint" : i + 1 === index ? "bg-white" : "bg-ink-3"}`} />
            ))}
          </div>
          <p className="text-mint-text text-sm font-bold tracking-[0.04em] uppercase" data-testid="step-counter">
            {isOverview ? "Suroviny" : isDone ? "Hotovo" : `Krok ${index} z ${total}`}
          </p>
        </div>

        <section className="flex flex-1 flex-col gap-6 px-6 pt-5 pb-5" aria-live="polite">
          {isOverview && (
            <>
              <h1 className="h1">Budete potřebovat</h1>
              <ul className="flex flex-wrap gap-2">
                {recipe.ingredients.map((i, idx) => (
                  <li key={idx} className="bg-ink-2 rounded-xl px-3.5 py-2.5 text-[17px] font-semibold">
                    {formatIngredient(i)}
                  </li>
                ))}
              </ul>
            </>
          )}
          {step && (
            <>
              <p
                className="display leading-[1.14] font-bold text-pretty"
                style={{ fontSize: stepSize(step.text) }}
                data-testid="step-text"
                key={index}
              >
                {step.text}
              </p>
              {shownIngredients.length > 0 && (
                <div>
                  <p className="text-on-ink-muted mb-2 text-[13px] font-semibold">
                    {stepIngredients.length > 0 ? "V tomhle kroku potřebujete" : "Suroviny receptu"}
                  </p>
                  <ul className="flex flex-wrap gap-2">
                    {shownIngredients.map((i, idx) => (
                      <li key={idx} className="bg-ink-2 rounded-xl px-3.5 py-2.5 font-semibold">
                        {formatIngredient(i)}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </>
          )}
          {isDone && (
            <div className="flex flex-col items-center pt-6 text-center">
              <span className="bg-ink-2 text-mint-text flex h-20 w-20 items-center justify-center rounded-3xl">
                <IconFork width={40} height={40} />
              </span>
              <h1 className="display mt-5 text-4xl font-extrabold">Dobrou chuť!</h1>
              {askCooked && (
                <div className="bg-ink-2 relative mt-6 w-full max-w-md rounded-[20px] p-4 pr-12 text-left" data-testid="cook-done-question">
                  <button type="button" aria-label="Zavřít otázku" className="icon-btn text-on-ink-muted absolute top-1 right-1" onClick={() => setAskCooked(false)}>
                    <IconX width={20} height={20} />
                  </button>
                  <ThumbsRating topic="cook_done" subject={recipe.title} question="Povedlo se?" dark />
                </div>
              )}
              <UsedUpPanel ingredientNames={recipe.ingredients.map((i) => i.name)} />
            </div>
          )}

          {/* Spuštěný časovač zůstává vidět i na dalších krocích. */}
          {timer ? (
            <div className="text-ink flex flex-wrap items-center gap-3 rounded-[20px] bg-white p-3.5 pl-5" role="timer" data-testid="timer">
              <p className="min-w-0 flex-1">
                <span className="text-muted block text-[13px] font-semibold">Časovač</span>
                <span
                  className={`display block text-[40px] leading-none font-extrabold tabular-nums ${timer.finished ? "text-primary" : ""}`}
                  data-testid="timer-remaining"
                >
                  {timer.finished ? "Hotovo!" : formatDuration(timer.remaining)}
                </span>
              </p>
              {!timer.finished && (
                <button type="button" className="btn-secondary px-3" onClick={() => addSeconds(60)}>
                  +1 min
                </button>
              )}
              <button type="button" className="btn-secondary px-3.5" aria-label={timer.finished ? "Zavřít časovač" : "Zrušit časovač"} onClick={cancelTimer}>
                {timer.finished ? "Zavřít" : "Zrušit"}
              </button>
            </div>
          ) : (
            stepTimer && (
              <div className="text-ink flex items-center gap-4 rounded-[20px] bg-white p-3.5 pl-5">
                <p className="min-w-0 flex-1">
                  <span className="text-muted block text-[13px] font-semibold">Časovač ke kroku</span>
                  <span className="display block text-[40px] leading-none font-extrabold tabular-nums">{formatDuration(stepTimer)}</span>
                </p>
                <button
                  type="button"
                  className="btn-primary min-h-14 rounded-2xl px-[22px] text-[17px]"
                  data-testid="start-timer"
                  aria-label={`Spustit časovač ${humanDuration(stepTimer)}`}
                  onClick={() => startTimer(stepTimer)}
                >
                  Spustit
                </button>
              </div>
            )
          )}
        </section>

        {nextStep && (
          <div className="mx-6 mb-5 flex flex-col gap-1 border-t border-[#2c4366] pt-4" data-testid="next-preview">
            <p className="text-on-ink-muted text-[13px] font-semibold">Potom</p>
            <p className="line-clamp-2 text-[17px] leading-snug text-[#dce4ef]">{nextStep.text}</p>
          </div>
        )}

        {/* stav hlasu */}
        <p className="text-on-ink-muted flex min-h-5 items-center justify-center gap-2 px-6 pb-3 text-center text-sm">
          {rec.error ? (
            <span className="text-peach-light">{rec.error}</span>
          ) : voiceOn && rec.listening ? (
            <>
              <span className="bg-mint h-2 w-2 shrink-0 rounded-full" aria-hidden />
              Poslouchám. Řekněte „další“, „zpět“ nebo „opakuj“.
            </>
          ) : tts.speaking ? (
            "Čtu…"
          ) : wakeSupported && !wakeActive ? (
            "Obrazovka může zhasnout, prohlížeč ji neumí nechat svítit."
          ) : null}
        </p>

        <nav className="bg-ink sticky bottom-0 grid grid-cols-[96px_64px_minmax(0,1fr)] gap-2.5 px-4 pt-1 pb-6" aria-label="Ovládání kroků">
          <button type="button" className={darkBtn} onClick={() => goTo(index - 1)} disabled={index === 0} data-testid="prev-step">
            Zpět
          </button>
          <button type="button" className={darkBtn} onClick={() => speakIndex(index)} aria-label="Přečíst krok znovu" disabled={!ttsOn}>
            <IconRepeat strokeWidth={2.2} />
          </button>
          {isDone ? (
            <Link href={`/kucharka/${recipe.id}`} className="btn-peach h-[72px] rounded-[20px] px-2 text-lg">
              Zpět na recept
            </Link>
          ) : (
            <button type="button" className="btn-peach h-[72px] rounded-[20px] px-2 text-xl" onClick={() => goTo(index + 1)} data-testid="next-step">
              {index === total ? (
                "Hotovo"
              ) : (
                <>
                  {isOverview ? "První krok" : "Další krok"} <IconArrowRight width={22} height={22} strokeWidth={2.6} />
                </>
              )}
            </button>
          )}
        </nav>
      </div>
    </main>
  );
}
