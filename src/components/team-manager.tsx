"use client";

import { useState, useRef, useEffect } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "../../convex/_generated/api";
import type { Id } from "../../convex/_generated/dataModel";
import { cn, fieldInput, focusRing, iconButtonSm, primaryButton } from "@/lib/utils";
import { useAppStore } from "@/lib/store";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { toast } from "sonner";
import { Pencil, Trash2, UserPlus, Shield } from "lucide-react";

type MemberDraft = {
  _id: Id<"members">;
  name: string;
  role: "admin" | "member";
  email?: string;
  department?: string;
  hireDate?: string;
};

export function TeamManager({ tenantId }: { tenantId: Id<"tenants"> }) {
  const currentMember = useAppStore((s) => s.currentMember);
  const setCurrentMember = useAppStore((s) => s.setCurrentMember);
  const members = useQuery(api.members.getMembers, { tenantId });
  const addMemberMut = useMutation(api.members.addMember);
  const updateMemberMut = useMutation(api.members.updateMember);
  const deleteMemberMut = useMutation(api.members.deleteMember);

  // Form state
  const [showForm, setShowForm] = useState(false);
  const [editingMember, setEditingMember] = useState<MemberDraft | null>(null);
  const [name, setName] = useState("");
  const [role, setRole] = useState<"admin" | "member">("member");
  const [email, setEmail] = useState("");
  const [department, setDepartment] = useState("");
  const [hireDate, setHireDate] = useState("");
  const [saving, setSaving] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<MemberDraft | null>(null);
  const nameInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (showForm) nameInputRef.current?.focus();
  }, [showForm]);

  function openAdd() {
    setEditingMember(null);
    setName("");
    setRole("member");
    setEmail("");
    setDepartment("");
    setHireDate("");
    setShowForm(true);
  }

  function openEdit(m: MemberDraft) {
    setEditingMember(m);
    setName(m.name);
    setRole(m.role);
    setEmail(m.email ?? "");
    setDepartment(m.department ?? "");
    setHireDate(m.hireDate ?? "");
    setShowForm(true);
  }

  async function handleDelete() {
    if (!pendingDelete) return;
    const member = pendingDelete;
    setPendingDelete(null);
    try {
      await deleteMemberMut({ id: member._id });
      toast.success(`Removed ${member.name}`);
    } catch {
      toast.error("Failed to remove member");
    }
  }

  async function handleSave() {
    const trimmed = name.trim();
    if (!trimmed) {
      toast.error("Name is required");
      return;
    }
    if (email.trim() && !/^\S+@\S+\.\S+$/.test(email.trim())) {
      toast.error("Enter a valid email address");
      return;
    }
    const fields = {
      name: trimmed,
      role,
      email: email.trim() || undefined,
      department: department.trim() || undefined,
      hireDate: hireDate || undefined,
    };
    setSaving(true);
    try {
      if (editingMember) {
        await updateMemberMut({ id: editingMember._id, ...fields });
        // Keep the header/permissions in sync when you edit your own record.
        if (editingMember._id === currentMember?._id) {
          setCurrentMember({
            _id: editingMember._id,
            name: fields.name,
            role: fields.role,
            department: fields.department,
          });
        }
        toast.success("Member updated");
      } else {
        await addMemberMut({ tenantId, ...fields });
        toast.success("Member added");
      }
      setShowForm(false);
    } catch {
      toast.error("Failed to save member");
    } finally {
      setSaving(false);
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
        <button onClick={openAdd} className={primaryButton}>
          <UserPlus className="w-4 h-4" />
          Add Member
        </button>
      </div>

      {/* Add/Edit Form */}
      {showForm && (
        <div className="rounded-2xl bg-card border border-border p-4 space-y-3 animate-in fade-in slide-in-from-top-2">
          <h3 className="font-medium text-sm">
            {editingMember ? `Edit ${editingMember.name}` : "New Member"}
          </h3>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="member-name" className="text-xs text-muted-foreground mb-1 block">
                Name *
              </label>
              <input
                id="member-name"
                ref={nameInputRef}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Full name"
                onKeyDown={(e) => e.key === "Enter" && handleSave()}
                className={fieldInput}
              />
            </div>
            <div>
              <label htmlFor="member-role" className="text-xs text-muted-foreground mb-1 block">
                Permission Role
              </label>
              <select
                id="member-role"
                value={role}
                onChange={(e) => setRole(e.target.value as "admin" | "member")}
                className={fieldInput}
              >
                <option value="member">Member</option>
                <option value="admin">Admin</option>
              </select>
              <p className="text-[10px] text-muted-foreground mt-1">
                Admins can approve time-off, manage holidays, and configure settings.
              </p>
            </div>
            <div>
              <label htmlFor="member-email" className="text-xs text-muted-foreground mb-1 block">
                Email
              </label>
              <input
                id="member-email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="e.g. name@company.com"
                type="email"
                className={fieldInput}
              />
            </div>
            <div>
              <label htmlFor="member-department" className="text-xs text-muted-foreground mb-1 block">
                Department
              </label>
              <input
                id="member-department"
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                placeholder="e.g. Engineering"
                className={fieldInput}
              />
            </div>
            <div>
              <label htmlFor="member-hire-date" className="text-xs text-muted-foreground mb-1 block">
                Hire Date
              </label>
              <input
                id="member-hire-date"
                value={hireDate}
                onChange={(e) => setHireDate(e.target.value)}
                type="date"
                className={fieldInput}
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              onClick={() => setShowForm(false)}
              className={cn(
                "px-4 py-2 rounded-xl bg-muted/60 text-sm font-medium hover:bg-muted transition-all cursor-pointer",
                focusRing
              )}
            >
              Cancel
            </button>
            <button
              onClick={handleSave}
              disabled={saving || !name.trim()}
              className={primaryButton}
            >
              {saving ? "Saving..." : editingMember ? "Update" : "Add Member"}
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
              <div className="w-10 h-10 rounded-full bg-linear-to-br from-primary/20 to-primary/10 flex items-center justify-center text-primary font-bold text-sm shrink-0">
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
                {/* `role` is only ever admin/member, so the subtitle carries
                    the details that actually vary between people. */}
                <div className="flex items-center gap-1.5 text-xs text-muted-foreground truncate">
                  {[member.department, member.email].filter(Boolean).join(" · ")}
                </div>
              </div>

              {/* Actions (admin only) */}
              <div className="flex items-center gap-1">
                <button
                  onClick={() => openEdit(member)}
                  className={iconButtonSm}
                  title={`Edit ${member.name}`}
                  aria-label={`Edit ${member.name}`}
                >
                  <Pencil className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => setPendingDelete(member)}
                  disabled={member._id === currentMember?._id}
                  className={cn(
                    iconButtonSm,
                    "hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/20"
                  )}
                  title={
                    member._id === currentMember?._id
                      ? "You can't remove yourself"
                      : `Remove ${member.name}`
                  }
                  aria-label={`Remove ${member.name}`}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={pendingDelete !== null}
        onOpenChange={(open) => !open && setPendingDelete(null)}
        title={`Remove ${pendingDelete?.name ?? "member"}?`}
        description="Their attendance records will be deleted too. This can't be undone."
        confirmLabel="Remove"
        onConfirm={handleDelete}
      />
    </div>
  );
}
