"use client";

import { useState, useMemo } from "react";
import { useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  ChevronLeft,
  ChevronRight,
  Download,
  CalendarDays,
  Check,
  X,
  Clock,
} from "lucide-react";
import {
  format,
  subDays,
  startOfMonth,
  endOfMonth,
  startOfWeek,
  endOfWeek,
  eachDayOfInterval,
  parseISO,
} from "date-fns";
import { toast } from "sonner";

type Status = "present" | "absent" | "late";
type ViewMode = "day" | "week" | "month";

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

function getAttendanceCounts(records: any[], memberIds: Set<string>) {
  let present = 0;
  let absent = 0;
  let late = 0;

  for (const record of records) {
    if (!memberIds.has(record.memberId)) continue;
    if (record.status === "present") present++;
    else if (record.status === "absent") absent++;
    else if (record.status === "late") late++;
  }

  return { present, absent, late, total: present + absent + late };
}

function SummaryGrid({
  present,
  absent,
  late,
  total,
}: {
  present: number;
  absent: number;
  late: number;
  total: number;
}) {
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
  const [selectedDate, setSelectedDate] = useState(() => format(new Date(), "yyyy-MM-dd"));
  const [selectedView, setSelectedView] = useState<ViewMode>("day");

  const datesWithRecords = useMemo(() => {
    if (!allAttendance) return [];
    const dates = new Set(allAttendance.map((r) => r.date));
    return Array.from(dates).sort().reverse();
  }, [allAttendance]);

  const memberIds = useMemo(() => {
    if (!members) return new Set<string>();
    return new Set(members.map((m) => m._id));
  }, [members]);

  const attendanceByDate = useMemo(() => {
    const map = new Map<string, any[]>();
    if (!allAttendance) return map;
    for (const record of allAttendance) {
      const set = map.get(record.date) ?? [];
      set.push(record);
      map.set(record.date, set);
    }
    return map;
  }, [allAttendance]);

  const selectedDateObj = useMemo(() => {
    try {
      return parseISO(selectedDate);
    } catch {
      return new Date();
    }
  }, [selectedDate]);

  const displayDate = useMemo(() => {
    try {
      return format(selectedDateObj, "EEEE, MMM d, yyyy");
    } catch {
      return selectedDate;
    }
  }, [selectedDateObj, selectedDate]);

  const currentIdx = datesWithRecords.indexOf(selectedDate);
  const hasPrev = currentIdx !== -1 && currentIdx < datesWithRecords.length - 1;
  const hasNext = currentIdx > 0;

  const weekStart = useMemo(
    () => startOfWeek(selectedDateObj, { weekStartsOn: 1 }),
    [selectedDateObj]
  );
  const weekEnd = useMemo(
    () => endOfWeek(selectedDateObj, { weekStartsOn: 1 }),
    [selectedDateObj]
  );
  const weekDays = useMemo(
    () => eachDayOfInterval({ start: weekStart, end: weekEnd }),
    [weekStart, weekEnd]
  );

  const monthStart = useMemo(() => startOfMonth(selectedDateObj), [selectedDateObj]);
  const monthEnd = useMemo(() => endOfMonth(selectedDateObj), [selectedDateObj]);
  const monthDays = useMemo(
    () => eachDayOfInterval({ start: monthStart, end: monthEnd }),
    [monthStart, monthEnd]
  );

  const dayHistory = useMemo(() => {
    const map = new Map<string, Status>();
    const records = attendanceByDate.get(selectedDate) ?? [];
    for (const rec of records) {
      map.set(rec.memberId, rec.status);
    }
    return map;
  }, [attendanceByDate, selectedDate]);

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

  const weekSummary = useMemo(() => {
    const records: any[] = [];
    for (const day of weekDays) {
      const key = format(day, "yyyy-MM-dd");
      const dayRecords = attendanceByDate.get(key);
      if (dayRecords) records.push(...dayRecords);
    }
    return getAttendanceCounts(records, memberIds);
  }, [attendanceByDate, memberIds, weekDays]);

  const monthSummary = useMemo(() => {
    const records: any[] = [];
    for (const day of monthDays) {
      const key = format(day, "yyyy-MM-dd");
      const dayRecords = attendanceByDate.get(key);
      if (dayRecords) records.push(...dayRecords);
    }
    return getAttendanceCounts(records, memberIds);
  }, [attendanceByDate, memberIds, monthDays]);

  const weekCounts = useMemo(
    () =>
      weekDays.map((day) => {
        const key = format(day, "yyyy-MM-dd");
        return {
          date: key,
          label: format(day, "EEE d"),
          counts: getAttendanceCounts(attendanceByDate.get(key) ?? [], memberIds),
        };
      }),
    [attendanceByDate, memberIds, weekDays]
  );

  const monthCounts = useMemo(
    () =>
      monthDays.map((day) => {
        const key = format(day, "yyyy-MM-dd");
        const counts = getAttendanceCounts(attendanceByDate.get(key) ?? [], memberIds);
        return {
          date: key,
          label: format(day, "d"),
          counts,
          hasRecord: counts.total > 0,
        };
      }),
    [attendanceByDate, memberIds, monthDays]
  );

  function prevDate() {
    if (!hasPrev) return;
    setSelectedDate(datesWithRecords[currentIdx + 1]);
  }

  function nextDate() {
    if (!hasNext) return;
    setSelectedDate(datesWithRecords[currentIdx - 1]);
  }

  function exportCSV() {
    if (!members || !allAttendance || datesWithRecords.length === 0) {
      toast.error("No data to export");
      return;
    }

    const sortedDates = [...datesWithRecords].sort();
    const header = ["Date", ...members.map((m) => m.name + (m.role ? ` (${m.role})` : ""))].join(",");
    const rows = sortedDates.map((d) => {
      const cells = members.map((m) => {
        const rec = allAttendance.find((r) => r.date === d && r.memberId === m._id);
        const status = rec ? rec.status : null;
        return status ? status.charAt(0).toUpperCase() + status.slice(1) : "N/A";
      });
      return [d, ...cells].join(",");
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

  if (members === undefined || allAttendance === undefined) {
    return null;
  }

  return (
    <div className="space-y-5">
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

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        <div className="p-3 rounded-xl bg-card border border-border text-center">
          <p className="text-2xl font-bold text-primary">{weekSummary.total > 0 ? Math.round((weekSummary.present / weekSummary.total) * 100) : 0}%</p>
          <p className="text-xs text-muted-foreground">This week</p>
        </div>
        <div className="p-3 rounded-xl bg-card border border-border text-center">
          <p className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">{weekSummary.present}</p>
          <p className="text-xs text-muted-foreground">Present</p>
        </div>
        <div className="p-3 rounded-xl bg-card border border-border text-center">
          <p className="text-2xl font-bold text-red-500 dark:text-red-400">{weekSummary.absent}</p>
          <p className="text-xs text-muted-foreground">Absent</p>
        </div>
        <div className="p-3 rounded-xl bg-card border border-border text-center">
          <p className="text-2xl font-bold text-amber-600 dark:text-amber-400">{weekSummary.late}</p>
          <p className="text-xs text-muted-foreground">Late</p>
        </div>
      </div>

      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between p-1.5 rounded-xl bg-card border border-border">
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="ghost"
            size="icon"
            onClick={prevDate}
            disabled={!hasPrev}
            className={cn(hasPrev ? "" : "opacity-40")}
          >
            <ChevronLeft className="w-4 h-4" />
          </Button>

          <Popover>
            <PopoverTrigger asChild>
              <Button variant="outline" size="default" className="gap-2">
                <CalendarDays className="w-4 h-4" />
                {displayDate}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0">
              <Calendar
                mode="single"
                selected={parseISO(selectedDate)}
                onSelect={(day) => {
                  if (day) setSelectedDate(format(day, "yyyy-MM-dd"));
                }}
              />
            </PopoverContent>
          </Popover>

          <Button
            variant="ghost"
            size="icon"
            onClick={nextDate}
            disabled={!hasNext}
            className={cn(hasNext ? "" : "opacity-40")}
          >
            <ChevronRight className="w-4 h-4" />
          </Button>
        </div>

        <div className="flex flex-wrap gap-2">
          {(["day", "week", "month"] as const).map((view) => (
            <button
              key={view}
              type="button"
              onClick={() => setSelectedView(view)}
              className={cn(
                "rounded-full px-3 py-1.5 text-sm font-medium transition",
                selectedView === view
                  ? "bg-primary text-primary-foreground"
                  : "bg-muted text-muted-foreground hover:bg-muted/80"
              )}
            >
              {view.charAt(0).toUpperCase() + view.slice(1)}
            </button>
          ))}
        </div>
      </div>

      {selectedView === "day" && (
        <>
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
        </>
      )}

      {selectedView === "week" && (
        <div className="space-y-4">
          <SummaryGrid {...weekSummary} />
          <div className="space-y-3">
            {weekCounts.map(({ date, label, counts }) => (
              <button
                key={date}
                type="button"
                onClick={() => setSelectedDate(date)}
                className={cn(
                  "w-full rounded-2xl border p-3 text-left transition",
                  date === selectedDate
                    ? "border-primary bg-primary/10"
                    : "border-border bg-card hover:border-primary"
                )}
              >
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="text-sm font-semibold">{label}</p>
                    <p className="text-xs text-muted-foreground mt-1">{counts.total} record{counts.total === 1 ? "" : "s"}</p>
                  </div>
                  <div className="flex flex-wrap gap-2 text-[0.72rem]">
                    <span className="rounded-full bg-emerald-100 text-emerald-700 px-2 py-1">P {counts.present}</span>
                    <span className="rounded-full bg-red-100 text-red-700 px-2 py-1">A {counts.absent}</span>
                    <span className="rounded-full bg-amber-100 text-amber-700 px-2 py-1">L {counts.late}</span>
                  </div>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      {selectedView === "month" && (
        <div className="space-y-4">
          <SummaryGrid {...monthSummary} />
          <div className="grid grid-cols-7 gap-2">
            {monthCounts.map(({ date, label, counts, hasRecord }) => (
              <button
                key={date}
                type="button"
                onClick={() => setSelectedDate(date)}
                className={cn(
                  "min-h-[5rem] rounded-2xl border p-2 text-left transition",
                  date === selectedDate
                    ? "border-primary bg-primary/10"
                    : hasRecord
                    ? "border-border bg-card hover:border-primary"
                    : "border-transparent bg-background text-muted-foreground"
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold">{label}</span>
                  {hasRecord && (
                    <span className="rounded-full bg-muted px-2 py-0.5 text-[0.7rem] uppercase">{counts.total}</span>
                  )}
                </div>
                {hasRecord ? (
                  <div className="mt-2 space-y-1 text-[0.72rem] text-muted-foreground">
                    <div>Present: {counts.present}</div>
                    <div>Absent: {counts.absent}</div>
                    <div>Late: {counts.late}</div>
                  </div>
                ) : (
                  <p className="mt-2 text-[0.72rem] text-muted-foreground">No data</p>
                )}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
