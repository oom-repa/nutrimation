"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import { IconArrowRight, IconCamera, IconClipboard } from "@/components/Icons";
import { useToast } from "@/components/Toast";
import type { EncodedImage } from "@/lib/image-resize";
import { isReady } from "@/lib/lighten-input";

const QUICK = ["Svíčková", "Guláš", "Řízek", "Bramborový salát", "Palačinky"];

const noop = () => () => {};
const canPaste = () => typeof navigator.clipboard?.readText === "function";

/** Jedno pole na název jídla, recept i odkaz, místo něj případně fotka. */
export function LightenForm({
  text,
  image,
  onText,
  onPhoto,
  onSubmit,
  onQuick,
}: {
  text: string;
  image: EncodedImage | null;
  onText: (text: string) => void;
  onPhoto: (file: File | null) => void;
  onSubmit: () => void;
  onQuick: (dish: string) => void;
}) {
  const toast = useToast();
  const fileRef = useRef<HTMLInputElement>(null);
  const areaRef = useRef<HTMLTextAreaElement>(null);
  const pasteSupported = useSyncExternalStore(noop, canPaste, () => false);

  // Pole roste s obsahem; nejmenší výšku drží CSS.
  useEffect(() => {
    const el = areaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight}px`;
  }, [text, image]);

  async function paste() {
    try {
      const clip = await navigator.clipboard.readText();
      if (clip.trim()) onText(text.trim() ? `${text}\n${clip}` : clip);
      else toast("Schránka je prázdná.");
    } catch {
      toast("Schránku se nepodařilo přečíst, vložte text podržením prstu v poli.", "error");
    }
  }

  const side = "btn-sm border-line bg-bg hover:border-primary flex items-center gap-1.5 border px-3 font-semibold";

  return (
    <>
      <form
        className="border-primary bg-surface flex flex-col gap-2.5 rounded-[20px] border-[1.5px] p-3.5 pb-3 shadow-[0_10px_24px_-14px_rgba(20,36,61,0.35)] focus-within:shadow-[0_0_0_2px_var(--primary)]"
        onSubmit={(e) => {
          e.preventDefault();
          onSubmit();
        }}
      >
        {image ? (
          <div className="flex flex-col gap-1">
            <p className="section-label text-xs">Fotka receptu</p>
            {/* eslint-disable-next-line @next/next/no-img-element -- náhled z prohlížeče (data URL) */}
            <img src={image.preview} alt="Vybraná fotka receptu" className="border-line max-h-64 w-full rounded-xl border object-contain" />
            <button
              type="button"
              className="text-primary min-h-11 self-start text-sm font-bold underline underline-offset-2"
              onClick={() => {
                if (fileRef.current) fileRef.current.value = ""; // jinak by nešla vybrat stejná fotka znovu
                onPhoto(null);
              }}
            >
              Odebrat fotku
            </button>
          </div>
        ) : (
          <label className="flex flex-col gap-2.5">
            <span className="section-label text-xs">Název jídla, recept nebo odkaz</span>
            <textarea
              ref={areaRef}
              rows={4}
              className="placeholder:text-muted max-h-[50dvh] min-h-[100px] w-full resize-none bg-transparent text-[17px] leading-[1.4] outline-none"
              placeholder="Třeba „svíčková“. Nebo sem vložte celý recept či odkaz z webu."
              value={text}
              onChange={(e) => onText(e.target.value)}
              data-testid="recipe-text"
            />
          </label>
        )}
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          className="hidden"
          aria-label="Fotka receptu"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) onPhoto(file);
          }}
          data-testid="recipe-photo"
        />
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" className={side} onClick={() => fileRef.current?.click()}>
            <IconCamera width={18} height={18} /> Fotka
          </button>
          {pasteSupported && !image && (
            <button type="button" className={side} onClick={paste}>
              <IconClipboard width={18} height={18} /> Vložit
            </button>
          )}
          <button type="submit" className="btn-primary ml-auto" disabled={!image && !isReady(text)} data-testid="lighten-button">
            Odlehčit <IconArrowRight width={18} height={18} strokeWidth={2.4} />
          </button>
        </div>
      </form>

      <section aria-label="Nebo jedním klepnutím">
        <h2 className="text-muted mb-2 text-[13px] font-semibold">Nebo jedním klepnutím</h2>
        <div className="flex flex-wrap gap-2">
          {QUICK.map((dish) => (
            <button key={dish} type="button" className="chip hover:border-primary" onClick={() => onQuick(dish)}>
              {dish}
            </button>
          ))}
        </div>
      </section>
    </>
  );
}
