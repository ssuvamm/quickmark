"use client";

import { useState, useRef, useEffect } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "../../convex/_generated/api";
import { cn } from "@/lib/utils";
import { useAppStore, isAdmin } from "@/lib/store";
import { toast } from "sonner";
import {
  Pencil,
  Trash2,
  Plus,
  UserPlus,
  Shield,
  User,
} from "lucide-react";

export function TeamManager({ tenantId }: { tenantId: any }) {
  const currentMember = useAppStore((s) => s.currentMember);
  const members = useQuery(api.members.getMembers, { tenantId });
  const addMemberMut = useMutation(api.members.addMember);
  const updateMemberMut = useMutation(api.members.updateMember);
  const deleteMemberMut = useMutation(api.members.deleteMember);

  // Form state
  const [showForm, setShowForm] = useState(false);
  const [editingMember, setEditingMember] = useState<{
    _id: any;
    name: string;
    role?: string;
    email?: string;
    department?: string;
    hireDate?: string;
  } | null>(null);
  const [name, setName] = useState("");
  const [role, setRole] = useState("member");
  const [email, setEmail] = useState("");
  const [department, setDepartment] = useState("");
  const [hireDate, setHireDate] = useState("");
  const nameInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (showForm) nameInputRef.current?.focus();
  }, [showForm]);

  function openAdd() {
    setEditingMember(null);
    setName("");
    setRole("");
    setEmail("");
    setDepartment("");
    setHireDate("");
    setShowForm(true);
  }

  function openEdit(m: {
    _id: any;
    name: string;
    role?: string;
    email?: string;
    department?: string;
    hireDate?: string;
  }) {
    setEditingMember(m);
    setName(m.name);
    setRole(m.role ?? "");
    setEmail(m.email ?? "");
    setDepartment(m.department ?? "");
    setHireDate(m.hireDate ?? "");
    setShowForm(true);
  }

  async function handleDelete(member: {
    _id: any;
    name: string;
    role?: string;
  }) {
    if (member._id === currentMember?._id) {
      toast.error("You can't delete yourself");
      return;
    }
    deleteMemberMut({ id: member._id });
    toast.success(`Removed ${member.name}`);
  }

  async function handleSave() {
    const trimmed = name.trim();
    if (!trimmed) {
      toast.error("Name is required");
      return;
    }
    try {
      if (editingMember) {
        await updateMemberMut({
          id: editingMember._id,
          name: trimmed,
          role: role,
          email: email || undefined,
          department: department || undefined,
          hireDate: hireDate || undefined,
        });
        toast.success("Member updated");
      } else {
        await addMemberMut({
          tenantId,
          name: trimmed,
          role: role,
          email: email || undefined,
          department: department || undefined,
          hireDate: hireDate || undefined,
        });
        toast.success("Member added");
      }
      setShowForm(false);
    } catch {
      toast.error("Failed to save member");
    }
  }

  // Summary: count by department
  const deptSummary = members?.reduce(
    (acc, m) => {
      const dept = m.department || "Unassigned";
      acc[dept] = (acc[dept] || 0) + 1;
      return acc;
    },
    {} as Record<string, number>
  );

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold">Team Members</h2>
          <p className="text-sm text-muted-foreground">
            {members?.length ?? 0} member{members?.length !== 1 ? "s" : ""}
          </p>
        </div>
        <button
          onClick={openAdd}
          className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-primary-foreground text-sm font-medium hover:opacity-90 transition-all cursor-pointer"
        >
          <UserPlus className="w-4 h-4" />
          Add Member
        </button>
      </div>

      {/* Add/Edit Form */}
      {showForm && (
        <div className="rounded-2xl bg-card border border-border p-4 space-y-3 animate-in fade-in slide-in-from-top-2">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="text-xs text-muted-foreground mb-1 block">
                Name *
              </label>
              <input
                ref={nameInputRef}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Full name"
                onKeyDown={(e) => e.key === "Enter" && handleSave()}
                className="w-full px-3 py-2 rounded-xl bg-background border border-border text-sm focus:outline-none focus:ring-2 focus:ring-primary/40 transition-all"
              />
            </div>
            <div>
              <label className="text-xs text-muted-foreground mb-1 block">
                Permission Role
              </label>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-background border border-border text-sm focus:outline-none focus:ring-2 focus:ring-primary/40 transition-all"
              >
                <option value="member">Member</option>
                <option value="admin">Admin</option>
              </select>
              <p className="text-[10px] text-muted-foreground mt-1">
                Admins can approve time-off, manage holidays, and configure settings.
              </p>
            </div>
            <div>
              <label className="text-xs text-muted-foreground mb-1 block">
                Email
              </label>
              <input
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="e.g. name@company.com"
                type="email"
                className="w-full px-3 py-2 rounded-xl bg-background border border-border text-sm focus:outline-none focus:ring-2 focus:ring-primary/40 transition-all"
              />
            </div>
            <div>
              <label className="text-xs text-muted-foreground mb-1 block">
                Department
              </label>
              <input
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                placeholder="e.g. Engineering"
                className="w-full px-3 py-2 rounded-xl bg-background border border-border text-sm focus:outline-none focus:ring-2 focus:ring-primary/40 transition-all"
              />
            </div>
            <div>
              <label className="text-xs text-muted-foreground mb-1 block">
                Hire Date
              </label>
              <input
                value={hireDate}
                onChange={(e) => setHireDate(e.target.value)}
                type="date"
                className="w-full px-3 py-2 rounded-xl bg-background border border-border text-sm focus:outline-none focus:ring-2 focus:ring-primary/40 transition-all"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              onClick={() => setShowForm(false)}
              className="px-4 py-2 rounded-xl bg-muted/60 text-sm font-medium hover:bg-muted transition-all cursor-pointer"
            >
              Cancel
            </button>
            <button
              onClick={handleSave}
              className="px-4 py-2 rounded-xl bg-primary text-primary-foreground text-sm font-medium hover:opacity-90 transition-all cursor-pointer"
            >
              {editingMember ? "Update" : "Add Member"}
            </button>
          </div>
        </div>
      )}

      {/* Department summary */}
      {deptSummary && Object.keys(deptSummary).length > 0 && (
        <div className="flex flex-wrap gap-2">
          {Object.entries(deptSummary).map(([dept, count]) => (
            <span
              key={dept}
              className="px-2.5 py-1 rounded-xl bg-muted/60 text-xs text-muted-foreground"
            >
              {dept}: {count}
            </span>
          ))}
        </div>
      )}

      {/* Member list */}
      {members === undefined ? (
        <div className="space-y-2">
          {Array.from({ length: 5 }).map((_, i) => (
            <div
              key={i}
              className="h-16 rounded-2xl bg-card border border-border animate-pulse"
            />
          ))}
        </div>
      ) : members.length === 0 ? (
        <div className="p-8 rounded-2xl bg-card border border-border text-center">
          <p className="text-sm text-muted-foreground">
            No members yet. Add your first team member!
          </p>
        </div>
      ) : (
        <div className="space-y-1">
          {members.map((member) => (
            <div
              key={member._id}
              className={cn(
                "flex items-center gap-3 p-3 rounded-2xl border border-border bg-card transition-colors",
                member._id === currentMember?._id && "border-primary/30"
              )}
            >
              {/* Avatar */}
              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary/20 to-primary/10 flex items-center justify-center text-primary font-bold text-sm flex-shrink-0">
                {member.name.charAt(0).toUpperCase()}
              </div>

              {/* Info */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <p className="font-medium text-sm truncate">
                    {member.name}
                  </p>
                  {member._id === currentMember?._id && (
                    <span className="px-1.5 py-0.5 rounded-md bg-primary/10 text-primary text-[10px] font-medium">
                      You
                    </span>
                  )}
                  {member.role === "admin" && (
                    <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400 text-[10px] font-medium">
                      <Shield className="w-2.5 h-2.5" />
                      Admin
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  {member.role && member.role !== "admin" && member.role !== "member" && (
                    <span>{member.role}</span>
                  )}
                  {member.department && (
                    <>
                      {member.role && member.role !== "admin" && member.role !== "member" && <span>·</span>}
                      <span>{member.department}</span>
                    </>
                  )}
                </div>
              </div>

              {/* Actions (admin only) */}
              <div className="flex items-center gap-1">
                <button
                  onClick={() => openEdit(member)}
                  className="w-8 h-8 rounded-xl flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-all cursor-pointer"
                  title="Edit"
                >
                  <Pencil className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => handleDelete(member)}
                  disabled={member._id === currentMember?._id}
                  className="w-8 h-8 rounded-xl flex items-center justify-center text-muted-foreground hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/20 transition-all disabled:opacity-30 cursor-pointer"
                  title="Delete"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
