"use client";

import { useState, useMemo } from "react";
import { useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import type { Id } from "../../convex/_generated/dataModel";
import { cn, focusRing, fieldInput, iconButtonSm } from "@/lib/utils";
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

const VIEW_TYPES: {
  id: ViewType;
  label: string;
  hint: string;
  icon: typeof CalendarDays;
}[] = [
  {
    id: "attendance",
    label: "Attendance",
    hint: "Days with attendance marked",
    icon: CalendarDays,
  },
  {
    id: "holidays",
    label: "Holidays",
    hint: "Public and company holidays",
    icon: Sun,
  },
  {
    id: "timeoff",
    label: "Time Off",
    hint: "Approved time off",
    icon: Umbrella,
  },
];

const dayLabels = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

/* ─── Day Cell ─── */
function DayCell({
  day,
  isCurrentMonth,
  isSelected,
  isWeekend,
  isHoliday,
  holidayName,
  timeOffCount,
  showHolidayName,
  showTimeOff,
  showAttendance,
  attendanceSummary,
  onClick,
}: {
  day: Date;
  isCurrentMonth: boolean;
  isSelected: boolean;
  isWeekend: boolean;
  isHoliday: boolean;
  holidayName?: string;
  timeOffCount: number;
  showHolidayName: boolean;
  showTimeOff: boolean;
  showAttendance: boolean;
  attendanceSummary: { present: number; absent: number; late: number };
  onClick: () => void;
}) {
  const marked =
    attendanceSummary.present + attendanceSummary.absent + attendanceSummary.late;

  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={isSelected}
      aria-label={format(day, "EEEE, MMMM d, yyyy")}
      className={cn(
        "relative flex flex-col items-center justify-start p-1 rounded-xl text-xs transition-all duration-150 min-h-22 cursor-pointer border",
        focusRing,
        !isCurrentMonth && "opacity-30",
        isWeekend && !isHoliday && "bg-muted/40 border-muted",
        isHoliday && "bg-amber-50 dark:bg-amber-950/20 border-amber-200 dark:border-amber-800/40",
        !isHoliday && !isWeekend && "border-transparent",
        isToday(day) && "border-primary/40",
        isSelected && "ring-2 ring-primary/60",
        !isSelected && isToday(day) && "ring-2 ring-primary/25",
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

      {/* Holiday name — only spelled out in the Holidays view */}
      {isHoliday && holidayName && showHolidayName && (
        <span className="text-[0.55rem] leading-tight text-amber-600 dark:text-amber-400 line-clamp-2 px-0.5 text-center">
          {holidayName}
        </span>
      )}

      {/* Time-off indicator */}
      {showTimeOff && timeOffCount > 0 && (
        <div
          className="flex items-center gap-0.5 mt-auto pt-1"
          title={`${timeOffCount} on time off`}
        >
          {Array.from({ length: Math.min(timeOffCount, 5) }).map((_, i) => (
            <div key={i} className="w-1.5 h-1.5 rounded-full bg-sky-500/70" />
          ))}
          {timeOffCount > 5 && (
            <span className="text-[0.5rem] text-sky-600 dark:text-sky-400 leading-none">
              +{timeOffCount - 5}
            </span>
          )}
        </div>
      )}

      {/* Attendance dots */}
      {showAttendance && !isWeekend && !isHoliday && marked > 0 && (
        <div
          className="flex items-center gap-0.5 mt-auto pt-0.5"
          title={`${attendanceSummary.present} present · ${attendanceSummary.late} late · ${attendanceSummary.absent} absent`}
        >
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
export function CalendarView({ tenantId }: { tenantId: Id<"tenants"> }) {
  const [currentMonth, setCurrentMonth] = useState(() => new Date());
  const [selectedDate, setSelectedDate] = useState(() => format(new Date(), "yyyy-MM-dd"));
  const [viewType, setViewType] = useState<ViewType>("attendance");
  const [filterMemberId, setFilterMemberId] = useState<Id<"members"> | null>(
    null
  );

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
    memberId: isAdmin ? filterMemberId ?? undefined : currentMember?._id,
    startDate: format(startOfMonth(currentMonth), "yyyy-MM-dd"),
    endDate: format(endOfMonth(currentMonth), "yyyy-MM-dd"),
  });

  // Calculate month grid — the visible grid spills into the neighbouring months
  const calendarDays = useMemo(
    () =>
      eachDayOfInterval({
        start: startOfWeek(startOfMonth(currentMonth)),
        end: endOfWeek(endOfMonth(currentMonth)),
      }),
    [currentMonth]
  );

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

  const selectedIsWeekend = weekendDays.has(parseISO(selectedDate).getDay());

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
            {VIEW_TYPES.find((v) => v.id === viewType)?.hint}
          </p>
        </div>
        <button
          onClick={goToday}
          className={cn(
            "px-3 py-1.5 rounded-lg text-sm font-medium text-primary hover:bg-primary/10 transition-colors cursor-pointer",
            focusRing
          )}
        >
          Today
        </button>
      </div>

      {/* View type toggle */}
      <div className="flex gap-2" role="group" aria-label="Calendar view">
        {VIEW_TYPES.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => setViewType(id)}
            aria-pressed={viewType === id}
            className={cn(
              "flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium transition-all cursor-pointer",
              focusRing,
              viewType === id
                ? "bg-primary text-primary-foreground shadow-sm"
                : "bg-card border border-border text-muted-foreground hover:border-primary/30"
            )}
          >
            <Icon className="w-3.5 h-3.5" />
            {label}
          </button>
        ))}
      </div>

      {/* Member filter — shown in time-off view for admins */}
      {viewType === "timeoff" && isAdmin && members && (
        <div className="flex items-center gap-2">
          <Users className="w-4 h-4 text-muted-foreground" />
          <select
            value={filterMemberId ?? ""}
            onChange={(e) =>
              setFilterMemberId((e.target.value as Id<"members">) || null)
            }
            aria-label="Filter time off by member"
            className={cn(fieldInput, "flex-1")}
          >
            <option value="">All members</option>
            {members.map((m) => (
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
          className={iconButtonSm}
          aria-label="Previous month"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>
        <span className="text-sm font-semibold" aria-live="polite">
          {format(currentMonth, "MMMM yyyy")}
        </span>
        <button
          onClick={nextMonth}
          className={iconButtonSm}
          aria-label="Next month"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>

      {/* Legend — only the markers the current view actually draws */}
      <div className="flex flex-wrap items-center gap-3 text-[0.65rem] text-muted-foreground">
        {viewType === "attendance" && (
          <>
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded bg-emerald-400" /> Present
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded bg-amber-400" /> Late
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded bg-red-400" /> Absent
            </span>
          </>
        )}
        {viewType === "timeoff" && (
          <span className="flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-sky-500/70" /> Approved time off
          </span>
        )}
        <span className="flex items-center gap-1">
          <span className="w-3 h-2 rounded bg-amber-200 dark:bg-amber-800/40" /> Holiday
        </span>
        <span className="flex items-center gap-1">
          <span className="w-3 h-2 rounded bg-muted-foreground/25" /> Weekend
        </span>
      </div>

      {/* Calendar Grid */}
      <div className="rounded-2xl bg-card border border-border p-3">
        {/* Day headers */}
        <div className="grid grid-cols-7 gap-1 mb-2">
          {dayLabels.map((label, i) => (
            <div
              key={label}
              className={cn(
                "text-center text-[0.6rem] font-semibold uppercase text-muted-foreground/60 py-1",
                weekendDays.has(i) && "text-muted-foreground/30"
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

            return (
              <DayCell
                key={dateStr}
                day={day}
                isCurrentMonth={isCurrentMonthFlag}
                isSelected={dateStr === selectedDate}
                isWeekend={isWeekend}
                isHoliday={!!holiday}
                holidayName={holiday?.name}
                timeOffCount={timeOffCount}
                showHolidayName={viewType === "holidays"}
                showTimeOff={viewType === "timeoff"}
                showAttendance={viewType === "attendance"}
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
            {format(parseISO(selectedDate), "EEEE, MMM d, yyyy")}
          </h3>
          <span className={cn(
            "text-xs font-medium px-2 py-0.5 rounded-full",
            selectedIsWeekend
              ? "bg-muted text-muted-foreground"
              : "bg-primary/10 text-primary"
          )}>
            {selectedIsWeekend ? "Weekend" : "Working Day"}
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
