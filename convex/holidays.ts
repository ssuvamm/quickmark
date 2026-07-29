import { query, mutation } from "./_generated/server";
import { v } from "convex/values";

// Get all holidays for a tenant, optionally filtered by year
export const getHolidays = query({
  args: {
    tenantId: v.id("tenants"),
    year: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    if (args.year !== undefined) {
      return await ctx.db
        .query("holidays")
        .withIndex("by_tenant_year", (q) =>
          q.eq("tenantId", args.tenantId).eq("year", args.year!)
        )
        .collect();
    }
    return await ctx.db
      .query("holidays")
      .withIndex("by_tenant_date", (q) => q.eq("tenantId", args.tenantId))
      .collect();
  },
});

// Get holidays for a date range
export const getHolidaysInRange = query({
  args: {
    tenantId: v.id("tenants"),
    startDate: v.string(),
    endDate: v.string(),
  },
  handler: async (ctx, args) => {
    const all = await ctx.db
      .query("holidays")
      .withIndex("by_tenant_date", (q) => q.eq("tenantId", args.tenantId))
      .collect();
    return all.filter((h) => h.date >= args.startDate && h.date <= args.endDate);
  },
});

// Add a holiday
export const addHoliday = mutation({
  args: {
    tenantId: v.id("tenants"),
    name: v.string(),
    date: v.string(),
    type: v.union(v.literal("public"), v.literal("company")),
    recurring: v.boolean(),
    year: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    return await ctx.db.insert("holidays", {
      tenantId: args.tenantId,
      name: args.name,
      date: args.date,
      type: args.type,
      recurring: args.recurring,
      year: args.year,
    });
  },
});

// Update a holiday
export const updateHoliday = mutation({
  args: {
    id: v.id("holidays"),
    name: v.string(),
    date: v.string(),
    type: v.union(v.literal("public"), v.literal("company")),
    recurring: v.boolean(),
    year: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const { id, ...rest } = args;
    await ctx.db.patch(id, rest);
  },
});

// Delete a holiday
export const deleteHoliday = mutation({
  args: {
    id: v.id("holidays"),
  },
  handler: async (ctx, args) => {
    await ctx.db.delete(args.id);
  },
});
