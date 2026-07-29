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
    let q = ctx.db
      .query("attendance")
      .withIndex("by_tenant_date", (q) =>
        q.eq("tenantId", args.tenantId).eq("date", args.date)
      );
    const results = await q.collect();
    if (args.memberId) {
      return results.filter((r) => r.memberId === args.memberId);
    }
    return results;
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

// Get attendance for a date range
export const getByDateRange = query({
  args: {
    tenantId: v.id("tenants"),
    startDate: v.string(),
    endDate: v.string(),
  },
  handler: async (ctx, args) => {
    const all = await ctx.db
      .query("attendance")
      .withIndex("by_tenant_date", (q) => q.eq("tenantId", args.tenantId))
      .collect();
    return all.filter(
      (r) => r.date >= args.startDate && r.date <= args.endDate
    );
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
    for (const memberId of args.memberIds) {
      const existing = await ctx.db
        .query("attendance")
        .withIndex("by_tenant_member_date", (q) =>
          q
            .eq("tenantId", args.tenantId)
            .eq("memberId", memberId)
            .eq("date", args.date)
        )
        .first();

      if (existing) {
        await ctx.db.patch(existing._id, {
          status: "present",
          updatedAt: Date.now(),
        });
      } else {
        await ctx.db.insert("attendance", {
          tenantId: args.tenantId,
          date: args.date,
          memberId,
          status: "present",
          updatedAt: Date.now(),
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

// Seed initial data for a tenant
export const seedData = mutation({
  args: {
    tenantId: v.id("tenants"),
  },
  handler: async (ctx, args) => {
    const existing = await ctx.db
      .query("members")
      .withIndex("by_tenant", (q) => q.eq("tenantId", args.tenantId))
      .first();
    if (existing && existing.name !== "Seed Placeholder") return "Already seeded";

    // Only seed if tenant has no real members yet
    const currentMembers = await ctx.db
      .query("members")
      .withIndex("by_tenant", (q) => q.eq("tenantId", args.tenantId))
      .collect();

    if (currentMembers.length > 1) return "Already has members";

    const seedNames = [
      { name: "Alex Chen", department: "Engineering" },
      { name: "Sarah Kim", department: "Design" },
      { name: "Mike Ross", department: "Engineering" },
      { name: "Priya Patel", department: "QA" },
      { name: "Jordan Lee", department: "DevOps" },
      { name: "Emma Wilson", department: "Engineering" },
      { name: "Raj Sharma", department: "Product" },
      { name: "Lisa Zhang", department: "Design" },
    ];

    const memberIds: string[] = [];
    for (let i = 0; i < seedNames.length; i++) {
      const mId = await ctx.db.insert("members", {
        tenantId: args.tenantId,
        name: seedNames[i].name,
        role: "member",
        department: seedNames[i].department,
        order: i + 1,
      });
      memberIds.push(mId);
    }

    // Seed 14 days of attendance
    const now = new Date();
    for (let dayOffset = 0; dayOffset < 14; dayOffset++) {
      const date = new Date(now);
      date.setDate(date.getDate() - dayOffset);
      const dateStr = date.toISOString().split("T")[0];
      for (let idx = 0; idx < memberIds.length; idx++) {
        const seed = dayOffset * 100 + idx;
        const r = ((seed * 9301 + 49297) % 233280) / 233280;
        const status = r < 0.75 ? "present" : r < 0.9 ? "late" : "absent";
        await ctx.db.insert("attendance", {
          tenantId: args.tenantId,
          date: dateStr,
          memberId: memberIds[idx] as any,
          status,
          updatedAt: Date.now() - dayOffset * 86400000,
        });
      }
    }

    return "Seeded successfully";
  },
});
