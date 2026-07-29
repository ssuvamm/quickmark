import { query, mutation } from "./_generated/server";
import { v } from "convex/values";

/* ─── Time-Off Requests ─── */

// Get requests for a tenant, with optional filters
export const getRequests = query({
  args: {
    tenantId: v.id("tenants"),
    status: v.optional(
      v.union(
        v.literal("pending"),
        v.literal("approved"),
        v.literal("rejected")
      )
    ),
    memberId: v.optional(v.id("members")),
  },
  handler: async (ctx, args) => {
    if (args.memberId && args.status) {
      return await ctx.db
        .query("timeOffRequests")
        .withIndex("by_tenant_member_status", (q) =>
          q
            .eq("tenantId", args.tenantId)
            .eq("memberId", args.memberId!)
            .eq("status", args.status!)
        )
        .collect();
    }
    if (args.memberId) {
      return await ctx.db
        .query("timeOffRequests")
        .withIndex("by_tenant_member", (q) =>
          q.eq("tenantId", args.tenantId).eq("memberId", args.memberId!)
        )
        .collect();
    }
    if (args.status) {
      return await ctx.db
        .query("timeOffRequests")
        .withIndex("by_tenant_status", (q) =>
          q.eq("tenantId", args.tenantId).eq("status", args.status!)
        )
        .collect();
    }
    return await ctx.db
      .query("timeOffRequests")
      .withIndex("by_tenant_member", (q) => q.eq("tenantId", args.tenantId))
      .collect();
  },
});

// Get pending requests for a tenant (admin review queue)
export const getPendingRequests = query({
  args: {
    tenantId: v.id("tenants"),
  },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("timeOffRequests")
      .withIndex("by_tenant_status", (q) =>
        q.eq("tenantId", args.tenantId).eq("status", "pending")
      )
      .collect();
  },
});

// Get requests in a date range (for calendar)
export const getRequestsInRange = query({
  args: {
    tenantId: v.id("tenants"),
    startDate: v.string(),
    endDate: v.string(),
    memberId: v.optional(v.id("members")),
  },
  handler: async (ctx, args) => {
    let all;
    if (args.memberId) {
      all = await ctx.db
        .query("timeOffRequests")
        .withIndex("by_tenant_member", (q) =>
          q.eq("tenantId", args.tenantId).eq("memberId", args.memberId!)
        )
        .collect();
    } else {
      all = await ctx.db
        .query("timeOffRequests")
        .withIndex("by_tenant_member", (q) => q.eq("tenantId", args.tenantId))
        .collect();
    }
    return all.filter(
      (r) => r.startDate <= args.endDate && r.endDate >= args.startDate
    );
  },
});

// Submit a new time-off request
export const submitRequest = mutation({
  args: {
    tenantId: v.id("tenants"),
    memberId: v.id("members"),
    startDate: v.string(),
    endDate: v.string(),
    type: v.union(
      v.literal("vacation"),
      v.literal("sick"),
      v.literal("personal"),
      v.literal("other")
    ),
    reason: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    return await ctx.db.insert("timeOffRequests", {
      tenantId: args.tenantId,
      memberId: args.memberId,
      startDate: args.startDate,
      endDate: args.endDate,
      type: args.type,
      reason: args.reason,
      status: "pending",
      createdAt: Date.now(),
    });
  },
});

// Approve a time-off request (admin)
export const approveRequest = mutation({
  args: {
    id: v.id("timeOffRequests"),
    reviewedBy: v.id("members"),
  },
  handler: async (ctx, args) => {
    const req = await ctx.db.get(args.id);
    if (!req) throw new Error("Request not found");
    await ctx.db.patch(args.id, {
      status: "approved",
      reviewedBy: args.reviewedBy,
      reviewedAt: Date.now(),
    });
  },
});

// Reject a time-off request (admin)
export const rejectRequest = mutation({
  args: {
    id: v.id("timeOffRequests"),
    reviewedBy: v.id("members"),
  },
  handler: async (ctx, args) => {
    const req = await ctx.db.get(args.id);
    if (!req) throw new Error("Request not found");
    await ctx.db.patch(args.id, {
      status: "rejected",
      reviewedBy: args.reviewedBy,
      reviewedAt: Date.now(),
    });
  },
});

// Cancel own time-off request (any member)
export const cancelRequest = mutation({
  args: {
    id: v.id("timeOffRequests"),
    memberId: v.id("members"),
  },
  handler: async (ctx, args) => {
    const req = await ctx.db.get(args.id);
    if (!req) throw new Error("Request not found");
    if (req.memberId !== args.memberId) throw new Error("Not your request");
    if (req.status !== "pending") throw new Error("Can only cancel pending requests");
    await ctx.db.delete(args.id);
  },
});

/* ─── Time-Off Balances ─── */

// Get or default balance for a member/year
export const getBalance = query({
  args: {
    tenantId: v.id("tenants"),
    memberId: v.id("members"),
    year: v.number(),
  },
  handler: async (ctx, args) => {
    const balance = await ctx.db
      .query("timeOffBalances")
      .withIndex("by_tenant_member_year", (q) =>
        q
          .eq("tenantId", args.tenantId)
          .eq("memberId", args.memberId)
          .eq("year", args.year)
      )
      .first();

    if (balance) return balance;

    return {
      memberId: args.memberId,
      year: args.year,
      vacation: 15,
      sick: 10,
      personal: 5,
      usedVacation: 0,
      usedSick: 0,
      usedPersonal: 0,
    };
  },
});

// Set balance allocation (admin)
export const setBalance = mutation({
  args: {
    tenantId: v.id("tenants"),
    memberId: v.id("members"),
    year: v.number(),
    vacation: v.number(),
    sick: v.number(),
    personal: v.number(),
  },
  handler: async (ctx, args) => {
    const existing = await ctx.db
      .query("timeOffBalances")
      .withIndex("by_tenant_member_year", (q) =>
        q
          .eq("tenantId", args.tenantId)
          .eq("memberId", args.memberId)
          .eq("year", args.year)
      )
      .first();

    const data = {
      tenantId: args.tenantId,
      memberId: args.memberId,
      year: args.year,
      vacation: args.vacation,
      sick: args.sick,
      personal: args.personal,
      usedVacation: existing?.usedVacation ?? 0,
      usedSick: existing?.usedSick ?? 0,
      usedPersonal: existing?.usedPersonal ?? 0,
    };

    if (existing) {
      await ctx.db.patch(existing._id, data);
    } else {
      await ctx.db.insert("timeOffBalances", data);
    }
  },
});
