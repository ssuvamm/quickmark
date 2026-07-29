"use client";

import { useState, useMemo, useRef, useEffect } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "../../convex/_generated/api";
import type { Id } from "../../convex/_generated/dataModel";
import { cn, fieldInput, focusRing, primaryButton } from "@/lib/utils";
import { format, parseISO, differenceInCalendarDays } from "date-fns";
import {
  Plus,
  X,
  Check,
  Clock,
  Umbrella,
  Heart,
  User,
  AlertCircle,
  Loader2,
} from "lucide-react";
import { toast } from "sonner";
import { useAppStore } from "@/lib/store";

type RequestType = "vacation" | "sick" | "personal" | "other";
type ViewTab = "request" | "pending" | "history";

const typeConfig: Record<RequestType, { label: string; icon: typeof Umbrella; color: string }> = {
  vacation: { label: "Vacation", icon: Umbrella, color: "text-sky-600 dark:text-sky-400" },
  sick: { label: "Sick Leave", icon: Heart, color: "text-red-500 dark:text-red-400" },
  personal: { label: "Personal", icon: User, color: "text-purple-600 dark:text-purple-400" },
  other: { label: "Other", icon: AlertCircle, color: "text-muted-foreground" },
};

const statusConfig = {
  pending: { label: "Pending", class: "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400" },
  approved: { label: "Approved", class: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400" },
  rejected: { label: "Rejected", class: "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400" },
};

/* ─── Request Form ─── */
function RequestForm({
  members,
  currentMemberId,
  onSubmit,
  onCancel,
}: {
  members: { _id: Id<"members">; name: string }[];
  currentMemberId?: Id<"members">;
  onSubmit: (data: {
    memberId: Id<"members">;
    startDate: string;
    endDate: string;
    type: RequestType;
    reason: string;
  }) => void;
  onCancel: () => void;
}) {
  const [memberId, setMemberId] = useState<Id<"members"> | "">(
    currentMemberId ?? members[0]?._id ?? ""
  );
  const [startDate, setStartDate] = useState(format(new Date(), "yyyy-MM-dd"));
  const [endDate, setEndDate] = useState(format(new Date(), "yyyy-MM-dd"));
  const [type, setType] = useState<RequestType>("vacation");
  const [reason, setReason] = useState("");
  const startRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    startRef.current?.focus();
  }, []);

  const dayCount = useMemo(() => {
    try {
      return differenceInCalendarDays(parseISO(endDate), parseISO(startDate)) + 1;
    } catch {
      return 0;
    }
  }, [startDate, endDate]);

  function handleSubmit() {
    if (!memberId) {
      toast.error("Please select a team member");
      return;
    }
    if (!startDate || !endDate) {
      toast.error("Please select dates");
      return;
    }
    if (endDate < startDate) {
      toast.error("End date must be after start date");
      return;
    }

    onSubmit({ memberId, startDate, endDate, type, reason: reason.trim() });
  }

  return (
    <div className="p-4 rounded-2xl bg-card border-2 border-primary/30 shadow-sm space-y-3 animate-in fade-in slide-in-from-top-2 duration-200">
      <h3 className="font-medium text-sm">New Time-Off Request</h3>

      <div className="grid gap-3 sm:grid-cols-2">
        {/* Member (only visible for admins) */}
        {!currentMemberId && (
          <div>
            <label
              htmlFor="timeoff-member"
              className="text-xs text-muted-foreground mb-1 block"
            >
              Team Member *
            </label>
            <select
              id="timeoff-member"
              value={memberId}
              onChange={(e) => setMemberId(e.target.value as Id<"members">)}
              className={fieldInput}
            >
              {members.map((m) => (
                <option key={m._id} value={m._id}>
                  {m.name}
                </option>
              ))}
            </select>
          </div>
        )}

        {/* Type */}
        <div>
          <label
            htmlFor="timeoff-type"
            className="text-xs text-muted-foreground mb-1 block"
          >
            Leave Type *
          </label>
          <select
            id="timeoff-type"
            value={type}
            onChange={(e) => setType(e.target.value as RequestType)}
            className={fieldInput}
          >
            <option value="vacation">Vacation</option>
            <option value="sick">Sick Leave</option>
            <option value="personal">Personal</option>
            <option value="other">Other</option>
          </select>
        </div>

        {/* Start Date */}
        <div>
          <label
            htmlFor="timeoff-start"
            className="text-xs text-muted-foreground mb-1 block"
          >
            Start Date *
          </label>
          <input
            id="timeoff-start"
            ref={startRef}
            type="date"
            value={startDate}
            onChange={(e) => {
              setStartDate(e.target.value);
              if (e.target.value > endDate) setEndDate(e.target.value);
            }}
            className={fieldInput}
          />
        </div>

        {/* End Date */}
        <div>
          <label
            htmlFor="timeoff-end"
            className="text-xs text-muted-foreground mb-1 block"
          >
            End Date *
          </label>
          <input
            id="timeoff-end"
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            min={startDate}
            className={fieldInput}
          />
        </div>

        {/* Duration */}
        <div className="sm:col-span-2">
          <div className="text-xs text-muted-foreground mb-1">
            Duration: <span className="font-medium text-foreground">{Math.max(dayCount, 0)} day{Math.max(dayCount, 0) !== 1 ? "s" : ""}</span>
          </div>
        </div>

        {/* Reason */}
        <div className="sm:col-span-2">
          <label className="text-xs text-muted-foreground mb-1 block">Reason (optional)</label>
          <textarea
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Brief description..."
            rows={2}
            className="w-full px-3 py-2 rounded-xl bg-background border border-border text-sm placeholder:text-muted-foreground/60 focus:outline-none focus:ring-2 focus:ring-primary/40 transition-all resize-none"
          />
        </div>
      </div>

      {/* Actions */}
      <div className="flex items-center gap-2 justify-end pt-1">
        <button
          onClick={onCancel}
          className="px-3 py-1.5 rounded-lg text-sm text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
        >
          Cancel
        </button>
        <button
          onClick={handleSubmit}
          className="flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-primary text-primary-foreground text-sm font-medium hover:opacity-90 transition-all active:scale-[0.98] cursor-pointer"
        >
          <Check className="w-3.5 h-3.5" />
          Submit Request
        </button>
      </div>
    </div>
  );
}

