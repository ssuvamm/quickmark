import { query, mutation } from "./_generated/server";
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

// Add a new team member
export const addMember = mutation({
  args: {
    tenantId: v.id("tenants"),
    name: v.string(),
    role: v.optional(v.string()),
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

    const role = (() => {
      if (args.role === "admin" || args.role === "member") return args.role;
      return "member";
    })();

    return await ctx.db.insert("members", {
      tenantId: args.tenantId,
      name: args.name,
      role,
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
    role: v.optional(v.string()),
    email: v.optional(v.string()),
    department: v.optional(v.string()),
    hireDate: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const { id, role, ...rest } = args;
    await ctx.db.patch(id, {
      ...rest,
      role: (() => {
        if (role === "admin" || role === "member") return role;
        return "member";
      })(),
    });
  },
});

// Delete a team member and their attendance records
export const deleteMember = mutation({
  args: {
    id: v.id("members"),
  },
  handler: async (ctx, args) => {
    const member = await ctx.db.get(args.id);
    if (!member) throw new Error("Member not found");

    const records = await ctx.db
      .query("attendance")
      .withIndex("by_tenant_member_date", (q) =>
        q.eq("tenantId", member.tenantId).eq("memberId", args.id)
      )
      .collect();

    for (const record of records) {
      await ctx.db.delete(record._id);
    }

    await ctx.db.delete(args.id);
  },
});
