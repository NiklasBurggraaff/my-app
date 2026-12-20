import { requireOwner } from "./owner";
import { v } from "convex/values";
import { mutation, query } from "./_generated/server";

export const list = query({
  args: { search: v.optional(v.string()) },
  handler: async (ctx, { search }) => {
    await requireOwner(ctx);
    const all = await ctx.db.query("ingredients").collect();
    const q = (search ?? "").trim().toLowerCase();
    return q
      ? all.filter((i) => i.name.toLowerCase().includes(q))
      : all.sort((a, b) => a.name.localeCompare(b.name));
  },
});

export const get = query({
  args: { id: v.id("ingredients") },
  handler: async (ctx, { id }) => {
    await requireOwner(ctx);
    const ing = await ctx.db.get(id);
    if (!ing) return null;
    const nutrition = await ctx.db
      .query("nutritionInfo")
      .withIndex("by_ingredient", (q) => q.eq("ingredientId", id))
      .first();
    return { ...ing, nutrition };
  },
});

export const create = mutation({
  args: {
    name: v.string(),
    brandHint: v.optional(v.string()),
    openFoodFactsId: v.optional(v.string()),
    defaultUnit: v.string(),
    isStaple: v.boolean(),
    nutrition: v.optional(
      v.object({
        perQuantity: v.number(),
        unit: v.string(),
        kcal: v.number(),
        protein: v.number(),
        carbs: v.number(),
        fat: v.number(),
        fiber: v.optional(v.number()),
      }),
    ),
  },
  handler: async (ctx, args) => {
    await requireOwner(ctx);
    const { nutrition, ...rest } = args;
    const id = await ctx.db.insert("ingredients", rest);
    if (nutrition) {
      await ctx.db.insert("nutritionInfo", { ingredientId: id, ...nutrition });
    }
    return id;
  },
});

export const toggleStaple = mutation({
  args: { id: v.id("ingredients") },
  handler: async (ctx, { id }) => {
    await requireOwner(ctx);
    const ing = await ctx.db.get(id);
    if (!ing) return;
    await ctx.db.patch(id, { isStaple: !ing.isStaple });
  },
});