/* ─── Request Card ─── */
function RequestCard({
  request,
  memberName,
  onApprove,
  onReject,
  onDelete,
  showActions,
}: {
  request: any;
  memberName: string;
  onApprove?: () => void;
  onReject?: () => void;
  onDelete?: () => void;
  showActions: boolean;
}) {
  const TypeIcon = typeConfig[request.type as RequestType]?.icon ?? Umbrella;
  const dayCount = differenceInCalendarDays(
    parseISO(request.endDate),
    parseISO(request.startDate)
  ) + 1;

  return (
    <div className="p-3 rounded-2xl bg-card border border-border space-y-2">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className={cn(
            "flex items-center justify-center w-9 h-9 rounded-xl shrink-0",
            typeConfig[request.type as RequestType]?.color ?? "text-muted-foreground",
            "bg-muted/50"
          )}>
            <TypeIcon className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <p className="font-medium text-sm truncate">{memberName}</p>
            <p className="text-xs text-muted-foreground">
              {typeConfig[request.type as RequestType]?.label ?? request.type}
              {" · "}
              {format(parseISO(request.startDate), "MMM d")} - {format(parseISO(request.endDate), "MMM d, yyyy")}
              {" · "}
              {dayCount} day{dayCount !== 1 ? "s" : ""}
            </p>
          </div>
        </div>
        <span className={cn(
          "text-[0.6rem] px-2 py-0.5 rounded-full font-medium shrink-0",
          statusConfig[request.status as keyof typeof statusConfig]?.class
        )}>
          {statusConfig[request.status as keyof typeof statusConfig]?.label ?? request.status}
        </span>
      </div>

      {request.reason && (
        <p className="text-xs text-muted-foreground pl-12">{request.reason}</p>
      )}

      {/* Actions */}
      {showActions && (
        <div className="flex items-center gap-2 pt-1 pl-12">
          <button
            onClick={onApprove}
            className="flex items-center gap-1 px-3 py-1 rounded-lg bg-emerald-500 text-white text-xs font-medium hover:bg-emerald-600 transition-colors cursor-pointer"
          >
            <Check className="w-3 h-3" />
            Approve
          </button>
          <button
            onClick={onReject}
            className="flex items-center gap-1 px-3 py-1 rounded-lg bg-red-500 text-white text-xs font-medium hover:bg-red-600 transition-colors cursor-pointer"
          >
            <X className="w-3 h-3" />
            Reject
          </button>
        </div>
      )}

      {/* Delete (for own requests still pending) */}
      {onDelete && (
        <div className="flex justify-end">
          <button
            onClick={onDelete}
            className="text-xs text-muted-foreground hover:text-red-500 transition-colors cursor-pointer"
          >
            Cancel request
          </button>
        </div>
      )}
    </div>
  );
}

