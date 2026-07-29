"use client";

import { useState, useMemo } from "react";
import { useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import { cn } from "@/lib/utils";
import { useAppStore } from "@/lib/store";
import {
  format,
  startOfMonth,
  endOfMonth,
  eachDayOfInterval,
  startOfWeek,
  endOfWeek,
  addMonths,
  subMonths,
  isSameMonth,
  isToday,
  parseISO,
} from "date-fns";
import {
  ChevronLeft,
  ChevronRight,
  CalendarDays,
  Sun,
  Moon,
  Briefcase,
  Umbrella,
  Users,
} from "lucide-react";

type ViewType = "attendance" | "holidays" | "timeoff";

const dayLabels = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

/* ─── Day Cell ─── */
function DayCell({
  day,
  dateStr,
  isCurrentMonth,
  isWeekend,
  isHoliday,
  holidayName,
  hasTimeOff,
  maxTimeOff,
  attendanceSummary,
  onClick,
}: {
  day: Date;
  dateStr: string;
  isCurrentMonth: boolean;
  isWeekend: boolean;
  isHoliday: boolean;
  holidayName?: string;
  hasTimeOff: boolean;
  maxTimeOff: number;
  attendanceSummary: { present: number; absent: number; late: number };
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "relative flex flex-col items-center justify-start p-1 rounded-xl text-xs transition-all duration-150 min-h-[5.5rem] cursor-pointer border",
        isToday(day) && "ring-2 ring-primary/50",
        !isCurrentMonth && "opacity-30",
        isWeekend && !isHoliday && "bg-muted/40 border-muted",
        isHoliday && "bg-amber-50 dark:bg-amber-950/20 border-amber-200 dark:border-amber-800/40",
        isToday(day) ? "border-primary/40" : isHoliday ? "" : "border-transparent",
        "hover:border-primary/30 hover:bg-accent/50"
      )}
    >
      {/* Day number */}
      <span
        className={cn(
          "text-[0.65rem] font-semibold leading-none mb-1",
          isToday(day) && "text-primary",
          isWeekend && !isHoliday && "text-muted-foreground/60",
          isHoliday && "text-amber-700 dark:text-amber-400"
        )}
      >
        {format(day, "d")}
      </span>

      {/* Holiday name */}
      {isHoliday && holidayName && (
        <span className="text-[0.55rem] leading-tight text-amber-600 dark:text-amber-400 line-clamp-2 px-0.5 text-center">
          {holidayName}
        </span>
      )}

      {/* Time-off indicator */}
      {hasTimeOff && (
        <div className="flex items-center gap-0.5 mt-auto pt-1">
          {Array.from({ length: Math.min(maxTimeOff, 5) }).map((_, i) => (
            <div
              key={i}
              className="w-1.5 h-1.5 rounded-full bg-sky-500/70"
            />
          ))}
        </div>
      )}

      {/* Attendance dots */}
      {!isWeekend && !isHoliday && (attendanceSummary.present + attendanceSummary.absent + attendanceSummary.late) > 0 && (
        <div className="flex items-center gap-0.5 mt-auto pt-0.5">
          {attendanceSummary.absent > 0 && (
            <span className="w-1 h-1 rounded-full bg-red-400" />
          )}
          {attendanceSummary.late > 0 && (
            <span className="w-1 h-1 rounded-full bg-amber-400" />
          )}
          {attendanceSummary.present > 0 && (
            <span className="w-1 h-1 rounded-full bg-emerald-400" />
          )}
        </div>
      )}
    </button>
  );
}

