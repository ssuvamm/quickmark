"use client";

import { useState, useEffect } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "../../convex/_generated/api";
import { cn } from "@/lib/utils";
import { Check, X, Clock, CheckCheck, Users } from "lucide-react";
import { format, isToday, subDays, addDays } from "date-fns";

type Status = "present" | "absent" | "late";

/* ─── Status Button ─── */
function StatusButton({
  status,
  current,
  onSelect,
  memberIndex,
}: {
  status: Status;
  current: Status | undefined;
  onSelect: (s: Status) => void;
  memberIndex: number;
}) {
  const isActive = current === status;

  const config: Record<Status, { label: string; icon: typeof Check; activeClass: string; baseClass: string }> = {
    present: {
      label: "Present",
      icon: Check,
      activeClass: "bg-emerald-500 text-white shadow-md shadow-emerald-200 dark:shadow-emerald-900/40",
      baseClass: "text-emerald-600 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/30",
    },
    absent: {
      label: "Absent",
      icon: X,
      activeClass: "bg-red-500 text-white shadow-md shadow-red-200 dark:shadow-red-900/40",
      baseClass: "text-red-500 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30",
    },
    late: {
      label: "Late",
      icon: Clock,
      activeClass: "bg-amber-500 text-white shadow-md shadow-amber-200 dark:shadow-amber-900/40",
      baseClass: "text-amber-600 dark:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-950/30",
    },
  };

  const c = config[status];
  const Icon = c.icon;

  return (
    <button
      onClick={() => onSelect(status)}
      aria-label={`${c.label} for member ${memberIndex + 1}. Keyboard shortcut: ${status === "present" ? "P" : status === "absent" ? "A" : "L"}`}
      className={cn(
        "flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-sm font-medium transition-all duration-150 cursor-pointer select-none min-w-[72px]",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
        "active:scale-95",
        isActive ? c.activeClass : c.baseClass
      )}
    >
      <Icon className="w-4 h-4" />
      <span className="hidden sm:inline">{c.label}</span>
    </button>
  );
}

/* ─── Attendance Row ─── */
function AttendanceRow({
  member,
  index,
  isFocused,
  onFocus,
  statusForDate,
  defaultStatus,
  onMark,
}: {
  member: { _id: any; name: string; role?: string };
  index: number;
  isFocused: boolean;
  onFocus: () => void;
  statusForDate: Status | undefined;
  defaultStatus: Status;
  onMark: (memberId: any, status: Status) => void;
}) {
  const status = statusForDate ?? defaultStatus;

  return (
    <div
      onClick={onFocus}
      className={cn(
        "flex items-center justify-between gap-3 p-3 rounded-2xl transition-all duration-200 cursor-pointer group",
        "bg-card border border-border",
        isFocused
          ? "ring-2 ring-primary/40 shadow-sm border-primary/30"
          : "hover:border-primary/20 hover:shadow-sm"
      )}
    >
      {/* Member Info */}
      <div className="flex items-center gap-3 min-w-0 flex-1">
        <div className="flex items-center justify-center w-9 h-9 rounded-full bg-primary/10 text-primary font-semibold text-sm shrink-0">
          {member.name.charAt(0).toUpperCase()}
        </div>
        <div className="min-w-0">
          <p className="font-medium text-sm truncate">{member.name}</p>
          {member.role && (
            <p className="text-xs text-muted-foreground truncate">{member.role}</p>
          )}
        </div>
      </div>

      {/* Status Buttons */}
      <div className="flex items-center gap-1.5 shrink-0">
        <StatusButton
          status="present"
          current={status}
          onSelect={() => onMark(member._id, "present")}
          memberIndex={index}
        />
        <StatusButton
          status="absent"
          current={status}
          onSelect={() => onMark(member._id, "absent")}
          memberIndex={index}
        />
        <StatusButton
          status="late"
          current={status}
          onSelect={() => onMark(member._id, "late")}
          memberIndex={index}
        />
      </div>
    </div>
  );
}

