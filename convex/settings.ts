import { query, mutation } from "./_generated/server";
import { v } from "convex/values";

const DEFAULT_WEEKEND_DAYS = [0, 6]; // Sunday + Saturday

// Get weekend config for a tenant
export const getWeekendConfig = query({
  args: {
    tenantId: v.id("tenants"),
  },
  handler: async (ctx, args) => {
    const config = await ctx.db
      .query("weekendConfig")
      .withIndex("by_tenant", (q) => q.eq("tenantId", args.tenantId))
      .first();
    return (
      config ?? { tenantId: args.tenantId, weekendDays: DEFAULT_WEEKEND_DAYS }
    );
  },
});

// Set weekend days for a tenant
export const setWeekendDays = mutation({
  args: {
    tenantId: v.id("tenants"),
    weekendDays: v.array(v.number()),
  },
  handler: async (ctx, args) => {
    const days = [...new Set(args.weekendDays)]
      .filter((d) => Number.isInteger(d) && d >= 0 && d <= 6)
      .sort((a, b) => a - b);
    if (days.length === 7) {
      throw new Error("At least one day must be a working day");
    }

    const existing = await ctx.db
      .query("weekendConfig")
      .withIndex("by_tenant", (q) => q.eq("tenantId", args.tenantId))
      .first();

    if (existing) {
      await ctx.db.patch(existing._id, { weekendDays: days });
    } else {
      await ctx.db.insert("weekendConfig", {
        tenantId: args.tenantId,
        weekendDays: days,
      });
    }
  },
});
