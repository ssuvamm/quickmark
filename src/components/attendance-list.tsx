"use client";

import { useState, useMemo } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "../../convex/_generated/api";
import type { Id } from "../../convex/_generated/dataModel";
import { cn, iconButton, subtleButton } from "@/lib/utils";
import { format, parseISO } from "date-fns";
import { useAppStore } from "@/lib/store";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { toast } from "sonner";
import { Check, X, Clock, ArrowLeft, ArrowRight, Trash2, Sparkles, Loader2 } from "lucide-react";

type Status = "present" | "absent" | "late";

const STATUS_OPTIONS: {
  value: Status;
  label: string;
  Icon: typeof Check;
  active: string;
  idle: string;
}[] = [
  {
    value: "present",
    label: "Present",
    Icon: Check,
    active: "bg-emerald-100 dark:bg-emerald-900/40 text-emerald-600 dark:text-emerald-400",
    idle: "hover:text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/20",
  },
  {
    value: "late",
    label: "Late",
    Icon: Clock,
    active: "bg-amber-100 dark:bg-amber-900/40 text-amber-600 dark:text-amber-400",
    idle: "hover:text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-950/20",
  },
  {
    value: "absent",
    label: "Absent",
    Icon: X,
    active: "bg-red-100 dark:bg-red-900/40 text-red-600 dark:text-red-400",
    idle: "hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/20",
  },
];

