"use client";

import { useState, useMemo } from "react";
import { useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import { cn } from "@/lib/utils";
import { useAppStore } from "@/lib/store";
import {
  format,
  startOfWeek,
  endOfWeek,
  startOfMonth,
  endOfMonth,
  eachDayOfInterval,
  parseISO,
} from "date-fns";
import {
  ChevronLeft,
  ChevronRight,
  Download,
  Check,
  X,
  Clock,
  Filter,
} from "lucide-react";

type ViewMode = "day" | "week" | "month";

export function HistoryView({ tenantId }: { tenantId: any }) {
  const currentMember = useAppStore((s) => s.currentMember);
  const isAdminUser = currentMember?.role === "admin";

  const [viewMode, setViewMode] = useState<ViewMode>("week");
  const [viewDate, setViewDate] = useState(new Date());
  const [memberFilter, setMemberFilter] = useState<string>(
    isAdminUser ? "all" : (currentMember?._id ?? "all")
  );
  const [statusFilter, setStatusFilter] = useState<string>("all");

  const members = useQuery(api.members.getMembers, { tenantId });
  const allRecords = useQuery(api.attendance.getAll, {
    tenantId,
    memberId: isAdminUser ? undefined : currentMember?._id,
  });

  // Compute date range based on view mode
  const { startDate, endDate, dateRange } = useMemo(() => {
    let start: Date, end: Date;
    if (viewMode === "day") {
      start = viewDate;
      end = viewDate;
    } else if (viewMode === "week") {
      start = startOfWeek(viewDate, { weekStartsOn: 1 });
      end = endOfWeek(viewDate, { weekStartsOn: 1 });
    } else {
      start = startOfMonth(viewDate);
      end = endOfMonth(viewDate);
    }
    const days = eachDayOfInterval({ start, end });
    return {
      startDate: format(start, "yyyy-MM-dd"),
      endDate: format(end, "yyyy-MM-dd"),
      dateRange: days,
    };
  }, [viewMode, viewDate]);

  // Filter records
  const records = useMemo(() => {
    if (!allRecords) return [];
    let filtered = allRecords.filter(
      (r) => r.date >= startDate && r.date <= endDate
    );
    if (memberFilter !== "all") {
      filtered = filtered.filter((r) => r.memberId === memberFilter);
    }
    if (statusFilter !== "all") {
      filtered = filtered.filter((r) => r.status === statusFilter);
    }
    return filtered;
  }, [allRecords, startDate, endDate, memberFilter, statusFilter]);

  // Build matrix: memberId x dateStr -> status
  const matrix = useMemo(() => {
    const m = new Map<string, Map<string, string>>();
    for (const r of records) {
      if (!m.has(r.memberId)) m.set(r.memberId, new Map());
      m.get(r.memberId)!.set(r.date, r.status);
    }
    return m;
  }, [records]);

  const dateStrs = dateRange.map((d) => format(d, "yyyy-MM-dd"));

  function navigate(delta: number) {
    const d = new Date(viewDate);
    if (viewMode === "day") d.setDate(d.getDate() + delta);
    else if (viewMode === "week") d.setDate(d.getDate() + delta * 7);
    else d.setMonth(d.getMonth() + delta);
    setViewDate(d);
  }

  function goToday() {
    setViewDate(new Date());
  }

  function exportCSV() {
    if (!members || !records.length) return;
    const header = [
      "Date",
      "Member",
      "Department",
      "Status",
      "Timestamp",
    ].join(",");
    const rows = records
      .map((r) => {
        const member = members.find(
          (m) => m._id === r.memberId
        );
        return [
          r.date,
          member?.name ?? "Unknown",
          member?.department ?? "",
          r.status,
          new Date(r.updatedAt).toLocaleString(),
        ]
          .map((v) => `"${v}"`)
          .join(",");
      })
      .join("\n");
    const blob = new Blob([header + "\n" + rows], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `attendance-${startDate}-${endDate}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const statusIcon = (s: string) => {
    switch (s) {
      case "present":
        return <Check className="w-3.5 h-3.5 text-emerald-500" />;
      case "late":
        return <Clock className="w-3.5 h-3.5 text-amber-500" />;
      case "absent":
        return <X className="w-3.5 h-3.5 text-red-500" />;
      default:
        return null;
    }
  };

  const summary = useMemo(() => {
    if (!records.length) return null;
    return {
      total: records.length,
      present: records.filter((r) => r.status === "present").length,
      late: records.filter((r) => r.status === "late").length,
      absent: records.filter((r) => r.status === "absent").length,
    };
  }, [records]);

  const viewLabel =
    viewMode === "day"
      ? format(viewDate, "MMM d, yyyy")
      : viewMode === "week"
      ? `${format(dateRange[0], "MMM d")} – ${format(
          dateRange[dateRange.length - 1],
          "MMM d, yyyy"
        )}`
      : format(viewDate, "MMMM yyyy");

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold">Attendance History</h2>
        {records.length > 0 && (
          <button
            onClick={exportCSV}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-card border border-border text-xs font-medium text-muted-foreground hover:text-foreground transition-all cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            CSV
          </button>
        )}
      </div>

      {/* Navigation */}
      <div className="flex items-center justify-between rounded-2xl bg-card border border-border p-2">
        <div className="flex items-center gap-1">
          <button
            onClick={() => navigate(-1)}
            className="w-8 h-8 rounded-xl flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-all cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button onClick={goToday} className="px-2 py-1 rounded-lg text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-all cursor-pointer">
            Today
          </button>
          <button
            onClick={() => navigate(1)}
            className="w-8 h-8 rounded-xl flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-all cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
        <div className="flex items-center gap-1">
          {(["day", "week", "month"] as ViewMode[]).map((vm) => (
            <button
              key={vm}
              onClick={() => setViewMode(vm)}
              className={cn(
                "px-2.5 py-1 rounded-lg text-xs font-medium transition-all cursor-pointer",
                viewMode === vm
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              {vm.charAt(0).toUpperCase() + vm.slice(1)}
            </button>
          ))}
        </div>
      </div>

      {/* View label */}
      <p className="text-sm font-medium text-center">{viewLabel}</p>

      {/* Filters */}
      <div className="flex items-center gap-2 flex-wrap">
        <Filter className="w-3.5 h-3.5 text-muted-foreground" />
        {isAdminUser && (
          <select
            value={memberFilter}
            onChange={(e) => setMemberFilter(e.target.value)}
            className="px-2.5 py-1.5 rounded-xl bg-card border border-border text-xs focus:outline-none focus:ring-2 focus:ring-primary/40 cursor-pointer"
          >
            <option value="all">All Members</option>
            {members?.map((m) => (
              <option key={m._id} value={m._id}>
                {m.name}
              </option>
            ))}
          </select>
        )}
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-2.5 py-1.5 rounded-xl bg-card border border-border text-xs focus:outline-none focus:ring-2 focus:ring-primary/40 cursor-pointer"
        >
          <option value="all">All Status</option>
          <option value="present">Present</option>
          <option value="late">Late</option>
          <option value="absent">Absent</option>
        </select>
      </div>

      {/* Summary */}
      {summary && (
        <div className="flex items-center justify-around p-3 rounded-2xl bg-card border border-border text-xs text-muted-foreground">
          <span className="flex items-center gap-1">
            <Check className="w-3 h-3 text-emerald-500" />{" "}
            {summary.present}
          </span>
          <span className="flex items-center gap-1">
            <Clock className="w-3 h-3 text-amber-500" /> {summary.late}
          </span>
          <span className="flex items-center gap-1">
            <X className="w-3 h-3 text-red-500" /> {summary.absent}
          </span>
          <span className="text-muted-foreground/50">|</span>
          <span>
            {summary.present + summary.late + summary.absent} total
          </span>
        </div>
      )}

      {/* Matrix table */}
      <div className="overflow-x-auto rounded-2xl border border-border">
        <table className="w-full text-xs">
          <thead>
            <tr className="bg-muted/50">
              <th className="text-left p-2.5 font-medium text-muted-foreground sticky left-0 bg-muted/50 z-10">
                Member
              </th>
              {dateStrs.map((ds) => (
                <th
                  key={ds}
                  className={cn(
                    "p-2.5 text-center font-medium text-muted-foreground min-w-[2.5rem]",
                    ds === format(new Date(), "yyyy-MM-dd") &&
                      "text-primary"
                  )}
                >
                  <span className="block">{format(parseISO(ds), "E")}</span>
                  <span className="block">{format(parseISO(ds), "d")}</span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {members === undefined ? (
              <tr>
                <td colSpan={dateStrs.length + 1} className="p-8 text-center text-muted-foreground">
                  Loading...
                </td>
              </tr>
            ) : members.length === 0 ? (
              <tr>
                <td colSpan={dateStrs.length + 1} className="p-8 text-center text-muted-foreground">
                  No team members found.
                </td>
              </tr>
            ) : (
              members.map((member) => {
                const memberRecords = matrix.get(member._id);
                return (
                  <tr
                    key={member._id}
                    className="border-t border-border hover:bg-muted/30 transition-colors"
                  >
                    <td className="p-2.5 font-medium sticky left-0 bg-background z-10">
                      <div className="flex items-center gap-2">
                        <span className="w-6 h-6 rounded-full bg-primary/10 flex items-center justify-center text-[10px] font-bold text-primary flex-shrink-0">
                          {member.name.charAt(0)}
                        </span>
                        <span className="truncate max-w-[120px]">
                          {member.name}
                        </span>
                      </div>
                    </td>
                    {dateStrs.map((ds) => {
                      const status = memberRecords?.get(ds);
                      return (
                        <td
                          key={ds}
                          className={cn(
                            "p-2 text-center",
                            ds === format(new Date(), "yyyy-MM-dd") &&
                              "bg-primary/[0.03]"
                          )}
                        >
                          {status ? (
                            <span className="flex justify-center">
                              {statusIcon(status)}
                            </span>
                          ) : (
                            <span className="text-muted-foreground/30">
                              &ndash;
                            </span>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