/* ─── Quick Summary Badge ─── */
function QuickSummary({
  members,
  selectedDate,
  attendanceRecords,
}: {
  members: any[];
  selectedDate: string;
  attendanceRecords: any[];
}) {
  // Build lookup map
  const lookup = new Map<string, Status>();
  for (const rec of attendanceRecords) {
    lookup.set(rec.memberId, rec.status);
  }

  let present = 0;
  let absent = 0;
  let late = 0;
  for (const m of members) {
    const s = lookup.get(m._id);
    if (s === "present") present++;
    else if (s === "absent") absent++;
    else if (s === "late") late++;
    else present++; // default = present
  }
  const unmarked = members.length - present - absent - late;

  return (
    <div className="flex items-center gap-3 text-xs font-medium">
      <span className="flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
        <span className="w-2 h-2 rounded-full bg-emerald-500" />
        {present}
      </span>
      <span className="flex items-center gap-1 text-red-500 dark:text-red-400">
        <span className="w-2 h-2 rounded-full bg-red-500" />
        {absent}
      </span>
      <span className="flex items-center gap-1 text-amber-600 dark:text-amber-400">
        <span className="w-2 h-2 rounded-full bg-amber-500" />
        {late}
      </span>
      {unmarked > 0 && (
        <span className="flex items-center gap-1 text-muted-foreground">
          <span className="w-2 h-2 rounded-full bg-muted-foreground/40" />
          {unmarked} unmarked
        </span>
      )}
    </div>
  );
}

