import { query, mutation } from "./_generated/server";
import { v } from "convex/values";

// Get attendance records for a specific date
export const getByDate = query({
  args: {
    date: v.string(),
  },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("attendance")
      .withIndex("by_date", (q) => q.eq("date", args.date))
      .collect();
  },
});

// Get all attendance records (for history/CSV export)
export const getAll = query({
  args: {},
  handler: async (ctx) => {
    return await ctx.db.query("attendance").collect();
  },
});

// Mark attendance (upsert)
export const mark = mutation({
  args: {
    memberId: v.id("members"),
    date: v.string(),
    status: v.union(
      v.literal("present"),
      v.literal("absent"),
      v.literal("late")
    ),
  },
  handler: async (ctx, args) => {
    // Check if record already exists
    const existing = await ctx.db
      .query("attendance")
      .withIndex("by_member_date", (q) =>
        q.eq("memberId", args.memberId).eq("date", args.date)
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
    date: v.string(),
    memberIds: v.array(v.id("members")),
  },
  handler: async (ctx, args) => {
    for (const memberId of args.memberIds) {
      const existing = await ctx.db
        .query("attendance")
        .withIndex("by_member_date", (q) =>
          q.eq("memberId", memberId).eq("date", args.date)
        )
        .first();

      if (existing) {
        await ctx.db.patch(existing._id, {
          status: "present",
          updatedAt: Date.now(),
        });
      } else {
        await ctx.db.insert("attendance", {
          date: args.date,
          memberId,
          status: "present",
          updatedAt: Date.now(),
        });
      }
    }
  },
});

// Seed initial data (run once)
export const seedData = mutation({
  args: {},
  handler: async (ctx) => {
    // Check if already seeded
    const existing = await ctx.db.query("members").first();
    if (existing) return "Already seeded";

    const seedMembers = [
      { name: "Alex Chen", role: "Lead", order: 0 },
      { name: "Sarah Kim", role: "Designer", order: 1 },
      { name: "Mike Ross", role: "Developer", order: 2 },
      { name: "Priya Patel", role: "QA", order: 3 },
      { name: "Jordan Lee", role: "DevOps", order: 4 },
      { name: "Emma Wilson", role: "Developer", order: 5 },
      { name: "Raj Sharma", role: "PM", order: 6 },
      { name: "Lisa Zhang", role: "Designer", order: 7 },
    ];

    const memberIds: string[] = [];
    for (const m of seedMembers) {
      memberIds.push(await ctx.db.insert("members", m));
    }

    // Seed 14 days of attendance records
    const now = new Date();

    for (let dayOffset = 0; dayOffset < 14; dayOffset++) {
      const date = new Date(now);
      date.setDate(date.getDate() - dayOffset);
      const dateStr = date.toISOString().split("T")[0];

      for (let memberIdx = 0; memberIdx < memberIds.length; memberIdx++) {
        // Deterministic pseudo-random
        const seed = dayOffset * 100 + memberIdx;
        const r = ((seed * 9301 + 49297) % 233280) / 233280;
        const status = r < 0.75 ? "present" : r < 0.9 ? "late" : "absent";

        await ctx.db.insert("attendance", {
          date: dateStr,
          memberId: memberIds[memberIdx] as any,
          status,
          updatedAt: Date.now() - dayOffset * 86400000,
        });
      }
    }

    return "Seeded successfully";
  },
});
