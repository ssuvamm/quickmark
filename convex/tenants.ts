import { query, mutation } from "./_generated/server";
import { v } from "convex/values";

// Get all tenants
export const getTenants = query({
  args: {},
  handler: async (ctx) => {
    return await ctx.db.query("tenants").collect();
  },
});

// Get a single tenant by ID
export const getTenant = query({
  args: { id: v.id("tenants") },
  handler: async (ctx, args) => {
    return await ctx.db.get(args.id);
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

// Get members for a tenant (for tenant selector validation)
export const getTenantMembers = query({
  args: { tenantId: v.id("tenants") },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("members")
      .withIndex("by_tenant", (q) => q.eq("tenantId", args.tenantId))
      .collect();
  },
});
