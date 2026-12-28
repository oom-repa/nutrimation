"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ActionBar } from "@/components/ActionBar";
import { AddToShoppingButton } from "@/components/AddToShoppingButton";
import { Empty } from "@/components/Empty";
import { FavoriteButton } from "@/components/FavoriteButton";
import { IconLeaf, IconTrash } from "@/components/Icons";
import { PublicLinkButton } from "@/components/PublicLinkButton";
import { IngredientsSection, StepsCard, SwapServingsNote } from "@/components/RecipeParts";
import { ImpactCard, NutritionTable, SavingsBadge } from "@/components/Savings";
import { ShareButton } from "@/components/ShareButton";
import { SubstitutionTable } from "@/components/SubstitutionTable";
import { useToast } from "@/components/Toast";
import { TopBar } from "@/components/TopBar";
import { useLoad } from "@/hooks/useLoad";
import { formatIngredient, recipeFacts, recipeTitle } from "@/lib/format";
import { scaleIngredients } from "@/lib/servings";
import { swapCount } from "@/lib/swaps";
import type { Lightening } from "@/lib/types";

export function RecipeDetail({ id }: { id: string }) {
  const router = useRouter();
  const toast = useToast();
  const { data: recipe, loading, reload, repo } = useLoad((r) => r.getRecipe(id), [id]);
  const [chosen, setChosen] = useState<number | null>(null);

  if (loading) return <p className="text-muted animate-pulse p-4 text-center">Načítám…</p>;
  if (!recipe)
    return (
      <Empty title="Recept nenalezen">
        <Link href="/kucharka" className="text-primary font-bold underline">
          Zpět na Moje recepty
        </Link>
      </Empty>
    );

  const own = recipe.user_id !== null;
  const servings = chosen ?? recipe.servings;
  const ingredients = scaleIngredients(recipe.ingredients, recipe.servings, servings);

  const light = recipe.lightening;
  const kcal = recipe.kcal_estimate;
  const saved = light?.total_kcal_saved_per_serving ?? 0;
  const originalKcal = light?.original_kcal_per_serving ?? (kcal ?? 0) + saved;
  /** Na kolik porcí jsou množství v postupu, výměnách a v `replaces`. */
  const base = light?.base_servings ?? recipe.servings;

  return (
    <article className="flex flex-col gap-6">
      <div>
        <TopBar label={light ? "Odlehčený recept" : "Recept"} onBack={() => router.push("/kucharka")}>
          <FavoriteButton id={recipe.id} favorite={recipe.is_favorite} onChanged={reload} />
          <ShareButton
            recipe={{
              title: recipe.title,
              servings,
              ingredients,
              steps: recipe.steps,
              time_min: recipe.time_min,
              kcal,
              savings: light ? { original_kcal: originalKcal, saved_kcal: saved } : null,
              base_servings: base,
            }}
          />
        </TopBar>
        <h1 className="h1 mt-1">{recipeTitle(recipe)}</h1>
        <p className="text-muted mt-1.5 text-sm">
          {light
            ? `${recipe.time_min ? `${recipe.time_min} min · ` : ""}stejné jídlo, ${swapCount(light.substitutions.length)}`
            : recipeFacts({ time_min: recipe.time_min, servings, kcal })}
        </p>
        {!light && recipe.description && <p className="mt-2 text-[15px]">{recipe.description}</p>}
      </div>

      {light ? (
        <>
          <SavingsBadge original={originalKcal} lightened={kcal ?? 0} saved={saved} />
          <section className="flex flex-col gap-2.5">
            <h2 className="h2">Co jsme vyměnili</h2>
            {light.substitutions.length > 0 && <SwapServingsNote servings={servings} base={base} />}
            <SubstitutionTable rows={light.substitutions} />
          </section>
        </>
      ) : (
        <div className="bg-primary-soft flex flex-col gap-3 rounded-[20px] p-[18px]" data-testid="not-lightened">
          <p className="text-[15px]">Tenhle recept ještě není odlehčený. Uvidíte, co vyměnit a kolik kalorií ušetříte.</p>
          <Link href={`/odlehci?recept=${recipe.id}`} className="btn-primary" data-testid="lighten-recipe">
            <IconLeaf width={20} height={20} /> Odlehčit tento recept
          </Link>
        </div>
      )}

      <IngredientsSection
        ingredients={ingredients.map((i, idx) => ({ ...i, replaces: light?.replaces?.[idx] }))}
        servings={servings}
        base={base}
        onServings={setChosen}
      />

      {light && (
        <>
          <NutritionTable original={light.original_nutrition} lightened={light.lightened_nutrition} />
          <ImpactCard savedPerServing={saved} />
        </>
      )}

      <StepsCard steps={recipe.steps} open={!light} />
      {light && <OriginalRecipe light={light} from={recipe.servings} to={servings} />}
      {light && <p className="text-muted text-center text-[13px]">Kalorie a živiny jsou odhady AI, ne přesná nutriční data.</p>}

      <div className="flex flex-wrap justify-center gap-x-2">
        <PublicLinkButton className="btn-ghost btn-sm" />
        {own && (
          <button
            type="button"
            className="btn-ghost btn-sm text-danger enabled:hover:bg-danger-soft"
            onClick={async () => {
              if (!confirm("Smazat recept?")) return;
              try {
                await repo.deleteRecipe(recipe.id);
              } catch {
                toast("Smazání se nepovedlo", "error");
                return;
              }
              toast("Recept smazán");
              router.replace("/kucharka");
            }}
          >
            <IconTrash width={18} height={18} /> Smazat recept
          </button>
        )}
      </div>

      <ActionBar>
        <AddToShoppingButton ingredients={ingredients} servings={servings} className="btn-secondary px-4 text-[15px]" />
        <Link
          href={`/varit/${recipe.id}${servings === recipe.servings ? "" : `?porce=${servings}`}`}
          className="btn-primary flex-1"
          data-testid="cook-button"
        >
          Vařit
        </Link>
      </ActionBar>
    </article>
  );
}

function OriginalRecipe({ light, from, to }: { light: Lightening; from: number; to: number }) {
  return (
    <details className="card py-0 text-[15px]">
      <summary className="flex min-h-13 cursor-pointer items-center font-bold">Původní recept</summary>
      <div className="flex flex-col gap-2 pb-4">
        {light.original_estimated && <p className="text-muted text-sm font-semibold">Odhad běžné receptury, ne váš recept.</p>}
        {light.source_url && (
          <a href={light.source_url} target="_blank" rel="noreferrer" className="text-primary text-sm break-all underline">
            {light.source_url}
          </a>
        )}
        {light.original_ingredients.length > 0 && (
          <ul className="flex flex-col gap-1">
            {scaleIngredients(light.original_ingredients, from, to).map((i, idx) => (
              <li key={idx}>{formatIngredient(i)}</li>
            ))}
          </ul>
        )}
        {light.input_kind !== "url" && light.input_kind !== "photo" && (
          <pre className="text-muted font-sans text-[13px] whitespace-pre-wrap">{light.original_text}</pre>
        )}
      </div>
    </details>
  );
}
