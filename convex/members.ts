import { query, mutation } from "./_generated/server";
import { v } from "convex/values";

// Get all team members ordered by their order field
export const getMembers = query({
  args: {},
  handler: async (ctx) => {
    return await ctx.db.query("members").order("asc").collect();
  },
});

// Add a new team member
export const addMember = mutation({
  args: {
    name: v.string(),
    role: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    // Get current max order
    const members = await ctx.db.query("members").collect();
    const maxOrder = members.reduce((max, m) => Math.max(max, m.order), -1);

    return await ctx.db.insert("members", {
      name: args.name,
      role: args.role,
      order: maxOrder + 1,
    });
  },
});

// Update a team member
export const updateMember = mutation({
  args: {
    id: v.id("members"),
    name: v.string(),
    role: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const { id, ...rest } = args;
    await ctx.db.patch(id, rest);
  },
});

// Delete a team member and their attendance records
export const deleteMember = mutation({
  args: {
    id: v.id("members"),
  },
  handler: async (ctx, args) => {
    // Delete all attendance records for this member
    const records = await ctx.db
      .query("attendance")
      .withIndex("by_member_date", (q) => q.eq("memberId", args.id))
      .collect();

    for (const record of records) {
      await ctx.db.delete(record._id);
    }

    // Delete the member
    await ctx.db.delete(args.id);
  },
});
