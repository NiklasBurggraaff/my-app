import type { Auth } from "convex/server";

export async function requireOwner(ctx: { auth: Auth }) {
  const identity = await ctx.auth.getUserIdentity();
  if (!identity) throw new Error("Sign in required");
  if (identity.subject !== process.env.CLERK_OWNER_USER_ID) {
    throw new Error("This account does not have access");
  }
}
