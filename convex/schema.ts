import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  members: defineTable({
    name: v.string(),
    role: v.optional(v.string()),
    order: v.number(),
  }),

  attendance: defineTable({
    date: v.string(), // YYYY-MM-DD format
    memberId: v.id("members"),
    status: v.union(
      v.literal("present"),
      v.literal("absent"),
      v.literal("late")
    ),
    updatedAt: v.number(), // Unix timestamp
  }).index("by_date", ["date"])
    .index("by_member_date", ["memberId", "date"]),
});
