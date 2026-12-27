"use client";

import { IconHeart } from "@/components/Icons";
import { useToast } from "@/components/Toast";
import { useRepo } from "@/lib/repo/provider";

/** Srdce oblíbených v seznamu receptů i v detailu. */
export function FavoriteButton({ id, favorite, onChanged }: { id: string; favorite: boolean; onChanged: () => Promise<void> }) {
  const { repo } = useRepo();
  const toast = useToast();
  return (
    <button
      type="button"
      aria-label={favorite ? "Odebrat z oblíbených" : "Přidat do oblíbených"}
      aria-pressed={favorite}
      className={`icon-btn ${favorite ? "text-primary" : "text-muted hover:text-primary"}`}
      onClick={async () => {
        try {
          await repo.setFavorite(id, !favorite);
          await onChanged();
        } catch {
          toast("Změna se nepovedla", "error");
        }
      }}
    >
      <IconHeart width={22} height={22} filled={favorite} />
    </button>
  );
}
