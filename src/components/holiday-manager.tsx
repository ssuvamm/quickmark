"use client";

import { useState, useMemo, useRef, useEffect } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "../../convex/_generated/api";
import type { Doc, Id } from "../../convex/_generated/dataModel";
import { cn, fieldInput, focusRing, iconButtonSm, primaryButton } from "@/lib/utils";
import { format, parseISO } from "date-fns";
import { Plus, Trash2, Pencil, Check, Sun, Moon, CalendarDays } from "lucide-react";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { useAppStore } from "@/lib/store";

type HolidayType = "public" | "company";
type Holiday = Doc<"holidays">;

interface HolidayForm {
  name: string;
  date: string;
  type: HolidayType;
  recurring: boolean;
}

function makeEmptyForm(): HolidayForm {
  return {
    name: "",
    // Built per-open so the default date doesn't go stale in a long-lived tab.
    date: format(new Date(), "yyyy-MM-dd"),
    type: "public",
    recurring: false,
  };
}

function HolidayRow({
  holiday,
  onEdit,
  onDelete,
  showActions,
}: {
  holiday: Holiday;
  onEdit: (h: Holiday) => void;
  onDelete: (h: Holiday) => void;
  showActions?: boolean;
}) {
  return (
    <div className="flex items-center justify-between gap-3 p-3 rounded-2xl bg-card border border-border hover:border-primary/20 hover:shadow-sm transition-all duration-200 group">
      <div className="flex items-center gap-3 min-w-0 flex-1">
        <div className={cn(
          "flex items-center justify-center w-9 h-9 rounded-xl shrink-0",
          holiday.type === "public"
            ? "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400"
            : "bg-sky-100 text-sky-700 dark:bg-sky-900/30 dark:text-sky-400"
        )}>
          {holiday.type === "public" ? (
            <Sun className="w-4 h-4" />
          ) : (
            <Moon className="w-4 h-4" />
          )}
        </div>
        <div className="min-w-0">
          <p className="font-medium text-sm truncate">{holiday.name}</p>
          <div className="flex items-center gap-2">
            <span className="text-xs text-muted-foreground">
              {format(parseISO(holiday.date), "MMM d, yyyy")}
            </span>
            <span className={cn(
              "text-[0.6rem] px-1.5 py-0.5 rounded-full font-medium",
              holiday.type === "public"
                ? "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400"
                : "bg-sky-100 text-sky-700 dark:bg-sky-900/30 dark:text-sky-400"
            )}>
              {holiday.type}
            </span>
            {holiday.recurring && (
              <span className="text-[0.6rem] px-1.5 py-0.5 rounded-full bg-muted text-muted-foreground font-medium">
                yearly
              </span>
            )}
          </div>
        </div>
      </div>
      {showActions && (
        // Actions stay reachable by keyboard even while visually faded out.
        <div className="flex items-center gap-1 opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100">
          <button
            onClick={() => onEdit(holiday)}
            className={iconButtonSm}
            aria-label={`Edit ${holiday.name}`}
          >
            <Pencil className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => onDelete(holiday)}
            className={cn(
              iconButtonSm,
              "hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30"
            )}
            aria-label={`Delete ${holiday.name}`}
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}

export function HolidayManager({ tenantId }: { tenantId: Id<"tenants"> }) {
  const holidays = useQuery(api.holidays.getHolidays, { tenantId });
  const addHoliday = useMutation(api.holidays.addHoliday);
  const updateHoliday = useMutation(api.holidays.updateHoliday);
  const deleteHoliday = useMutation(api.holidays.deleteHoliday);
  const isAdminUser = useAppStore((s) => s.currentMember?.role === "admin");

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<Id<"holidays"> | null>(null);
  const [form, setForm] = useState<HolidayForm>(makeEmptyForm);
  const [filterYear, setFilterYear] = useState<number | "all">("all");
  const [pendingDelete, setPendingDelete] = useState<Holiday | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Newest first, so the most relevant dates are at the top of the list.
  const filteredHolidays = useMemo(() => {
    const list = (holidays ?? []).filter((h) => {
      if (filterYear === "all") return true;
      return parseInt(h.date.slice(0, 4)) === filterYear || h.recurring;
    });
    return [...list].sort((a, b) => a.date.localeCompare(b.date));
  }, [holidays, filterYear]);

  const years = useMemo(() => {
    const y = new Set<number>();
    for (const h of holidays ?? []) y.add(parseInt(h.date.slice(0, 4)));
    y.add(new Date().getFullYear());
    return Array.from(y).sort((a, b) => a - b);
  }, [holidays]);

  useEffect(() => {
    if (showForm && inputRef.current) {
      inputRef.current.focus();
    }
  }, [showForm]);

  function openAdd() {
    setEditingId(null);
    setForm(makeEmptyForm());
    setShowForm(true);
  }

  function openEdit(holiday: Holiday) {
    setEditingId(holiday._id);
    setForm({
      name: holiday.name,
      date: holiday.date,
      type: holiday.type,
      recurring: holiday.recurring,
    });
    setShowForm(true);
  }

  async function handleSave() {
    const trimmed = form.name.trim();
    if (!trimmed) {
      toast.error("Holiday name is required");
      return;
    }
    if (!form.date) {
      toast.error("Date is required");
      return;
    }

    const payload = {
      name: trimmed,
      date: form.date,
      type: form.type,
      recurring: form.recurring,
      year: form.recurring ? undefined : parseInt(form.date.slice(0, 4)),
    };

    try {
      if (editingId) {
        await updateHoliday({ id: editingId, ...payload });
        toast.success(`"${trimmed}" updated`);
      } else {
        await addHoliday({ tenantId, ...payload });
        toast.success(`"${trimmed}" added`);
      }
      handleCancel();
    } catch {
      toast.error("Failed to save holiday");
    }
  }

  async function handleDelete() {
    if (!pendingDelete) return;
    const { _id, name } = pendingDelete;
    setPendingDelete(null);
    try {
      await deleteHoliday({ id: _id });
      toast.success(`"${name}" removed`);
    } catch {
      toast.error("Failed to remove holiday");
    }
  }

  function handleCancel() {
    setShowForm(false);
    setForm(makeEmptyForm());
    setEditingId(null);
  }

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div>
          <h2 className="text-lg font-semibold">Holidays</h2>
          <p className="text-sm text-muted-foreground">
            {holidays?.length ?? 0} holiday{(holidays?.length ?? 0) !== 1 ? "s" : ""} configured
          </p>
        </div>
        {isAdminUser && (
          <button
            onClick={openAdd}
            className={cn(primaryButton, "shadow-sm shadow-primary/20")}
          >
            <Plus className="w-4 h-4" />
            Add Holiday
          </button>
        )}
      </div>

      {/* Year filter */}
      <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by year">
        {(["all", ...years] as const).map((y) => (
          <button
            key={y}
            onClick={() => setFilterYear(y as number | "all")}
            aria-pressed={filterYear === y}
            className={cn(
              "px-3 py-1.5 rounded-xl text-xs font-medium transition-all cursor-pointer",
              focusRing,
              filterYear === y
                ? "bg-primary text-primary-foreground"
                : "bg-card border border-border text-muted-foreground hover:border-primary/30"
            )}
          >
            {y === "all" ? "All" : y}
          </button>
        ))}
      </div>

      {/* Form */}
      {showForm && (
        <div className="p-4 rounded-2xl bg-card border-2 border-primary/30 shadow-sm space-y-3 animate-in fade-in slide-in-from-top-2 duration-200">
          <h3 className="font-medium text-sm">
            {editingId ? "Edit Holiday" : "New Holiday"}
          </h3>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label htmlFor="holiday-name" className="text-xs text-muted-foreground mb-1 block">Holiday Name *</label>
              <input
                id="holiday-name"
                ref={inputRef}
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                onKeyDown={(e) => {
                  if (e.key === "Enter") handleSave();
                  if (e.key === "Escape") handleCancel();
                }}
                placeholder="e.g. Christmas, Independence Day"
                className={fieldInput}
              />
            </div>
            <div>
              <label htmlFor="holiday-date" className="text-xs text-muted-foreground mb-1 block">Date *</label>
              <input
                id="holiday-date"
                type="date"
                value={form.date}
                onChange={(e) => setForm({ ...form, date: e.target.value })}
                className={fieldInput}
              />
            </div>
            <div>
              <label htmlFor="holiday-type" className="text-xs text-muted-foreground mb-1 block">Type</label>
              <select
                id="holiday-type"
                value={form.type}
                onChange={(e) => setForm({ ...form, type: e.target.value as HolidayType })}
                className={fieldInput}
              >
                <option value="public">Public Holiday</option>
                <option value="company">Company Holiday</option>
              </select>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="recurring"
                checked={form.recurring}
                onChange={(e) => setForm({ ...form, recurring: e.target.checked })}
                className="w-4 h-4 rounded border-border text-primary focus:ring-primary/40"
              />
              <label htmlFor="recurring" className="text-xs text-muted-foreground">
                Repeats yearly
              </label>
            </div>
          </div>
          <div className="flex items-center gap-2 justify-end pt-1">
            <button
              onClick={handleCancel}
              className={cn(
                "px-3 py-1.5 rounded-lg text-sm text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer",
                focusRing
              )}
            >
              Cancel
            </button>
            <button
              onClick={handleSave}
              disabled={!form.name.trim()}
              className={cn(primaryButton, "py-1.5")}
            >
              <Check className="w-3.5 h-3.5" />
              {editingId ? "Save" : "Add"}
            </button>
          </div>
        </div>
      )}

      {/* Holiday List */}
      {holidays === undefined ? (
        <div className="space-y-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              className="h-16 rounded-2xl bg-card border border-border animate-pulse"
            />
          ))}
        </div>
      ) : filteredHolidays.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <div className="w-16 h-16 rounded-2xl bg-muted flex items-center justify-center mb-4">
            <CalendarDays className="w-8 h-8 text-muted-foreground" />
          </div>
          <h3 className="font-semibold text-lg mb-1">
            {filterYear === "all" ? "No holidays" : `No holidays in ${filterYear}`}
          </h3>
          <p className="text-muted-foreground text-sm max-w-65">
            {isAdminUser
              ? "Add public or company holidays to track days off for your team."
              : "Your organization hasn't added any holidays yet."}
          </p>
        </div>
      ) : (
        <div className="space-y-2">
          {filteredHolidays.map((holiday) => (
            <HolidayRow
              key={holiday._id}
              holiday={holiday}
              onEdit={openEdit}
              onDelete={setPendingDelete}
              showActions={isAdminUser}
            />
          ))}
        </div>
      )}

      <ConfirmDialog
        open={pendingDelete !== null}
        onOpenChange={(open) => !open && setPendingDelete(null)}
        title={`Delete "${pendingDelete?.name ?? ""}"?`}
        description="This holiday will be removed from the calendar for everyone."
        onConfirm={handleDelete}
      />
    </div>
  );
}
