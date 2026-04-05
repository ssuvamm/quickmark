"use client";

import { useState, useEffect, useRef, useMemo } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "../../convex/_generated/api";
import { cn } from "@/lib/utils";
import { Plus, Pencil, Trash2, X, Check, UserPlus } from "lucide-react";
import { toast } from "sonner";

function MemberRow({
  member,
  onEdit,
  onDelete,
  memberSummary,
}: {
  member: { _id: any; name: string; role?: string };
  onEdit: (m: typeof member) => void;
  onDelete: (m: typeof member) => void;
  memberSummary: { percentage: number };
}) {
  return (
    <div className="flex items-center justify-between gap-3 p-3 rounded-2xl bg-card border border-border hover:border-primary/20 hover:shadow-sm transition-all duration-200 group">
      <div className="flex items-center gap-3 min-w-0 flex-1">
        <div className="flex items-center justify-center w-9 h-9 rounded-full bg-primary/10 text-primary font-semibold text-sm shrink-0">
          {member.name.charAt(0).toUpperCase()}
        </div>
        <div className="min-w-0">
          <p className="font-medium text-sm truncate">{member.name}</p>
          <div className="flex items-center gap-2">
            {member.role && (
              <span className="text-xs text-muted-foreground">{member.role}</span>
            )}
            <span className="text-xs text-muted-foreground">
              {memberSummary.percentage}% attendance
            </span>
          </div>
        </div>
      </div>
      <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
        <button
          onClick={() => onEdit(member)}
          className="p-2 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
          aria-label={`Edit ${member.name}`}
        >
          <Pencil className="w-3.5 h-3.5" />
        </button>
        <button
          onClick={() => onDelete(member)}
          className="p-2 rounded-lg text-muted-foreground hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors cursor-pointer"
          aria-label={`Delete ${member.name}`}
        >
          <Trash2 className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}

export function TeamManager() {
  const members = useQuery(api.members.getMembers);
  const allAttendance = useQuery(api.attendance.getAll);

  const addMemberMutation = useMutation(api.members.addMember);
  const updateMemberMutation = useMutation(api.members.updateMember);
  const deleteMemberMutation = useMutation(api.members.deleteMember);

  const [showForm, setShowForm] = useState(false);
  const [editingMember, setEditingMember] = useState<{ _id: any; name: string; role?: string } | null>(null);
  const [name, setName] = useState("");
  const [role, setRole] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<{ _id: any; name: string; role?: string } | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Calculate member summaries from all attendance records
  const memberSummaries = useMemo(() => {
    if (!members || !allAttendance) return new Map<string, { present: number; absent: number; late: number; total: number; percentage: number }>();

    const summaries = new Map<string, { present: number; absent: number; late: number; total: number; percentage: number }>();

    // Initialize all members
    for (const m of members) {
      summaries.set(m._id, { present: 0, absent: 0, late: 0, total: 0, percentage: 0 });
    }

    // Tally attendance records
    for (const rec of allAttendance) {
      const summary = summaries.get(rec.memberId);
      if (summary) {
        summary.total++;
        if (rec.status === "present") summary.present++;
        else if (rec.status === "absent") summary.absent++;
        else if (rec.status === "late") summary.late++;
      }
    }

    // Calculate percentages
    for (const [id, summary] of summaries) {
      summary.percentage = summary.total > 0 ? Math.round((summary.present / summary.total) * 100) : 0;
    }

    return summaries;
  }, [members, allAttendance]);

  useEffect(() => {
    if (showForm && inputRef.current) {
      inputRef.current.focus();
    }
  }, [showForm, editingMember]);

  function openAdd() {
    setEditingMember(null);
    setName("");
    setRole("");
    setShowForm(true);
  }

  function openEdit(m: { _id: any; name: string; role?: string }) {
    setEditingMember(m);
    setName(m.name);
    setRole(m.role ?? "");
    setShowForm(true);
  }

  function handleSave() {
    const trimmed = name.trim();
    if (!trimmed) {
      toast.error("Name is required");
      return;
    }
    if (editingMember) {
      updateMemberMutation({ id: editingMember._id, name: trimmed, role: role.trim() || undefined });
      toast.success(`${trimmed} updated`);
    } else {
      addMemberMutation({ name: trimmed, role: role.trim() || undefined });
      toast.success(`${trimmed} added to team`);
    }
    setShowForm(false);
    setName("");
    setRole("");
  }

  function handleDelete(m: { _id: any; name: string }) {
    deleteMemberMutation({ id: m._id });
    toast.success(`${m.name} removed`);
    setDeleteTarget(null);
  }

  function handleCancel() {
    setShowForm(false);
    setEditingMember(null);
    setName("");
    setRole("");
  }

  if (members === undefined) {
    return null; // Loading handled by parent
  }

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold">Team Members</h2>
          <p className="text-sm text-muted-foreground">
            {members.length} {members.length === 1 ? "member" : "members"}
          </p>
        </div>
        <button
          onClick={openAdd}
          className="flex items-center gap-2 px-4 py-2 rounded-xl bg-primary text-primary-foreground text-sm font-medium hover:opacity-90 transition-all active:scale-[0.98] cursor-pointer shadow-sm shadow-primary/20"
        >
          <Plus className="w-4 h-4" />
          Add Member
        </button>
      </div>

      {/* Add/Edit Form */}
      {showForm && (
        <div className="p-4 rounded-2xl bg-card border-2 border-primary/30 shadow-sm space-y-3 animate-in fade-in slide-in-from-top-2 duration-200">
          <h3 className="font-medium text-sm">
            {editingMember ? "Edit Member" : "New Member"}
          </h3>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="text-xs text-muted-foreground mb-1 block">Name *</label>
              <input
                ref={inputRef}
                value={name}
                onChange={(e) => setName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") handleSave();
                  if (e.key === "Escape") handleCancel();
                }}
                placeholder="e.g. Alex Chen"
                className="w-full px-3 py-2 rounded-xl bg-background border border-border text-sm placeholder:text-muted-foreground/60 focus:outline-none focus:ring-2 focus:ring-primary/40 transition-all"
              />
            </div>
            <div>
              <label className="text-xs text-muted-foreground mb-1 block">Role (optional)</label>
              <input
                value={role}
                onChange={(e) => setRole(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") handleSave();
                  if (e.key === "Escape") handleCancel();
                }}
                placeholder="e.g. Developer"
                className="w-full px-3 py-2 rounded-xl bg-background border border-border text-sm placeholder:text-muted-foreground/60 focus:outline-none focus:ring-2 focus:ring-primary/40 transition-all"
              />
            </div>
          </div>
          <div className="flex items-center gap-2 justify-end">
            <button
              onClick={handleCancel}
              className="px-3 py-1.5 rounded-lg text-sm text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              onClick={handleSave}
              className="flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-primary text-primary-foreground text-sm font-medium hover:opacity-90 transition-all active:scale-[0.98] cursor-pointer"
            >
              <Check className="w-3.5 h-3.5" />
              {editingMember ? "Save" : "Add"}
            </button>
          </div>
        </div>
      )}

      {/* Member List */}
      {members.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <div className="w-16 h-16 rounded-2xl bg-muted flex items-center justify-center mb-4">
            <UserPlus className="w-8 h-8 text-muted-foreground" />
          </div>
          <h3 className="font-semibold text-lg mb-1">No team members</h3>
          <p className="text-muted-foreground text-sm max-w-[260px]">
            Add your first team member to get started with attendance tracking.
          </p>
        </div>
      ) : (
        <div className="space-y-2">
          {members.map((member) => (
            <MemberRow
              key={member._id}
              member={member}
              onEdit={openEdit}
              onDelete={setDeleteTarget}
              memberSummary={memberSummaries.get(member._id) ?? { present: 0, absent: 0, late: 0, total: 0, percentage: 0 }}
            />
          ))}
        </div>
      )}

      {/* Delete Confirmation */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 animate-in fade-in duration-150">
          <div className="w-full max-w-sm p-5 rounded-2xl bg-card border border-border shadow-xl space-y-4 animate-in zoom-in-95 fade-in duration-200">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold">Remove Member</h3>
              <button
                onClick={() => setDeleteTarget(null)}
                className="p-1 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-sm text-muted-foreground">
              Remove <span className="font-medium text-foreground">{deleteTarget.name}</span> from the team?
              All their attendance records will be deleted too.
            </p>
            <div className="flex items-center gap-2 justify-end">
              <button
                onClick={() => setDeleteTarget(null)}
                className="px-3 py-1.5 rounded-lg text-sm text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={() => handleDelete(deleteTarget)}
                className="px-4 py-1.5 rounded-lg bg-red-500 text-white text-sm font-medium hover:bg-red-600 transition-colors active:scale-[0.98] cursor-pointer"
              >
                Remove
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
