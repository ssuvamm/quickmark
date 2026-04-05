"use client";

import { useState, useMemo } from "react";
import { useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import { cn } from "@/lib/utils";
import {
  ChevronLeft,
  ChevronRight,
  Download,
  CalendarDays,
  Check,
  X,
  Clock,
} from "lucide-react";
import { format, subDays } from "date-fns";
import { toast } from "sonner";

type Status = "present" | "absent" | "late";

const statusConfig: Record<
  Status,
  { label: string; icon: typeof Check; color: string }
> = {
  present: {
    label: "Present",
    icon: Check,
    color: "text-emerald-600 dark:text-emerald-400",
  },
  absent: {
    label: "Absent",
    icon: X,
    color: "text-red-500 dark:text-red-400",
  },
  late: {
    label: "Late",
    icon: Clock,
    color: "text-amber-600 dark:text-amber-400",
  },
};

function StatusBadge({ status }: { status: Status }) {
  const c = statusConfig[status];
  const Icon = c.icon;
  return (
    <span className={cn("inline-flex items-center gap-1 text-xs font-medium", c.color)}>
      <Icon className="w-3 h-3" />
      {c.label}
    </span>
  );
}

function WeeklySummary({
  selectedDate,
  members,
  allAttendance,
}: {
  selectedDate: string;
  members: any[];
  allAttendance: any[];
}) {
  const memberIds = new Set(members.map((m) => m._id));
  const date = new Date(selectedDate + "T12:00:00");

  let present = 0;
  let absent = 0;
  let late = 0;
  let total = 0;

  for (let i = 0; i < 7; i++) {
    const dk = format(subDays(date, i), "yyyy-MM-dd");
    for (const rec of allAttendance) {
      if (rec.date === dk && memberIds.has(rec.memberId)) {
        total++;
        if (rec.status === "present") present++;
        else if (rec.status === "absent") absent++;
        else if (rec.status === "late") late++;
      }
    }
  }

  const pct = total > 0 ? Math.round((present / total) * 100) : 0;

  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
      <div className="p-3 rounded-xl bg-card border border-border text-center">
        <p className="text-2xl font-bold text-primary">{pct}%</p>
        <p className="text-xs text-muted-foreground">Attendance</p>
      </div>
      <div className="p-3 rounded-xl bg-card border border-border text-center">
        <p className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">{present}</p>
        <p className="text-xs text-muted-foreground">Present</p>
      </div>
      <div className="p-3 rounded-xl bg-card border border-border text-center">
        <p className="text-2xl font-bold text-red-500 dark:text-red-400">{absent}</p>
        <p className="text-xs text-muted-foreground">Absent</p>
      </div>
      <div className="p-3 rounded-xl bg-card border border-border text-center">
        <p className="text-2xl font-bold text-amber-600 dark:text-amber-400">{late}</p>
        <p className="text-xs text-muted-foreground">Late</p>
      </div>
    </div>
  );
}