/* ─── Balance Display ─── */
function BalanceDisplay({
  balance,
  used,
}: {
  balance: { vacation: number; sick: number; personal: number };
  used: Record<"vacation" | "sick" | "personal", number>;
}) {
  const items = [
    { key: "vacation" as const, label: "Vacation", total: balance.vacation, color: "bg-sky-500" },
    { key: "sick" as const, label: "Sick", total: balance.sick, color: "bg-red-400" },
    { key: "personal" as const, label: "Personal", total: balance.personal, color: "bg-purple-400" },
  ];

  return (
    <div className="grid grid-cols-3 gap-2">
      {items.map((item) => {
        const usedDays = used[item.key];
        const remaining = Math.max(item.total - usedDays, 0);
        const pct = item.total > 0 ? (usedDays / item.total) * 100 : 0;
        return (
          <div key={item.key} className="p-3 rounded-xl bg-card border border-border text-center">
            <p className="text-lg font-bold">{remaining}</p>
            <p className="text-xs text-muted-foreground">{item.label}</p>
            <div
              className="mt-1.5 h-1.5 rounded-full bg-muted overflow-hidden"
              role="progressbar"
              aria-valuenow={usedDays}
              aria-valuemin={0}
              aria-valuemax={item.total}
              aria-label={`${item.label}: ${usedDays} of ${item.total} days used`}
            >
              <div
                className={cn("h-full rounded-full transition-all", item.color)}
                style={{ width: `${Math.min(pct, 100)}%` }}
              />
            </div>
            <p className="text-[0.6rem] text-muted-foreground mt-0.5">
              {usedDays} of {item.total} used
            </p>
          </div>
        );
      })}
    </div>
  );
}

