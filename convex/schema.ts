import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  // ── Tenants (Organizations) ──
  tenants: defineTable({
    name: v.string(),
    slug: v.string(),
    createdAt: v.number(),
  }).index("by_slug", ["slug"]),

  // ── Members (Users within a tenant) ──
  members: defineTable({
    tenantId: v.id("tenants"),
    name: v.string(),
    role: v.union(v.literal("admin"), v.literal("member")),
    email: v.optional(v.string()),
    department: v.optional(v.string()),
    hireDate: v.optional(v.string()), // YYYY-MM-DD
    order: v.number(),
  })
    .index("by_tenant", ["tenantId"])
    .index("by_tenant_order", ["tenantId", "order"]),

  // ── Attendance ──
  attendance: defineTable({
    tenantId: v.id("tenants"),
    date: v.string(), // YYYY-MM-DD format
    memberId: v.id("members"),
    status: v.union(
      v.literal("present"),
      v.literal("absent"),
      v.literal("late")
    ),
    updatedAt: v.number(), // Unix timestamp
  })
    .index("by_tenant_date", ["tenantId", "date"])
    .index("by_tenant_member_date", ["tenantId", "memberId", "date"]),

  // ── Weekend Config (per tenant) ──
  weekendConfig: defineTable({
    tenantId: v.optional(v.id("tenants")),
    weekendDays: v.array(v.number()), // 0=Sun, 1=Mon ... 6=Sat
  }).index("by_tenant", ["tenantId"]),

  // ── Holidays (per tenant) ──
  holidays: defineTable({
    tenantId: v.id("tenants"),
    name: v.string(),
    date: v.string(), // YYYY-MM-DD
    type: v.union(v.literal("public"), v.literal("company")),
    recurring: v.boolean(),
    year: v.optional(v.number()),
  })
    .index("by_tenant_date", ["tenantId", "date"])
    .index("by_tenant_year", ["tenantId", "year"]),

  // ── Time-off Requests (per tenant) ──
  timeOffRequests: defineTable({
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
    status: v.union(
      v.literal("pending"),
      v.literal("approved"),
      v.literal("rejected")
    ),
    reviewedBy: v.optional(v.id("members")),
    reviewedAt: v.optional(v.number()),
    createdAt: v.number(),
  })
    .index("by_tenant_member", ["tenantId", "memberId"])
    .index("by_tenant_status", ["tenantId", "status"])
    .index("by_tenant_member_status", ["tenantId", "memberId", "status"]),

  // ── Time-off Balances (per tenant, per member, per year) ──
  timeOffBalances: defineTable({
    tenantId: v.id("tenants"),
    memberId: v.id("members"),
    year: v.number(),
    vacation: v.number(),
    sick: v.number(),
    personal: v.number(),
    usedVacation: v.number(),
    usedSick: v.number(),
    usedPersonal: v.number(),
  }).index("by_tenant_member_year", ["tenantId", "memberId", "year"]),
});
