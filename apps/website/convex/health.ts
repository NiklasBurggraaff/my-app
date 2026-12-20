import { query } from "./_generated/server";
import { requireOwner } from "./owner";

export const check = query({
  args: {},
  handler: async (ctx) => {
    await requireOwner(ctx);
    return { status: "connected" as const };
  },
});