/* ─── Main Time-Off Manager ─── */
export function TimeOffManager({ tenantId }: { tenantId: Id<"tenants"> }) {
  const currentMember = useAppStore((s) => s.currentMember);
  const isAdminUser = currentMember?.role === "admin";
  const members = useQuery(api.members.getMembers, { tenantId });
  const allRequests = useQuery(api.timeoff.getRequests, {
    tenantId,
    memberId: isAdminUser ? undefined : currentMember?._id,
  });
  const balance = useQuery(
    api.timeoff.getBalance,
    currentMember
      ? {
          tenantId,
          memberId: currentMember._id,
          year: new Date().getFullYear(),
        }
      : "skip"
  );

  const submitRequest = useMutation(api.timeoff.submitRequest);
  const approveRequest = useMutation(api.timeoff.approveRequest);
  const rejectRequest = useMutation(api.timeoff.rejectRequest);
  const cancelRequest = useMutation(api.timeoff.cancelRequest);

  const [viewTab, setViewTab] = useState<ViewTab>("request");
  const [showForm, setShowForm] = useState(false);
  const [selectedMember, setSelectedMember] = useState<string | null>(null);

  // Build member name map
  const memberMap = useMemo(() => {
    const map = new Map<string, string>();
    if (members) {
      for (const m of members) map.set(m._id, m.name);
    }
    return map;
  }, [members]);

  // Separate requests by status
  const pendingRequests = useMemo(
    () => (allRequests ?? []).filter((r) => r.status === "pending"),
    [allRequests]
  );

  const historyRequests = useMemo(() => {
    const filtered = selectedMember
      ? (allRequests ?? []).filter((r) => r.memberId === selectedMember)
      : allRequests ?? [];
    return [...filtered].sort((a, b) => b.createdAt - a.createdAt);
  }, [allRequests, selectedMember]);

  // Days already committed this year, derived from the member's own approved
  // requests. The stored balance only holds the allocation, so counting here
  // keeps the display honest instead of always showing "0 used".
  const usedDays = useMemo(() => {
    const totals = { vacation: 0, sick: 0, personal: 0 };
    const year = new Date().getFullYear();
    for (const r of allRequests ?? []) {
      if (r.status !== "approved") continue;
      if (r.memberId !== currentMember?._id) continue;
      if (r.type === "other") continue;
      if (!r.startDate.startsWith(String(year))) continue;
      totals[r.type] +=
        differenceInCalendarDays(parseISO(r.endDate), parseISO(r.startDate)) + 1;
    }
    return totals;
  }, [allRequests, currentMember?._id]);

  async function handleSubmit(data: {
    memberId: Id<"members">;
    startDate: string;
    endDate: string;
    type: RequestType;
    reason: string;
  }) {
    try {
      await submitRequest({ tenantId, ...data });
      toast.success("Time-off request submitted");
      setShowForm(false);
    } catch {
      toast.error("Failed to submit request");
    }
  }

  async function handleApprove(id: Id<"timeOffRequests">) {
    if (!currentMember) return;
    try {
      await approveRequest({ id, reviewedBy: currentMember._id });
      toast.success("Request approved");
    } catch {
      toast.error("Failed to approve request");
    }
  }

  async function handleReject(id: Id<"timeOffRequests">) {
    if (!currentMember) return;
    try {
      await rejectRequest({ id, reviewedBy: currentMember._id });
      toast.success("Request rejected");
    } catch {
      toast.error("Failed to reject request");
    }
  }

  async function handleCancel(
    id: Id<"timeOffRequests">,
    memberId: Id<"members">
  ) {
    try {
      await cancelRequest({ id, memberId });
      toast.success("Request cancelled");
    } catch {
      toast.error("Failed to cancel request");
    }
  }

  if (members === undefined) {
    return (
      <div className="flex items-center justify-center py-20 text-sm text-muted-foreground">
        Loading...
      </div>
    );
  }

  const tabs: { id: ViewTab; label: string; badge?: number }[] = [
    { id: "request", label: "Request" },
    ...(isAdminUser ? [{ id: "pending" as const, label: "Pending", badge: pendingRequests.length }] : []),
    { id: "history", label: "History" },
  ];

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold">Time Off</h2>
          <p className="text-sm text-muted-foreground">
            Request and manage time off
          </p>
        </div>
        {!showForm && (
          <button
            onClick={() => setShowForm(true)}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-primary text-primary-foreground text-sm font-medium hover:opacity-90 transition-all active:scale-[0.98] cursor-pointer shadow-sm shadow-primary/20"
          >
            <Plus className="w-4 h-4" />
            New Request
          </button>
        )}
      </div>

      {/* Tabs */}
      <div className="flex gap-2">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setViewTab(tab.id)}
            className={cn(
              "flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium transition-all relative",
              viewTab === tab.id
                ? "bg-primary text-primary-foreground shadow-sm"
                : "bg-card border border-border text-muted-foreground hover:border-primary/30"
            )}
          >
            {tab.label}
            {tab.badge !== undefined && tab.badge > 0 && (
              <span className="inline-flex items-center justify-center w-4 h-4 rounded-full bg-amber-500 text-white text-[0.55rem] font-bold">
                {tab.badge}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Request Form */}
      {showForm && (
        <RequestForm
          members={members}
          currentMemberId={isAdminUser ? undefined : currentMember?._id}
          onSubmit={handleSubmit}
          onCancel={() => setShowForm(false)}
        />
      )}

      {/* Request Tab: Balance + Form */}
      {viewTab === "request" && !showForm && (
        <div className="space-y-4">
          <div>
            <h3 className="text-sm font-medium mb-2">
              Your {new Date().getFullYear()} Leave Balance
            </h3>
            <BalanceDisplay
              balance={{
                vacation: balance?.vacation ?? 15,
                sick: balance?.sick ?? 10,
                personal: balance?.personal ?? 5,
              }}
              used={usedDays}
            />
          </div>

          <div className="rounded-2xl bg-card border border-border p-5 text-center space-y-2">
            <div className="w-12 h-12 rounded-2xl bg-muted flex items-center justify-center mx-auto">
              <Umbrella className="w-6 h-6 text-muted-foreground" />
            </div>
            <p className="text-sm font-medium">Ready to take some time off?</p>
            <p className="text-xs text-muted-foreground max-w-60 mx-auto">
              Submit a time-off request for approval. Your manager will review it.
            </p>
            <button
              onClick={() => setShowForm(true)}
              className="mt-2 inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-primary text-primary-foreground text-sm font-medium hover:opacity-90 transition-all cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              New Request
            </button>
          </div>
        </div>
      )}

      {/* Pending Tab: Review Queue */}
      {viewTab === "pending" && (
        <div className="space-y-3">
          <p className="text-xs text-muted-foreground">
            {pendingRequests.length} pending request{pendingRequests.length !== 1 ? "s" : ""}
          </p>
          {pendingRequests.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <div className="w-14 h-14 rounded-2xl bg-muted flex items-center justify-center mb-3">
                <Check className="w-7 h-7 text-muted-foreground" />
              </div>
              <p className="text-muted-foreground text-sm">All caught up! No pending requests.</p>
            </div>
          ) : (
            pendingRequests.map((req) => (
              <RequestCard
                key={req._id}
                request={req}
                memberName={memberMap.get(req.memberId) ?? "Unknown"}
                onApprove={() => handleApprove(req._id)}
                onReject={() => handleReject(req._id)}
                showActions
              />
            ))
          )}
        </div>
      )}

      {/* History Tab */}
      {viewTab === "history" && (
        <div className="space-y-3">
          {/* Member filter — admins only; members only ever see their own */}
          {isAdminUser && (
            <div className="flex items-center gap-2">
              <label
                htmlFor="timeoff-member-filter"
                className="text-xs text-muted-foreground shrink-0"
              >
                Filter:
              </label>
              <select
                id="timeoff-member-filter"
                value={selectedMember ?? ""}
                onChange={(e) => setSelectedMember(e.target.value || null)}
                className={cn(fieldInput, "flex-1 py-1.5 text-xs")}
              >
                <option value="">All members</option>
                {members.map((m) => (
                  <option key={m._id} value={m._id}>{m.name}</option>
                ))}
              </select>
            </div>
          )}

          {historyRequests.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <div className="w-14 h-14 rounded-2xl bg-muted flex items-center justify-center mb-3">
                <Clock className="w-7 h-7 text-muted-foreground" />
              </div>
              <p className="text-muted-foreground text-sm">No time-off history</p>
            </div>
          ) : (
            historyRequests.map((req) => (
              <RequestCard
                key={req._id}
                request={req}
                memberName={memberMap.get(req.memberId) ?? "Unknown"}
                showActions={false}
                onDelete={
                  req.status === "pending" && req.memberId === currentMember?._id
                    ? () => handleCancel(req._id, req.memberId)
                    : undefined
                }
              />
            ))
          )}
        </div>
      )}
    </div>
  );
}
