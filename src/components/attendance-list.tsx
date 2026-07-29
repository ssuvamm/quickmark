"use client";

import { useState, useMemo } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "../../convex/_generated/api";
import { cn } from "@/lib/utils";
import { format, parseISO } from "date-fns";
import { useAppStore } from "@/lib/store";
import { toast } from "sonner";
import { Check, X, Clock, ArrowLeft, ArrowRight, Trash2, Sparkles, Loader2 } from "lucide-react";

export function AttendanceList({ tenantId }: { tenantId: any }) {
  const selectedDate = useAppStore((s) => s.selectedDate);
  const setSelectedDate = useAppStore((s) => s.setSelectedDate);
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

  const isToday = selectedDate === format(new Date(), "yyyy-MM-dd");
  const isFuture = selectedDate > format(new Date(), "yyyy-MM-dd");
  const dayName = format(parseISO(selectedDate), "EEEE");

  // Build lookup: memberId -> status
  const attendanceMap = useMemo(() => {
    const map = new Map<string, string>();
    if (attendance) {
      for (const r of attendance) {
        map.set(r.memberId, r.status);
      }
    }
    return map;
  }, [attendance]);

  // Only show today and past dates
  const canMark =
    selectedDate <= format(new Date(), "yyyy-MM-dd") &&
    selectedDate >= "2020-01-01";

  async function handleMark(memberId: any, status: "present" | "absent" | "late") {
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
    if (!members) return;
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

  async function handleDeleteAttendance(recordId: string, memberName: string) {
    try {
      await deleteRecord({ id: recordId as any });
      toast.success(`Removed attendance for ${memberName}`);
    } catch {
      toast.error("Failed to delete record");
    }
  }

  return (
    <div className="space-y-4">
      {/* Date Navigator */}
      <div className="flex items-center justify-between rounded-2xl bg-card border border-border p-3">
        <button
          onClick={prevDay}
          className="w-9 h-9 rounded-xl flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-all cursor-pointer"
        >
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
          className="w-9 h-9 rounded-xl flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-all disabled:opacity-30 cursor-pointer"
        >
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>

      {/* Actions */}
      {canMark && members && members.length > 0 && (
        <div className="flex gap-2">
          <button
            onClick={goToday}
            className={cn(
              "px-3 py-1.5 rounded-xl text-xs font-medium transition-all cursor-pointer",
              isToday
                ? "bg-primary/10 text-primary"
                : "bg-card border border-border text-muted-foreground hover:text-foreground"
            )}
          >
            Today
          </button>
          {isAdminUser && (
            <button
              onClick={handleMarkAll}
              disabled={markingAll}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-card border border-border text-xs font-medium text-muted-foreground hover:text-foreground transition-all disabled:opacity-50 cursor-pointer"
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
      ) : members.length === 0 ? (
        <div className="p-8 rounded-2xl bg-card border border-border text-center">
          <p className="text-sm text-muted-foreground">
            No team members yet. Add some in the Team tab.
          </p>
        </div>
      ) : (
        <div className="space-y-2">
          {members
            .filter((m: any) => isAdminUser || m._id === currentMember?._id)
            .map((member) => {
            const currentStatus = attendanceMap.get(member._id);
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
                  <div className="flex items-center gap-1.5 flex-shrink-0">
                    <button
                      onClick={() => handleMark(member._id, "present")}
                      disabled={isLoading}
                      className={cn(
                        "w-9 h-9 rounded-xl flex items-center justify-center transition-all cursor-pointer disabled:opacity-50",
                        currentStatus === "present"
                          ? "bg-emerald-100 dark:bg-emerald-900/40 text-emerald-600 dark:text-emerald-400"
                          : "text-muted-foreground hover:text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/20"
                      )}
                      title="Present"
                    >
                      <Check className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleMark(member._id, "late")}
                      disabled={isLoading}
                      className={cn(
                        "w-9 h-9 rounded-xl flex items-center justify-center transition-all cursor-pointer disabled:opacity-50",
                        currentStatus === "late"
                          ? "bg-amber-100 dark:bg-amber-900/40 text-amber-600 dark:text-amber-400"
                          : "text-muted-foreground hover:text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-950/20"
                      )}
                      title="Late"
                    >
                      <Clock className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleMark(member._id, "absent")}
                      disabled={isLoading}
                      className={cn(
                        "w-9 h-9 rounded-xl flex items-center justify-center transition-all cursor-pointer disabled:opacity-50",
                        currentStatus === "absent"
                          ? "bg-red-100 dark:bg-red-900/40 text-red-600 dark:text-red-400"
                          : "text-muted-foreground hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/20"
                      )}
                      title="Absent"
                    >
                      <X className="w-4 h-4" />
                    </button>

                    {/* Admin delete */}
                    {isAdminUser && currentStatus && (
                      <button
                        onClick={() =>
                          handleDeleteAttendance(
                            attendance?.find((r) => r.memberId === member._id)?._id ?? "",
                            member.name
                          )
                        }
                        disabled={isLoading}
                        className="w-9 h-9 rounded-xl flex items-center justify-center text-muted-foreground hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/20 transition-all cursor-pointer disabled:opacity-50"
                        title="Delete attendance record"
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

      {/* Summary */}
      {attendance && members && (
        <div className="flex items-center justify-around p-3 rounded-2xl bg-card border border-border text-xs text-muted-foreground">
          <span className="flex items-center gap-1">
            <Check className="w-3 h-3 text-emerald-500" />{" "}
            {attendance.filter((r) => r.status === "present").length}
          </span>
          <span className="flex items-center gap-1">
            <Clock className="w-3 h-3 text-amber-500" />{" "}
            {attendance.filter((r) => r.status === "late").length}
          </span>
          <span className="flex items-center gap-1">
            <X className="w-3 h-3 text-red-500" />{" "}
            {attendance.filter((r) => r.status === "absent").length}
          </span>
          <span className="text-muted-foreground/50">|</span>
          <span>
            {attendance.length} / {members.length} marked
          </span>
        </div>
      )}
    </div>
  );
}
