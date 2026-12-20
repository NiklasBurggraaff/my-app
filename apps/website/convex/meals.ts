import { requireOwner } from "./owner";
import { v } from "convex/values";
import { mutation, query } from "./_generated/server";

export const listForDay = query({
  args: { dayStart: v.number(), dayEnd: v.number() },
  handler: async (ctx, { dayStart, dayEnd }) => {
    await requireOwner(ctx);
    const meals = await ctx.db
      .query("meals")
      .withIndex("by_eatenAt", (q) => q.gte("eatenAt", dayStart).lt("eatenAt", dayEnd))
      .collect();

    return Promise.all(
      meals
        .sort((a, b) => a.eatenAt - b.eatenAt)
        .map(async (meal) => {
          const items = await ctx.db
            .query("mealIngredients")
            .withIndex("by_meal", (q) => q.eq("mealId", meal._id))
            .collect();
          const itemsWith = await Promise.all(
            items.map(async (it) => {
              const ing = await ctx.db.get(it.ingredientId);
              const nut = ing
                ? await ctx.db
                    .query("nutritionInfo")
                    .withIndex("by_ingredient", (q) => q.eq("ingredientId", ing._id))
                    .first()
                : null;
              return { ...it, ingredient: ing, nutrition: nut };
            }),
          );
          return { ...meal, items: itemsWith };
        }),
    );
  },
});

export const create = mutation({
  args: {
    eatenAt: v.number(),
    label: v.string(),
    note: v.optional(v.string()),
    items: v.array(
      v.object({
        ingredientId: v.id("ingredients"),
        quantity: v.number(),
        unit: v.string(),
        // If provided, decrement storage row by this quantity
        storageId: v.optional(v.id("storage")),
      }),
    ),
    rawProtein: v.optional(v.number()),
    rawCarbs: v.optional(v.number()),
    rawFat: v.optional(v.number()),
    rawKcal: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    await requireOwner(ctx);
    const { items, ...mealFields } = args;
    const mealId = await ctx.db.insert("meals", mealFields);
    for (const it of items) {
      await ctx.db.insert("mealIngredients", {
        mealId,
        ingredientId: it.ingredientId,
        quantity: it.quantity,
        unit: it.unit,
      });
      if (it.storageId) {
        const s = await ctx.db.get(it.storageId);
        if (s) {
          const remaining = s.quantity - it.quantity;
          if (remaining <= 0) {
            await ctx.db.patch(it.storageId, { finished: true, quantity: 0 });
          } else {
            await ctx.db.patch(it.storageId, { quantity: remaining });
          }
        }
      }
    }
    return mealId;
  },
});

export const remove = mutation({
  args: { id: v.id("meals") },
  handler: async (ctx, { id }) => {
    await requireOwner(ctx);
    const items = await ctx.db
      .query("mealIngredients")
      .withIndex("by_meal", (q) => q.eq("mealId", id))
      .collect();
    for (const it of items) await ctx.db.delete(it._id);
    await ctx.db.delete(id);
  },
});
