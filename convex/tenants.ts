import { query, mutation } from "./_generated/server";
import { v } from "convex/values";

// Get all tenants
export const getTenants = query({
  args: {},
  handler: async (ctx) => {
    return await ctx.db.query("tenants").collect();
  },
});

// Create a new tenant + seed its first admin member
export const createTenant = mutation({
  args: {
    name: v.string(),
    slug: v.string(),
    adminName: v.string(),
  },
  handler: async (ctx, args) => {
    // Check slug uniqueness
    const existing = await ctx.db
      .query("tenants")
      .withIndex("by_slug", (q) => q.eq("slug", args.slug))
      .first();
    if (existing) throw new Error("Organization slug already taken");

    const tenantId = await ctx.db.insert("tenants", {
      name: args.name,
      slug: args.slug,
      createdAt: Date.now(),
    });

    // Create admin member
    const memberId = await ctx.db.insert("members", {
      tenantId,
      name: args.adminName,
      role: "admin",
      order: 0,
    });

    // Create default weekend config (Sat/Sun)
    await ctx.db.insert("weekendConfig", {
      tenantId,
      weekendDays: [0, 6],
    });

    return { tenantId, memberId };
  },
});
