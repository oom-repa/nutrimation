"use client";

import { useMemo, useState } from "react";
import { useLoad } from "@/hooks/useLoad";
import { pantryItemsUsedBy } from "@/lib/pantry-loop";

/** Po dovaření: „Co došlo?“ – suroviny ze spíže, které recept použil; zaškrtnuté se ze spíže odeberou. */
export function UsedUpPanel({ ingredientNames }: { ingredientNames: string[] }) {
  const { data: pantry, repo } = useLoad((r) => r.listPantry());
  const used = useMemo(() => pantryItemsUsedBy(ingredientNames, pantry ?? []), [ingredientNames, pantry]);
  const [picked, setPicked] = useState<string[]>([]);
  const [result, setResult] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  if (!pantry || used.length === 0) return null;
  if (result) {
    return (
      <p className="bg-ink-2 mt-6 w-full max-w-md rounded-[20px] p-4 font-bold" data-testid="used-up-done">
        {result}
      </p>
    );
  }

  async function consume(toShopping: boolean) {
    setPending(true);
    await repo.consumePantryItems(picked, toShopping);
    setResult(toShopping ? "Odebráno ze spíže a přidáno do nákupního seznamu." : "Odebráno ze spíže.");
  }

  return (
    <div className="bg-ink-2 mt-6 w-full max-w-md rounded-[20px] p-4 text-left" data-testid="used-up">
      <p className="h2">Co došlo?</p>
      <p className="text-on-ink-muted mt-1 mb-2 text-sm">Zaškrtněte, co už doma nemáte. Spíž pak bude odpovídat skutečnosti.</p>
      <ul className="flex flex-col gap-1">
        {used.map((p) => (
          <li key={p.id}>
            <label className="flex items-center min-h-11 gap-3 rounded-xl text-[17px] font-semibold">
              <input
                type="checkbox"
                className="accent-mint h-6 w-6"
                checked={picked.includes(p.id)}
                onChange={(e) => setPicked((cur) => (e.target.checked ? [...cur, p.id] : cur.filter((id) => id !== p.id)))}
              />
              {p.name}
            </label>
          </li>
        ))}
      </ul>
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" className="btn-peach btn-sm" disabled={!picked.length || pending} onClick={() => consume(true)}>
          Odebrat a dát do nákupu
        </button>
        <button
          type="button"
          className="btn-sm border-[1.5px] border-[#4b6185] font-bold disabled:opacity-50"
          disabled={!picked.length || pending}
          onClick={() => consume(false)}
        >
          Jen odebrat
        </button>
      </div>
    </div>
  );
}
