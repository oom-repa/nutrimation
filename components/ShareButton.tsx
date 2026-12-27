"use client";

import { IconShare } from "@/components/Icons";
import { useToast } from "@/components/Toast";
import { shareText, type ShareableRecipe } from "@/lib/share";

/** Ikona sdílení. Mobil: systémová nabídka sdílení (WhatsApp…). Desktop nebo prohlížeč bez ní: text do schránky. */
export function ShareButton({ recipe, disabled }: { recipe: ShareableRecipe; disabled?: boolean }) {
  const toast = useToast();

  async function share() {
    const text = shareText(recipe);
    if (typeof navigator.share === "function" && window.matchMedia("(pointer: coarse)").matches) {
      try {
        // Bez `title`: některé appky by ho přidaly k textu podruhé.
        await navigator.share({ text });
        return;
      } catch (e) {
        if (e instanceof DOMException && e.name === "AbortError") return; // uživatel nabídku zavřel
      }
    }
    try {
      await navigator.clipboard.writeText(text);
      toast("Recept je zkopírovaný, můžete ho vložit do zprávy.");
    } catch {
      toast("Sdílení se nepovedlo", "error");
    }
  }

  return (
    <button
      type="button"
      className="icon-btn hover:bg-surface-2 disabled:opacity-40"
      aria-label="Sdílet recept"
      disabled={disabled}
      onClick={share}
      data-testid="share-recipe"
    >
      <IconShare width={22} height={22} />
    </button>
  );
}
