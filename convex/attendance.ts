import { query, mutation } from "./_generated/server";
import { v } from "convex/values";

// Get attendance records for a specific date + tenant (optionally filtered by member)
export const getByDate = query({
  args: {
    tenantId: v.id("tenants"),
    date: v.string(),
    memberId: v.optional(v.id("members")),
  },
  handler: async (ctx, args) => {
    if (args.memberId) {
      return await ctx.db
        .query("attendance")
        .withIndex("by_tenant_member_date", (q) =>
          q
            .eq("tenantId", args.tenantId)
            .eq("memberId", args.memberId!)
            .eq("date", args.date)
        )
        .collect();
    }
    return await ctx.db
      .query("attendance")
      .withIndex("by_tenant_date", (q) =>
        q.eq("tenantId", args.tenantId).eq("date", args.date)
      )
      .collect();
  },
});

// Get all attendance records for a tenant (optionally filtered by member)
export const getAll = query({
  args: {
    tenantId: v.id("tenants"),
    memberId: v.optional(v.id("members")),
  },
  handler: async (ctx, args) => {
    if (args.memberId) {
      return await ctx.db
        .query("attendance")
        .withIndex("by_tenant_member_date", (q) =>
          q.eq("tenantId", args.tenantId).eq("memberId", args.memberId!)
        )
        .collect();
    }
    return await ctx.db
      .query("attendance")
      .withIndex("by_tenant_date", (q) => q.eq("tenantId", args.tenantId))
      .collect();
  },
});

// Mark attendance (upsert) — no approval needed
export const mark = mutation({
  args: {
    tenantId: v.id("tenants"),
    memberId: v.id("members"),
    date: v.string(),
    status: v.union(
      v.literal("present"),
      v.literal("absent"),
      v.literal("late")
    ),
  },
  handler: async (ctx, args) => {
    const existing = await ctx.db
      .query("attendance")
      .withIndex("by_tenant_member_date", (q) =>
        q
          .eq("tenantId", args.tenantId)
          .eq("memberId", args.memberId)
          .eq("date", args.date)
      )
      .first();

    if (existing) {
      await ctx.db.patch(existing._id, {
        status: args.status,
        updatedAt: Date.now(),
      });
      return existing._id;
    } else {
      return await ctx.db.insert("attendance", {
        tenantId: args.tenantId,
        date: args.date,
        memberId: args.memberId,
        status: args.status,
        updatedAt: Date.now(),
      });
    }
  },
});

// Mark all members as present for a date
export const markAllPresent = mutation({
  args: {
    tenantId: v.id("tenants"),
    date: v.string(),
    memberIds: v.array(v.id("members")),
  },
  handler: async (ctx, args) => {
    // One indexed read for the whole day instead of one query per member.
    const existing = await ctx.db
      .query("attendance")
      .withIndex("by_tenant_date", (q) =>
        q.eq("tenantId", args.tenantId).eq("date", args.date)
      )
      .collect();
    const byMember = new Map(existing.map((r) => [r.memberId, r]));
    const updatedAt = Date.now();

    for (const memberId of args.memberIds) {
      const record = byMember.get(memberId);
      if (record) {
        await ctx.db.patch(record._id, { status: "present", updatedAt });
      } else {
        await ctx.db.insert("attendance", {
          tenantId: args.tenantId,
          date: args.date,
          memberId,
          status: "present",
          updatedAt,
        });
      }
    }
  },
});

// Delete a single attendance record (admin only)
export const deleteRecord = mutation({
  args: {
    id: v.id("attendance"),
  },
  handler: async (ctx, args) => {
    await ctx.db.delete(args.id);
  },
});