/* ─── Main Calendar View ─── */
export function CalendarView({ tenantId }: { tenantId: any }) {
  const [currentMonth, setCurrentMonth] = useState(() => new Date());
  const [selectedDate, setSelectedDate] = useState(() => format(new Date(), "yyyy-MM-dd"));
  const [viewType, setViewType] = useState<ViewType>("attendance");
  const [filterMemberId, setFilterMemberId] = useState<string | null>(null);

  const currentMember = useAppStore((s) => s.currentMember);
  const isAdmin = currentMember?.role === "admin";

  // Fetch data
  const members = useQuery(api.members.getMembers, { tenantId });
  const allAttendance = useQuery(api.attendance.getAll, {
    tenantId,
    memberId: isAdmin ? undefined : currentMember?._id,
  });
  const holidays = useQuery(api.holidays.getHolidays, { tenantId });
  const weekendConfig = useQuery(api.settings.getWeekendConfig, { tenantId });
  const requests = useQuery(api.timeoff.getRequestsInRange, {
    tenantId,
    memberId: isAdmin
      ? filterMemberId ?? undefined
      : currentMember?._id,
    ...(() => {
      const monthStart = startOfMonth(currentMonth);
      const monthEnd = endOfMonth(currentMonth);
      return {
        startDate: format(monthStart, "yyyy-MM-dd"),
        endDate: format(monthEnd, "yyyy-MM-dd"),
      };
    })(),
  });

  // Calculate month grid
  const calendarDays = useMemo(() => {
    const monthStart = startOfMonth(currentMonth);
    const monthEnd = endOfMonth(currentMonth);
    const calStart = startOfWeek(monthStart);
    const calEnd = endOfWeek(monthEnd);
    return eachDayOfInterval({ start: calStart, end: calEnd });
  }, [currentMonth]);

  // Weekend set
  const weekendDays = useMemo(() => {
    if (!weekendConfig) return new Set([0, 6]);
    return new Set(weekendConfig.weekendDays);
  }, [weekendConfig]);

  // Build attendance lookup by date
  const attendanceByDate = useMemo(() => {
    const map = new Map<string, { present: number; absent: number; late: number; total: number }>();
    if (!allAttendance) return map;
    for (const rec of allAttendance) {
      const key = rec.date;
      const entry = map.get(key) ?? { present: 0, absent: 0, late: 0, total: 0 };
      if (rec.status === "present") entry.present++;
      else if (rec.status === "absent") entry.absent++;
      else if (rec.status === "late") entry.late++;
      entry.total++;
      map.set(key, entry);
    }
    return map;
  }, [allAttendance]);

  // Build holidays lookup
  const holidaysByDate = useMemo(() => {
    const map = new Map<string, { name: string; type: string }>();
    if (!holidays) return map;
    for (const h of holidays) {
      map.set(h.date, { name: h.name, type: h.type });
      // If recurring, also add for current year
      if (h.recurring && h.year !== currentMonth.getFullYear()) {
        const thisYearDate = `${currentMonth.getFullYear()}-${h.date.slice(5)}`;
        map.set(thisYearDate, { name: h.name, type: h.type });
      }
    }
    return map;
  }, [holidays, currentMonth]);

  // Count approved time-off per date
  const timeOffByDate = useMemo(() => {
    const map = new Map<string, number>();
    if (!requests) return map;
    for (const r of requests) {
      if (r.status !== "approved") continue;
      const start = new Date(r.startDate + "T12:00:00");
      const end = new Date(r.endDate + "T12:00:00");
      for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
        const key = format(d, "yyyy-MM-dd");
        map.set(key, (map.get(key) ?? 0) + 1);
      }
    }
    return map;
  }, [requests]);

  // Calculate max time-off count on any day this month (for indicator scaling)
  const maxTimeOffCount = useMemo(() => {
    let max = 0;
    for (const count of timeOffByDate.values()) {
      max = Math.max(max, count);
    }
    return max;
  }, [timeOffByDate]);

  const prevMonth = () => setCurrentMonth((m) => subMonths(m, 1));
  const nextMonth = () => setCurrentMonth((m) => addMonths(m, 1));
  const goToday = () => {
    const today = new Date();
    setCurrentMonth(today);
    setSelectedDate(format(today, "yyyy-MM-dd"));
  };

  // Loading state
  if (members === undefined || allAttendance === undefined) {
    return (
      <div className="flex items-center justify-center py-20 text-sm text-muted-foreground">
        Loading calendar...
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold">Calendar</h2>
          <p className="text-sm text-muted-foreground">
            {format(currentMonth, "MMMM yyyy")}
          </p>
        </div>
        <button
          onClick={goToday}
          className="px-3 py-1.5 rounded-lg text-sm font-medium text-primary hover:bg-primary/10 transition-colors"
        >
          Today
        </button>
      </div>

      {/* View type toggle */}
      <div className="flex gap-2">
        {([
          { id: "attendance" as const, label: "Attendance", icon: CalendarDays },
          { id: "holidays" as const, label: "Holidays", icon: Sun },
          { id: "timeoff" as const, label: "Time Off", icon: Umbrella },
        ]).map((v) => {
          const Icon = v.icon;
          return (
            <button
              key={v.id}
              onClick={() => setViewType(v.id)}
              className={cn(
                "flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium transition-all",
                viewType === v.id
                  ? "bg-primary text-primary-foreground shadow-sm"
                  : "bg-card border border-border text-muted-foreground hover:border-primary/30"
              )}
            >
              <Icon className="w-3.5 h-3.5" />
              {v.label}
            </button>
          );
        })}
      </div>

      {/* Member filter — shown in time-off view for admins */}
      {viewType === "timeoff" && isAdmin && members && (
        <div className="flex items-center gap-2">
          <Users className="w-4 h-4 text-muted-foreground" />
          <select
            value={filterMemberId ?? ""}
            onChange={(e) => setFilterMemberId(e.target.value || null)}
            className="flex-1 px-3 py-2 rounded-xl bg-background border border-border text-sm focus:outline-none focus:ring-2 focus:ring-primary/40 transition-all"
          >
            <option value="">All members</option>
            {members.map((m: any) => (
              <option key={m._id} value={m._id}>
                {m.name}
              </option>
            ))}
          </select>
        </div>
      )}

      {/* Month Navigation */}
      <div className="flex items-center justify-between p-1.5 rounded-xl bg-card border border-border">
        <button
          onClick={prevMonth}
          className="p-2 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>
        <span className="text-sm font-semibold">
          {format(currentMonth, "MMMM yyyy")}
        </span>
        <button
          onClick={nextMonth}
          className="p-2 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap items-center gap-3 text-[0.65rem] text-muted-foreground">
        <span className="flex items-center gap-1">
          <span className="w-2 h-2 rounded bg-emerald-400" /> Present
        </span>
        <span className="flex items-center gap-1">
          <span className="w-2 h-2 rounded bg-red-400" /> Absent
        </span>
        <span className="flex items-center gap-1">
          <span className="w-2 h-2 rounded bg-amber-400" /> Late
        </span>
        <span className="flex items-center gap-1">
          <span className="w-1.5 h-1.5 rounded-full bg-sky-500/70" /> Time Off
        </span>
        <span className="flex items-center gap-1">
          <span className="w-3 h-2 rounded bg-amber-200 dark:bg-amber-800/40" /> Holiday
        </span>
      </div>

      {/* Calendar Grid */}
      <div className="rounded-2xl bg-card border border-border p-3">
        {/* Day headers */}
        <div className="grid grid-cols-7 gap-1 mb-2">
          {dayLabels.map((label) => (
            <div
              key={label}
              className={cn(
                "text-center text-[0.6rem] font-semibold uppercase text-muted-foreground/60 py-1",
                weekendDays.has(dayLabels.indexOf(label)) && "text-muted-foreground/30"
              )}
            >
              {label}
            </div>
          ))}
        </div>

        {/* Days */}
        <div className="grid grid-cols-7 gap-1">
          {calendarDays.map((day) => {
            const dateStr = format(day, "yyyy-MM-dd");
            const isCurrentMonthFlag = isSameMonth(day, currentMonth);
            const isWeekend = weekendDays.has(day.getDay());
            const holiday = holidaysByDate.get(dateStr);
            const timeOffCount = timeOffByDate.get(dateStr) ?? 0;
            const attSummary = attendanceByDate.get(dateStr) ?? { present: 0, absent: 0, late: 0, total: 0 };

            // Only show holidays view highlights
            const showHoliday = viewType === "holidays" && !!holiday;
            const showTimeOff = viewType === "timeoff" && timeOffCount > 0;

            return (
              <DayCell
                key={dateStr}
                day={day}
                dateStr={dateStr}
                isCurrentMonth={isCurrentMonthFlag}
                isWeekend={isWeekend}
                isHoliday={!!holiday}
                holidayName={holiday?.name}
                hasTimeOff={timeOffCount > 0}
                maxTimeOff={Math.min(timeOffCount, 5)}
                attendanceSummary={attSummary}
                onClick={() => setSelectedDate(dateStr)}
              />
            );
          })}
        </div>
      </div>

      {/* Selected Date Details */}
      <div className="rounded-2xl bg-card border border-border p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold">
            {selectedDate
              ? format(parseISO(selectedDate), "EEEE, MMM d, yyyy")
              : "Select a date"}
          </h3>
          <span className={cn(
            "text-xs font-medium px-2 py-0.5 rounded-full",
            weekendDays.has(new Date(selectedDate + "T12:00:00").getDay())
              ? "bg-muted text-muted-foreground"
              : "bg-primary/10 text-primary"
          )}>
            {weekendDays.has(new Date(selectedDate + "T12:00:00").getDay())
              ? "Weekend"
              : "Working Day"}
          </span>
        </div>

        {/* Holiday info */}
        {holidaysByDate.has(selectedDate) && (
          <div className="flex items-center gap-2 text-sm text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/20 p-2 rounded-xl">
            <Sun className="w-4 h-4 shrink-0" />
            <span className="font-medium">{holidaysByDate.get(selectedDate)?.name}</span>
          </div>
        )}

        {/* Time-off info */}
        {timeOffByDate.has(selectedDate) && (
          <div className="flex items-center gap-2 text-sm text-sky-600 dark:text-sky-400 bg-sky-50 dark:bg-sky-950/20 p-2 rounded-xl">
            <Umbrella className="w-4 h-4 shrink-0" />
            <span>
              {filterMemberId || !isAdmin
                ? "On time off"
                : `${timeOffByDate.get(selectedDate)} member${timeOffByDate.get(selectedDate) !== 1 ? "s" : ""} on time off`}
            </span>
          </div>
        )}

        {/* Attendance summary */}
        {attendanceByDate.has(selectedDate) && (
          <div className="space-y-2">
            <p className="text-xs text-muted-foreground font-medium">Attendance</p>
            <div className="flex items-center gap-4 text-sm">
              <span className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-500" />
                Present: {attendanceByDate.get(selectedDate)?.present ?? 0}
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-red-500" />
                Absent: {attendanceByDate.get(selectedDate)?.absent ?? 0}
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-amber-500" />
                Late: {attendanceByDate.get(selectedDate)?.late ?? 0}
              </span>
            </div>
          </div>
        )}

        {!holidaysByDate.has(selectedDate) &&
          !timeOffByDate.has(selectedDate) &&
          !attendanceByDate.has(selectedDate) && (
          <p className="text-sm text-muted-foreground">No records for this date.</p>
        )}
      </div>
    </div>
  );
}