/* ─── Main Attendance List ─── */
export function AttendanceList() {
  const members = useQuery(api.members.getMembers);
  const [selectedDate, setSelectedDate] = useState(() =>
    format(new Date(), "yyyy-MM-dd")
  );
  const attendanceRecords = useQuery(api.attendance.getByDate, {
    date: selectedDate,
  });
  const [defaultStatus, setDefaultStatus] = useState<Status>("present");
  const [focusedIndex, setFocusedIndex] = useState(0);

  const markMutation = useMutation(api.attendance.mark);
  const markAllPresentMutation = useMutation(api.attendance.markAllPresent);

  // Build status lookup map
  const statusLookup = new Map<string, Status>();
  if (attendanceRecords) {
    for (const rec of attendanceRecords) {
      statusLookup.set(rec.memberId, rec.status);
    }
  }

  const displayDate = (() => {
    try {
      const d = new Date(selectedDate + "T12:00:00");
      return { formatted: format(d, "EEEE, MMM d"), isToday: isToday(d) };
    } catch {
      return { formatted: selectedDate, isToday: false };
    }
  })();

  function prevDay() {
    setSelectedDate(
      format(subDays(new Date(selectedDate + "T12:00:00"), 1), "yyyy-MM-dd")
    );
  }

  function nextDay() {
    setSelectedDate(
      format(addDays(new Date(selectedDate + "T12:00:00"), 1), "yyyy-MM-dd")
    );
  }

  function goToday() {
    setSelectedDate(format(new Date(), "yyyy-MM-dd"));
  }

  function handleMark(memberId: any, status: Status) {
    markMutation({ memberId, date: selectedDate, status });
  }

  function handleMarkAllPresent() {
    if (members && members.length > 0) {
      markAllPresentMutation({
        date: selectedDate,
        memberIds: members.map((m) => m._id),
      });
    }
  }

  // Keyboard shortcuts
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      )
        return;

      const member = members?.[focusedIndex];
      if (!member) return;

      switch (e.key.toLowerCase()) {
        case "p":
          handleMark(member._id, "present");
          break;
        case "a":
          handleMark(member._id, "absent");
          break;
        case "l":
          handleMark(member._id, "late");
          break;
        case "arrowdown":
          e.preventDefault();
          setFocusedIndex((i) =>
            members ? Math.min(i + 1, members.length - 1) : i
          );
          break;
        case "arrowup":
          e.preventDefault();
          setFocusedIndex((i) => Math.max(i - 1, 0));
          break;
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [focusedIndex, members, selectedDate]);

  if (members === undefined) {
    return null; // Loading handled by parent
  }

  if (members.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center">
        <div className="w-16 h-16 rounded-2xl bg-muted flex items-center justify-center mb-4">
          <Users className="w-8 h-8 text-muted-foreground" />
        </div>
        <h3 className="font-semibold text-lg mb-1">No team members yet</h3>
        <p className="text-muted-foreground text-sm max-w-[240px]">
          Add your team members first, then start marking attendance.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-3">
          <h2 className="text-lg font-semibold">{displayDate.formatted}</h2>
          {displayDate.isToday && (
            <span className="px-2 py-0.5 rounded-full bg-primary/10 text-primary text-xs font-medium">
              Today
            </span>
          )}
        </div>
        <QuickSummary
          members={members}
          selectedDate={selectedDate}
          attendanceRecords={attendanceRecords ?? []}
        />
      </div>

      {/* Date Switcher */}
      <div className="flex items-center justify-between p-1.5 rounded-xl bg-card border border-border">
        <button
          onClick={prevDay}
          className="px-3 py-1.5 rounded-lg text-sm text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
        >
          ← Prev
        </button>
        <button
          onClick={goToday}
          className="px-3 py-1.5 rounded-lg text-sm font-medium text-primary hover:bg-primary/10 transition-colors"
        >
          Today
        </button>
        <button
          onClick={nextDay}
          className="px-3 py-1.5 rounded-lg text-sm text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
        >
          Next →
        </button>
      </div>

      {/* Actions */}
      <div className="flex items-center justify-between gap-2">
        <button
          onClick={handleMarkAllPresent}
          className="flex items-center gap-2 px-4 py-2 rounded-xl bg-primary text-primary-foreground text-sm font-medium hover:opacity-90 transition-all active:scale-[0.98] cursor-pointer shadow-sm shadow-primary/20"
        >
          <CheckCheck className="w-4 h-4" />
          Mark All Present
        </button>

        {/* Default Status Toggle */}
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <span>Default:</span>
          <button
            onClick={() => setDefaultStatus("present")}
            className={cn(
              "px-2 py-1 rounded-lg text-xs font-medium transition-colors cursor-pointer",
              defaultStatus === "present"
                ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                : "hover:bg-muted"
            )}
          >
            Present
          </button>
          <button
            onClick={() => setDefaultStatus("absent")}
            className={cn(
              "px-2 py-1 rounded-lg text-xs font-medium transition-colors cursor-pointer",
              defaultStatus === "absent"
                ? "bg-red-500/15 text-red-600 dark:text-red-400"
                : "hover:bg-muted"
            )}
          >
            Absent
          </button>
        </div>
      </div>

      {/* Keyboard hint */}
      <div className="hidden md:flex items-center gap-4 text-xs text-muted-foreground px-1">
        <span className="flex items-center gap-1">
          <kbd className="px-1.5 py-0.5 rounded bg-muted border border-border font-mono text-[10px]">↑↓</kbd>
          Navigate
        </span>
        <span className="flex items-center gap-1">
          <kbd className="px-1.5 py-0.5 rounded bg-muted border border-border font-mono text-[10px]">P</kbd>
          Present
        </span>
        <span className="flex items-center gap-1">
          <kbd className="px-1.5 py-0.5 rounded bg-muted border border-border font-mono text-[10px]">A</kbd>
          Absent
        </span>
        <span className="flex items-center gap-1">
          <kbd className="px-1.5 py-0.5 rounded bg-muted border border-border font-mono text-[10px]">L</kbd>
          Late
        </span>
      </div>

      {/* Attendance Rows */}
      <div className="space-y-2">
        {members.map((member, index) => (
          <AttendanceRow
            key={member._id}
            member={member}
            index={index}
            isFocused={index === focusedIndex}
            onFocus={() => setFocusedIndex(index)}
            statusForDate={statusLookup.get(member._id)}
            defaultStatus={defaultStatus}
            onMark={handleMark}
          />
        ))}
      </div>

      {/* Footer hint */}
      <p className="text-center text-xs text-muted-foreground pt-2">
        Auto-saved instantly • No submit needed
      </p>
    </div>
  );
}
