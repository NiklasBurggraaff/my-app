import { requireOwner } from "./owner";
("use node");
import { v } from "convex/values";
import { action } from "./_generated/server";

type OFFProduct = {
  code?: string;
  product_name?: string;
  brands?: string;
  nutriments?: {
    "energy-kcal_100g"?: number;
    proteins_100g?: number;
    carbohydrates_100g?: number;
    fat_100g?: number;
    fiber_100g?: number;
  };
};

export const search = action({
  args: { query: v.string() },
  handler: async (ctx, { query }) => {
    await requireOwner(ctx);
    if (!query.trim()) return [];
    const url = new URL("https://world.openfoodfacts.org/cgi/search.pl");
    url.searchParams.set("search_terms", query);
    url.searchParams.set("search_simple", "1");
    url.searchParams.set("action", "process");
    url.searchParams.set("json", "1");
    url.searchParams.set("page_size", "12");
    url.searchParams.set("fields", "code,product_name,brands,nutriments");

    const res = await fetch(url.toString(), {
      headers: { "User-Agent": "Nourish/1.0 (lovable.app)" },
    });
    if (!res.ok) return [];
    const json = (await res.json()) as { products?: OFFProduct[] };
    return (json.products ?? [])
      .filter((p) => p.product_name && p.nutriments?.["energy-kcal_100g"] != null)
      .map((p) => ({
        openFoodFactsId: p.code ?? "",
        name: p.product_name ?? "",
        brand: p.brands ?? "",
        nutrition: {
          perQuantity: 100,
          unit: "g",
          kcal: p.nutriments?.["energy-kcal_100g"] ?? 0,
          protein: p.nutriments?.proteins_100g ?? 0,
          carbs: p.nutriments?.carbohydrates_100g ?? 0,
          fat: p.nutriments?.fat_100g ?? 0,
          fiber: p.nutriments?.fiber_100g,
        },
      }));
  },
});
