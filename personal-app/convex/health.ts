import { queryGeneric } from "convex/server";

export const check = queryGeneric({
  args: {},
  handler: () => ({ status: "connected" as const }),
});
