import { requireOwner } from "./owner";
import { v } from "convex/values";
import { mutation, query } from "./_generated/server";

export const list = query({
  args: { includeFinished: v.optional(v.boolean()) },
  handler: async (ctx, { includeFinished }) => {
    await requireOwner(ctx);
    const rows = await ctx.db.query("storage").collect();
    const filtered = includeFinished ? rows : rows.filter((r) => !r.finished);
    const withIngredients = await Promise.all(
      filtered.map(async (row) => {
        const ing = await ctx.db.get(row.ingredientId);
        return { ...row, ingredient: ing };
      }),
    );
    return withIngredients.sort((a, b) => {
      const ae = a.expDate ?? "9999";
      const be = b.expDate ?? "9999";
      return ae.localeCompare(be);
    });
  },
});

export const add = mutation({
  args: {
    ingredientId: v.id("ingredients"),
    quantity: v.number(),
    unit: v.string(),
    expDate: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    await requireOwner(ctx);
    return ctx.db.insert("storage", {
      ...args,
      addedAt: Date.now(),
      finished: false,
    });
  },
});

export const markFinished = mutation({
  args: { id: v.id("storage") },
  handler: async (ctx, { id }) => {
    await requireOwner(ctx);
    await ctx.db.patch(id, { finished: true });
  },
});

export const remove = mutation({
  args: { id: v.id("storage") },
  handler: async (ctx, { id }) => {
    await requireOwner(ctx);
    await ctx.db.delete(id);
  },
});

export const updateQuantity = mutation({
  args: { id: v.id("storage"), quantity: v.number() },
  handler: async (ctx, { id, quantity }) => {
    await requireOwner(ctx);
    if (quantity <= 0) {
      await ctx.db.patch(id, { finished: true, quantity: 0 });
    } else {
      await ctx.db.patch(id, { quantity });
    }
  },
});
