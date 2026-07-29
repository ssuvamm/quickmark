"use client";

import { useState } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "../../convex/_generated/api";
import type { Id } from "../../convex/_generated/dataModel";
import { cn, focusRing, primaryButton } from "@/lib/utils";
import { useAppStore } from "@/lib/store";
import { Check } from "lucide-react";
import { toast } from "sonner";

const dayNames = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const dayAbbr = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export function SettingsView({ tenantId }: { tenantId: Id<"tenants"> }) {
  const currentTenant = useAppStore((s) => s.currentTenant);
  const weekendConfig = useQuery(api.settings.getWeekendConfig, { tenantId });
  const members = useQuery(api.members.getMembers, { tenantId });
  const setWeekendDays = useMutation(api.settings.setWeekendDays);

  // Initialize with server data when loaded, fallback to [0,6] (Sat/Sun)
  const serverDays = weekendConfig?.weekendDays;
  const [localDays, setLocalDays] = useState<number[] | null>(null);
  const [saving, setSaving] = useState(false);

  const effectiveDays = localDays ?? serverDays ?? [0, 6];
  const dirty =
    localDays !== null &&
    serverDays !== undefined &&
    (localDays.length !== serverDays.length ||
      localDays.some((d) => !serverDays.includes(d)));

  function toggleDay(dayIndex: number) {
    setLocalDays((prev) => {
      const base = prev ?? serverDays ?? [0, 6];
      return base.includes(dayIndex)
        ? base.filter((d) => d !== dayIndex)
        : [...base, dayIndex].sort((a, b) => a - b);
    });
  }

  async function handleSave() {
    if (effectiveDays.length === 7) {
      toast.error("At least one day must be a working day");
      return;
    }
    setSaving(true);
    try {
      await setWeekendDays({ tenantId, weekendDays: effectiveDays });
      setLocalDays(null); // fall back to the freshly-saved server value
      toast.success("Weekend settings saved");
    } catch {
      toast.error("Failed to save settings");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-lg font-semibold">Settings</h2>
        <p className="text-sm text-muted-foreground">
          Configure your organization&apos;s work week
        </p>
      </div>

      {/* Weekend Configuration */}
      <div className="rounded-2xl bg-card border border-border p-4 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-medium text-sm">Weekend Days</h3>
            <p className="text-xs text-muted-foreground mt-0.5">
              Select which days are non-working (weekend)
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <span className="w-2 h-2 rounded-full bg-emerald-400" /> Working
            <span className="w-2 h-2 rounded-full bg-muted-foreground/30" /> Weekend
          </div>
        </div>

        {/* Day toggles */}
        <div className="flex flex-wrap gap-2">
          {dayNames.map((name, idx) => {
            const isWeekend = effectiveDays.includes(idx);
            return (
              <button
                key={name}
                onClick={() => toggleDay(idx)}
                aria-pressed={isWeekend}
                aria-label={`${name} — ${isWeekend ? "weekend" : "working day"}`}
                className={cn(
                  "flex items-center justify-center w-14 h-14 rounded-2xl text-xs font-medium transition-all duration-200 cursor-pointer border",
                  focusRing,
                  isWeekend
                    ? "bg-muted/60 text-muted-foreground border-muted"
                    : "bg-emerald-50 dark:bg-emerald-950/20 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800/30"
                )}
              >
                <span>{dayAbbr[idx]}</span>
              </button>
            );
          })}
        </div>

        {/* Preview */}
        <div className="p-3 rounded-xl bg-muted/30 border border-border text-xs text-muted-foreground space-y-1">
          <p className="font-medium text-foreground">Preview</p>
          <p>
            <span className="font-medium">Working days: </span>
            {dayNames
              .filter((_, i) => !effectiveDays.includes(i))
              .join(", ") || "None"}
          </p>
          <p>
            <span className="font-medium">Weekend days: </span>
            {effectiveDays.map((i) => dayNames[i]).join(", ") || "None"}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={handleSave}
            disabled={!dirty || saving}
            className={primaryButton}
          >
            <Check className="w-4 h-4" />
            {saving ? "Saving..." : "Save Settings"}
          </button>
          {dirty && (
            <span className="text-xs text-muted-foreground">
              Unsaved changes
            </span>
          )}
        </div>
      </div>

      {/* Organization info */}
      <div className="rounded-2xl bg-card border border-border p-4 space-y-3">
        <h3 className="font-medium text-sm">Organization</h3>
        <div className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-3">
          <div>
            <p className="text-xs text-muted-foreground">Name</p>
            <p className="font-medium truncate">{currentTenant?.name ?? "—"}</p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Team Members</p>
            <p className="font-medium">{members?.length ?? 0}</p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Work Week</p>
            <p className="font-medium">
              {7 - effectiveDays.length} day{7 - effectiveDays.length !== 1 ? "s" : ""} / week
            </p>
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className="text-center text-[0.6rem] text-muted-foreground/60">
        QuickMark HRMS
      </div>
    </div>
  );
}
