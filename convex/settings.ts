import { query, mutation } from "./_generated/server";
import { v } from "convex/values";

// Get weekend config for a tenant
export const getWeekendConfig = query({
  args: {
    tenantId: v.id("tenants"),
  },
  handler: async (ctx, args) => {
    const configs = await ctx.db
      .query("weekendConfig")
      .filter((q) => q.eq(q.field("tenantId"), args.tenantId))
      .collect();
    const config = configs[0];
    return config ?? { tenantId: args.tenantId, weekendDays: [0, 6] };
  },
});

// Set weekend days for a tenant
export const setWeekendDays = mutation({
  args: {
    tenantId: v.id("tenants"),
    weekendDays: v.array(v.number()),
  },
  handler: async (ctx, args) => {
    const existing = (await ctx.db
      .query("weekendConfig")
      .filter((q) => q.eq(q.field("tenantId"), args.tenantId))
      .collect())[0];
    if (existing) {
      await ctx.db.patch(existing._id, { weekendDays: args.weekendDays });
    } else {
      await ctx.db.insert("weekendConfig", {
        tenantId: args.tenantId,
        weekendDays: args.weekendDays,
      });
    }
  },
});