export function AttendanceList({ tenantId }: { tenantId: Id<"tenants"> }) {
  const selectedDate = useAppStore((s) => s.selectedDate);
  const prevDay = useAppStore((s) => s.prevDay);
  const nextDay = useAppStore((s) => s.nextDay);
  const goToday = useAppStore((s) => s.goToday);
  const currentMember = useAppStore((s) => s.currentMember);
  const isAdminUser = currentMember?.role === "admin";

  const members = useQuery(api.members.getMembers, { tenantId });
  const attendance = useQuery(api.attendance.getByDate, {
    tenantId,
    date: selectedDate,
    memberId: isAdminUser ? undefined : currentMember?._id,
  });
  const markAttendance = useMutation(api.attendance.mark);
  const markAllPresent = useMutation(api.attendance.markAllPresent);
  const deleteRecord = useMutation(api.attendance.deleteRecord);

  const [markingAll, setMarkingAll] = useState(false);
  const [markingIds, setMarkingIds] = useState<Set<string>>(new Set());
  const [pendingDelete, setPendingDelete] = useState<{
    id: Id<"attendance">;
    memberName: string;
  } | null>(null);

  const today = format(new Date(), "yyyy-MM-dd");
  const isToday = selectedDate === today;
  const isFuture = selectedDate > today;
  const dayName = format(parseISO(selectedDate), "EEEE");

  // Members this view is responsible for: everyone for admins, just you otherwise.
  const visibleMembers = useMemo(
    () =>
      (members ?? []).filter(
        (m) => isAdminUser || m._id === currentMember?._id
      ),
    [members, isAdminUser, currentMember?._id]
  );

  // Build lookup: memberId -> record
  const attendanceMap = useMemo(() => {
    const map = new Map<string, { _id: Id<"attendance">; status: Status }>();
    for (const r of attendance ?? []) {
      map.set(r.memberId, { _id: r._id, status: r.status });
    }
    return map;
  }, [attendance]);

  // Only today and past dates can be marked
  const canMark = selectedDate <= today && selectedDate >= "2020-01-01";

  async function handleMark(memberId: Id<"members">, status: Status) {
    setMarkingIds((prev) => new Set(prev).add(memberId));
    try {
      await markAttendance({ tenantId, memberId, date: selectedDate, status });
    } catch {
      toast.error("Failed to mark attendance");
    } finally {
      setMarkingIds((prev) => {
        const next = new Set(prev);
        next.delete(memberId);
        return next;
      });
    }
  }

  async function handleMarkAll() {
    if (!members?.length) return;
    setMarkingAll(true);
    try {
      await markAllPresent({
        tenantId,
        date: selectedDate,
        memberIds: members.map((m) => m._id),
      });
      toast.success("All marked present");
    } catch {
      toast.error("Failed to mark all");
    } finally {
      setMarkingAll(false);
    }
  }

  async function handleDeleteAttendance() {
    if (!pendingDelete) return;
    const { id, memberName } = pendingDelete;
    setPendingDelete(null);
    try {
      await deleteRecord({ id });
      toast.success(`Removed attendance for ${memberName}`);
    } catch {
      toast.error("Failed to delete record");
    }
  }

  return (
    <div className="space-y-4">
      {/* Date Navigator */}
      <div className="flex items-center justify-between rounded-2xl bg-card border border-border p-3">
        <button onClick={prevDay} className={iconButton} aria-label="Previous day">
          <ArrowLeft className="w-4 h-4" />
        </button>
        <div className="text-center">
          <p className="text-lg font-semibold leading-tight">
            {format(parseISO(selectedDate), "MMM d, yyyy")}
          </p>
          <p className="text-xs text-muted-foreground flex items-center justify-center gap-1">
            {dayName}
            {isToday && (
              <span className="px-1.5 py-0.5 rounded-md bg-primary/10 text-primary text-[10px] font-medium">
                Today
              </span>
            )}
            {isFuture && <span className="text-amber-500 text-[10px]">Future</span>}
          </p>
        </div>
        <button
          onClick={nextDay}
          disabled={isToday}
          className={iconButton}
          aria-label="Next day"
        >
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>

      {/* Actions */}
      {canMark && visibleMembers.length > 0 && (
        <div className="flex gap-2">
          <button
            onClick={goToday}
            className={cn(
              subtleButton,
              isToday && "bg-primary/10 text-primary border-transparent"
            )}
          >
            Today
          </button>
          {isAdminUser && (
            <button
              onClick={handleMarkAll}
              disabled={markingAll}
              className={subtleButton}
            >
              {markingAll ? (
                <Loader2 className="w-3 h-3 animate-spin" />
              ) : (
                <Sparkles className="w-3 h-3" />
              )}
              Mark All Present
            </button>
          )}
        </div>
      )}

      {/* Info for future dates */}
      {isFuture && (
        <div className="p-4 rounded-2xl bg-card border border-border text-center">
          <Clock className="w-8 h-8 text-muted-foreground mx-auto mb-2" />
          <p className="text-sm text-muted-foreground">
            Can&apos;t mark attendance for future dates.
          </p>
        </div>
      )}

      {/* Member list */}
      {members === undefined ? (
        <div className="space-y-2">
          {Array.from({ length: 6 }).map((_, i) => (
            <div
              key={i}
              className="h-16 rounded-2xl bg-card border border-border animate-pulse"
            />
          ))}
        </div>
      ) : visibleMembers.length === 0 ? (
        <div className="p-8 rounded-2xl bg-card border border-border text-center">
          <p className="text-sm text-muted-foreground">
            {isAdminUser
              ? "No team members yet. Add some in the Team tab."
              : "Your account isn't linked to this team yet."}
          </p>
        </div>
      ) : (
        <div className="space-y-2">
          {visibleMembers.map((member) => {
            const record = attendanceMap.get(member._id);
            const currentStatus = record?.status;
            const isLoading = markingIds.has(member._id);
            return (
              <div
                key={member._id}
                className={cn(
                  "flex items-center gap-2 p-3 rounded-2xl border border-border transition-colors",
                  currentStatus === "present" && "border-emerald-200 dark:border-emerald-900/30 bg-emerald-50/50 dark:bg-emerald-950/10",
                  currentStatus === "absent" && "border-red-200 dark:border-red-900/30 bg-red-50/50 dark:bg-red-950/10",
                  currentStatus === "late" && "border-amber-200 dark:border-amber-900/30 bg-amber-50/50 dark:bg-amber-950/10",
                  !currentStatus && "bg-card"
                )}
              >
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-sm truncate">{member.name}</p>
                  <p className="text-xs text-muted-foreground truncate">
                    {currentStatus
                      ? currentStatus.charAt(0).toUpperCase() + currentStatus.slice(1)
                      : "Not marked"}
                  </p>
                </div>

                {/* Status buttons (only if can mark) */}
                {canMark && (
                  <div
                    className="flex items-center gap-1.5 shrink-0"
                    role="group"
                    aria-label={`Attendance for ${member.name}`}
                  >
                    {STATUS_OPTIONS.map(({ value, label, Icon, active, idle }) => (
                      <button
                        key={value}
                        onClick={() => handleMark(member._id, value)}
                        disabled={isLoading}
                        className={cn(
                          iconButton,
                          currentStatus === value ? active : idle
                        )}
                        title={label}
                        aria-label={`Mark ${member.name} ${label.toLowerCase()}`}
                        aria-pressed={currentStatus === value}
                      >
                        <Icon className="w-4 h-4" />
                      </button>
                    ))}

                    {/* Admin delete */}
                    {isAdminUser && record && (
                      <button
                        onClick={() =>
                          setPendingDelete({
                            id: record._id,
                            memberName: member.name,
                          })
                        }
                        disabled={isLoading}
                        className={cn(
                          iconButton,
                          "hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/20"
                        )}
                        title="Clear attendance record"
                        aria-label={`Clear attendance record for ${member.name}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Summary — counted over the members this view actually shows, so a
          non-admin sees "1 / 1 marked" rather than "1 / 12". */}
      {attendance && visibleMembers.length > 0 && (
        <div className="flex items-center justify-around p-3 rounded-2xl bg-card border border-border text-xs text-muted-foreground">
          {STATUS_OPTIONS.map(({ value, label, Icon }) => (
            <span key={value} className="flex items-center gap-1" title={label}>
              <Icon
                className={cn(
                  "w-3 h-3",
                  value === "present" && "text-emerald-500",
                  value === "late" && "text-amber-500",
                  value === "absent" && "text-red-500"
                )}
              />{" "}
              {attendance.filter((r) => r.status === value).length}
            </span>
          ))}
          <span className="text-muted-foreground/50">|</span>
          <span>
            {attendanceMap.size} / {visibleMembers.length} marked
          </span>
        </div>
      )}

      <ConfirmDialog
        open={pendingDelete !== null}
        onOpenChange={(open) => !open && setPendingDelete(null)}
        title="Clear attendance record?"
        description={`${pendingDelete?.memberName ?? "This member"} will go back to "Not marked" for ${format(parseISO(selectedDate), "MMM d, yyyy")}.`}
        confirmLabel="Clear"
        onConfirm={handleDeleteAttendance}
      />
    </div>
  );
}