export function HistoryView() {
  const members = useQuery(api.members.getMembers);
  const allAttendance = useQuery(api.attendance.getAll);

  // Derive unique dates with records, sorted descending
  const datesWithRecords = useMemo(() => {
    if (!allAttendance) return [];
    const dates = new Set(allAttendance.map((r) => r.date));
    return Array.from(dates).sort().reverse();
  }, [allAttendance]);

  const [selectedDate, setSelectedDate] = useState(() => {
    return format(new Date(), "yyyy-MM-dd");
  });

  // Get records for the selected date
  const dayHistory = useMemo(() => {
    if (!allAttendance) return new Map<string, Status>();
    const map = new Map<string, Status>();
    for (const rec of allAttendance) {
      if (rec.date === selectedDate) {
        map.set(rec.memberId, rec.status);
      }
    }
    return map;
  }, [allAttendance, selectedDate]);

  const displayDate = (() => {
    try {
      return format(new Date(selectedDate + "T12:00:00"), "EEEE, MMM d, yyyy");
    } catch {
      return selectedDate;
    }
  })();

  function prevDate() {
    const idx = datesWithRecords.indexOf(selectedDate);
    if (idx < datesWithRecords.length - 1) {
      setSelectedDate(datesWithRecords[idx + 1]);
    }
  }

  function nextDate() {
    const idx = datesWithRecords.indexOf(selectedDate);
    if (idx > 0) {
      setSelectedDate(datesWithRecords[idx - 1]);
    }
  }

  function exportCSV() {
    if (!members || !allAttendance || datesWithRecords.length === 0) {
      toast.error("No data to export");
      return;
    }

    const sortedDates = [...datesWithRecords].sort();
    const header = ["Date", ...members.map((m) => m.name + (m.role ? ` (${m.role})` : ""))].join(",");
    const rows = sortedDates.map((d) => {
      const dateLabel = (() => {
        try {
          return format(new Date(d + "T12:00:00"), "yyyy-MM-dd");
        } catch {
          return d;
        }
      })();
      const cells = members.map((m) => {
        const rec = allAttendance.find(
          (r) => r.date === d && r.memberId === m._id
        );
        const status = rec ? rec.status : null;
        return status ? status.charAt(0).toUpperCase() + status.slice(1) : "N/A";
      });
      return [dateLabel, ...cells].join(",");
    });

    const csv = [header, ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `attendance-${format(new Date(), "yyyy-MM-dd")}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("CSV exported successfully");
  }

  const currentIdx = datesWithRecords.indexOf(selectedDate);
  const hasPrev = currentIdx < datesWithRecords.length - 1;
  const hasNext = currentIdx > 0;

  const historyEntries = useMemo(() => {
    if (!members) return [];
    return members
      .map((m) => {
        const status = dayHistory.get(m._id);
        if (!status) return null;
        return { member: m, status };
      })
      .filter(Boolean) as { member: (typeof members)[0]; status: Status }[];
  }, [members, dayHistory]);

  if (members === undefined || allAttendance === undefined) {
    return null; // Loading handled by parent
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div>
          <h2 className="text-lg font-semibold">History</h2>
          <p className="text-sm text-muted-foreground">
            {datesWithRecords.length} {datesWithRecords.length === 1 ? "day" : "days"} recorded
          </p>
        </div>
        <button
          onClick={exportCSV}
          className="flex items-center gap-2 px-4 py-2 rounded-xl bg-primary text-primary-foreground text-sm font-medium hover:opacity-90 transition-all active:scale-[0.98] cursor-pointer shadow-sm shadow-primary/20"
        >
          <Download className="w-4 h-4" />
          Export CSV
        </button>
      </div>

      {/* Weekly Summary */}
      <WeeklySummary
        selectedDate={selectedDate}
        members={members}
        allAttendance={allAttendance}
      />

      {/* Date Navigator */}
      <div className="flex items-center justify-between p-1.5 rounded-xl bg-card border border-border">
        <button
          onClick={prevDate}
          disabled={!hasPrev}
          className={cn(
            "px-3 py-1.5 rounded-lg text-sm transition-colors cursor-pointer",
            hasPrev
              ? "text-muted-foreground hover:text-foreground hover:bg-muted"
              : "text-muted-foreground/30 cursor-not-allowed"
          )}
        >
          <ChevronLeft className="w-4 h-4" />
        </button>
        <span className="text-sm font-medium px-2">{displayDate}</span>
        <button
          onClick={nextDate}
          disabled={!hasNext}
          className={cn(
            "px-3 py-1.5 rounded-lg text-sm transition-colors cursor-pointer",
            hasNext
              ? "text-muted-foreground hover:text-foreground hover:bg-muted"
              : "text-muted-foreground/30 cursor-not-allowed"
          )}
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>

      {/* Day Records */}
      {historyEntries.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-12 text-center">
          <div className="w-14 h-14 rounded-2xl bg-muted flex items-center justify-center mb-3">
            <CalendarDays className="w-7 h-7 text-muted-foreground" />
          </div>
          <p className="text-muted-foreground text-sm">No records for this date</p>
        </div>
      ) : (
        <div className="space-y-2">
          {historyEntries.map(({ member, status }) => (
            <div
              key={member._id}
              className="flex items-center justify-between gap-3 p-3 rounded-2xl bg-card border border-border"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="flex items-center justify-center w-8 h-8 rounded-full bg-primary/10 text-primary font-semibold text-xs shrink-0">
                  {member.name.charAt(0).toUpperCase()}
                </div>
                <div className="min-w-0">
                  <p className="font-medium text-sm truncate">{member.name}</p>
                  {member.role && (
                    <p className="text-xs text-muted-foreground truncate">{member.role}</p>
                  )}
                </div>
              </div>
              <StatusBadge status={status} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
