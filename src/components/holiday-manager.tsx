"use client";

import { useState, useMemo, useRef, useEffect } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "../../convex/_generated/api";
import { cn } from "@/lib/utils";
import { format, parseISO } from "date-fns";
import {
  Plus,
  Trash2,
  Pencil,
  X,
  Check,
  Sun,
  Moon,
  CalendarDays,
} from "lucide-react";
import { toast } from "sonner";
import { useAppStore } from "@/lib/store";

type HolidayType = "public" | "company";

interface HolidayForm {
  name: string;
  date: string;
  type: HolidayType;
  recurring: boolean;
}

const emptyForm: HolidayForm = {
  name: "",
  date: format(new Date(), "yyyy-MM-dd"),
  type: "public",
  recurring: false,
};

function HolidayRow({
  holiday,
  onEdit,
  onDelete,
  showActions,
}: {
  holiday: any;
  onEdit: (h: any) => void;
  onDelete: (id: any) => void;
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
        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
          <button
            onClick={() => onEdit(holiday)}
            className="p-2 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
            aria-label={`Edit ${holiday.name}`}
          >
            <Pencil className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => onDelete(holiday._id)}
            className="p-2 rounded-lg text-muted-foreground hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors cursor-pointer"
            aria-label={`Delete ${holiday.name}`}
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}

export function HolidayManager({ tenantId }: { tenantId: any }) {
  const holidays = useQuery(api.holidays.getHolidays, { tenantId });
  const addHoliday = useMutation(api.holidays.addHoliday);
  const updateHoliday = useMutation(api.holidays.updateHoliday);
  const deleteHoliday = useMutation(api.holidays.deleteHoliday);
  const isAdminUser = useAppStore((s) => s.currentMember?.role === "admin");

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<any>(null);
  const [form, setForm] = useState<HolidayForm>(emptyForm);
  const [filterYear, setFilterYear] = useState<number | "all">("all");
  const inputRef = useRef<HTMLInputElement>(null);

  const filteredHolidays = useMemo(() => {
    if (!holidays) return [];
    if (filterYear === "all") return holidays;
    return holidays.filter((h) => {
      const year = parseInt(h.date.slice(0, 4));
      return year === filterYear || h.recurring;
    });
  }, [holidays, filterYear]);

  const years = useMemo(() => {
    if (!holidays) return [new Date().getFullYear()];
    const y = new Set<number>();
    for (const h of holidays) {
      y.add(parseInt(h.date.slice(0, 4)));
    }
    return Array.from(y).sort();
  }, [holidays]);

  useEffect(() => {
    if (showForm && inputRef.current) {
      inputRef.current.focus();
    }
  }, [showForm]);

  function openAdd() {
    setEditingId(null);
    setForm(emptyForm);
    setShowForm(true);
  }

  function openEdit(holiday: any) {
    setEditingId(holiday._id);
    setForm({
      name: holiday.name,
      date: holiday.date,
      type: holiday.type,
      recurring: holiday.recurring,
    });
    setShowForm(true);
  }

  function handleSave() {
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

    if (editingId) {
      updateHoliday({ id: editingId, ...payload });
      toast.success(`"${trimmed}" updated`);
    } else {
      addHoliday({ tenantId, ...payload });
      toast.success(`"${trimmed}" added`);
    }

    setShowForm(false);
    setForm(emptyForm);
    setEditingId(null);
  }

  function handleDelete(id: any) {
    deleteHoliday({ id });
    toast.success("Holiday removed");
  }

  function handleCancel() {
    setShowForm(false);
    setForm(emptyForm);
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
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-primary text-primary-foreground text-sm font-medium hover:opacity-90 transition-all active:scale-[0.98] cursor-pointer shadow-sm shadow-primary/20"
          >
            <Plus className="w-4 h-4" />
            Add Holiday
          </button>
        )}
      </div>

      {/* Year filter */}
      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => setFilterYear("all")}
          className={cn(
            "px-3 py-1.5 rounded-xl text-xs font-medium transition-all",
            filterYear === "all"
              ? "bg-primary text-primary-foreground"
              : "bg-card border border-border text-muted-foreground hover:border-primary/30"
          )}
        >
          All
        </button>
        {years.map((y) => (
          <button
            key={y}
            onClick={() => setFilterYear(y)}
            className={cn(
              "px-3 py-1.5 rounded-xl text-xs font-medium transition-all",
              filterYear === y
                ? "bg-primary text-primary-foreground"
                : "bg-card border border-border text-muted-foreground hover:border-primary/30"
            )}
          >
            {y}
          </button>
        ))}
        <button
          onClick={() => setFilterYear(new Date().getFullYear())}
          className="px-3 py-1.5 rounded-xl text-xs font-medium bg-card border border-border text-muted-foreground hover:border-primary/30"
        >
          This Year
        </button>
      </div>

      {/* Form */}
      {showForm && (
        <div className="p-4 rounded-2xl bg-card border-2 border-primary/30 shadow-sm space-y-3 animate-in fade-in slide-in-from-top-2 duration-200">
          <h3 className="font-medium text-sm">
            {editingId ? "Edit Holiday" : "New Holiday"}
          </h3>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="text-xs text-muted-foreground mb-1 block">Holiday Name *</label>
              <input
                ref={inputRef}
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                onKeyDown={(e) => {
                  if (e.key === "Enter") handleSave();
                  if (e.key === "Escape") handleCancel();
                }}
                placeholder="e.g. Christmas, Independence Day"
                className="w-full px-3 py-2 rounded-xl bg-background border border-border text-sm placeholder:text-muted-foreground/60 focus:outline-none focus:ring-2 focus:ring-primary/40 transition-all"
              />
            </div>
            <div>
              <label className="text-xs text-muted-foreground mb-1 block">Date *</label>
              <input
                type="date"
                value={form.date}
                onChange={(e) => setForm({ ...form, date: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-background border border-border text-sm focus:outline-none focus:ring-2 focus:ring-primary/40 transition-all"
              />
            </div>
            <div>
              <label className="text-xs text-muted-foreground mb-1 block">Type</label>
              <select
                value={form.type}
                onChange={(e) => setForm({ ...form, type: e.target.value as HolidayType })}
                className="w-full px-3 py-2 rounded-xl bg-background border border-border text-sm focus:outline-none focus:ring-2 focus:ring-primary/40 transition-all"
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
              className="px-3 py-1.5 rounded-lg text-sm text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              onClick={handleSave}
              className="flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-primary text-primary-foreground text-sm font-medium hover:opacity-90 transition-all active:scale-[0.98] cursor-pointer"
            >
              <Check className="w-3.5 h-3.5" />
              {editingId ? "Save" : "Add"}
            </button>
          </div>
        </div>
      )}

      {/* Holiday List */}
      {filteredHolidays.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <div className="w-16 h-16 rounded-2xl bg-muted flex items-center justify-center mb-4">
            <CalendarDays className="w-8 h-8 text-muted-foreground" />
          </div>
          <h3 className="font-semibold text-lg mb-1">No holidays</h3>
          <p className="text-muted-foreground text-sm max-w-65">
            Add public or company holidays to track days off for your team.
          </p>
        </div>
      ) : (
        <div className="space-y-2">
          {filteredHolidays.map((holiday) => (
            <HolidayRow
              key={holiday._id}
              holiday={holiday}
              onEdit={openEdit}
              onDelete={handleDelete}
              showActions={isAdminUser}
            />
          ))}
        </div>
      )}
    </div>
  );
}
