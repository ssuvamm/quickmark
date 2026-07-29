import { query, mutation, type MutationCtx } from "./_generated/server";
import type { Id } from "./_generated/dataModel";
import { v } from "convex/values";

// Get all team members for a tenant, ordered by order field
export const getMembers = query({
  args: {
    tenantId: v.id("tenants"),
  },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("members")
      .withIndex("by_tenant_order", (q) => q.eq("tenantId", args.tenantId))
      .collect();
  },
});

const roleValidator = v.union(v.literal("admin"), v.literal("member"));

// Add a new team member
export const addMember = mutation({
  args: {
    tenantId: v.id("tenants"),
    name: v.string(),
    role: roleValidator,
    email: v.optional(v.string()),
    department: v.optional(v.string()),
    hireDate: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const members = await ctx.db
      .query("members")
      .withIndex("by_tenant", (q) => q.eq("tenantId", args.tenantId))
      .collect();
    const maxOrder = members.reduce((max, m) => Math.max(max, m.order), -1);

    return await ctx.db.insert("members", {
      tenantId: args.tenantId,
      name: args.name,
      role: args.role,
      email: args.email,
      department: args.department,
      hireDate: args.hireDate,
      order: maxOrder + 1,
    });
  },
});

// Update a team member
export const updateMember = mutation({
  args: {
    id: v.id("members"),
    name: v.string(),
    role: roleValidator,
    email: v.optional(v.string()),
    department: v.optional(v.string()),
    hireDate: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const { id, ...fields } = args;
    const member = await ctx.db.get(id);
    if (!member) throw new Error("Member not found");

    // Don't let the org demote its way out of having an administrator.
    if (member.role === "admin" && fields.role === "member") {
      await assertNotLastAdmin(ctx, member.tenantId, id);
    }

    await ctx.db.patch(id, fields);
  },
});

// Delete a team member and everything that referenced them
export const deleteMember = mutation({
  args: {
    id: v.id("members"),
  },
  handler: async (ctx, args) => {
    const member = await ctx.db.get(args.id);
    if (!member) throw new Error("Member not found");
    if (member.role === "admin") {
      await assertNotLastAdmin(ctx, member.tenantId, args.id);
    }

    const attendance = await ctx.db
      .query("attendance")
      .withIndex("by_tenant_member_date", (q) =>
        q.eq("tenantId", member.tenantId).eq("memberId", args.id)
      )
      .collect();

    // Time-off rows were previously left behind, orphaning them in the UI.
    const requests = await ctx.db
      .query("timeOffRequests")
      .withIndex("by_tenant_member", (q) =>
        q.eq("tenantId", member.tenantId).eq("memberId", args.id)
      )
      .collect();

    const balances = await ctx.db
      .query("timeOffBalances")
      .withIndex("by_tenant_member_year", (q) =>
        q.eq("tenantId", member.tenantId).eq("memberId", args.id)
      )
      .collect();

    for (const doc of [...attendance, ...requests, ...balances]) {
      await ctx.db.delete(doc._id);
    }

    await ctx.db.delete(args.id);
  },
});

async function assertNotLastAdmin(
  ctx: MutationCtx,
  tenantId: Id<"tenants">,
  excludeId: Id<"members">
) {
  const members = await ctx.db
    .query("members")
    .withIndex("by_tenant", (q) => q.eq("tenantId", tenantId))
    .collect();
  const otherAdmins = members.filter(
    (m) => m.role === "admin" && m._id !== excludeId
  );
  if (otherAdmins.length === 0) {
    throw new Error("An organization needs at least one admin");
  }
}
