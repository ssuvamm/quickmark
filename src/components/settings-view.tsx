"use client";

import { useState } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "../../convex/_generated/api";
import { cn } from "@/lib/utils";
import { Check } from "lucide-react";
import { toast } from "sonner";

const dayNames = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const dayAbbr = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export function SettingsView({ tenantId }: { tenantId: any }) {
  const weekendConfig = useQuery(api.settings.getWeekendConfig, { tenantId });
  const members = useQuery(api.members.getMembers, { tenantId });
  const setWeekendDays = useMutation(api.settings.setWeekendDays);

  // Initialize with server data when loaded, fallback to [0,6] (Sat/Sun)
  const serverDays = weekendConfig?.weekendDays;
  const [localDays, setLocalDays] = useState<number[] | null>(null);
  const [saved, setSaved] = useState(false);

  const effectiveDays = localDays ?? serverDays ?? [0, 6];

  function toggleDay(dayIndex: number) {
    setLocalDays((prev) => {
      const base = prev ?? serverDays ?? [0, 6];
      return base.includes(dayIndex)
        ? base.filter((d) => d !== dayIndex)
        : [...base, dayIndex].sort();
    });
    setSaved(false);
  }

  function handleSave() {
    setWeekendDays({ tenantId, weekendDays: effectiveDays });
    setSaved(true);
    toast.success("Weekend settings saved");
    setTimeout(() => setSaved(false), 2000);
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-lg font-semibold">Settings</h2>
        <p className="text-sm text-muted-foreground">
          Configure your organization's work week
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
                key={idx}
                onClick={() => toggleDay(idx)}
                className={cn(
                  "flex items-center justify-center w-14 h-14 rounded-2xl text-xs font-medium transition-all duration-200 cursor-pointer border",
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

        <button
          onClick={handleSave}
          className={cn(
            "flex items-center gap-2 px-5 py-2 rounded-xl text-sm font-medium transition-all cursor-pointer",
            saved
              ? "bg-emerald-500 text-white"
              : "bg-primary text-primary-foreground hover:opacity-90"
          )}
        >
          <Check className="w-4 h-4" />
          {saved ? "Saved!" : "Save Settings"}
        </button>
      </div>

      {/* Organization info */}
      <div className="rounded-2xl bg-card border border-border p-4 space-y-3">
        <h3 className="font-medium text-sm">Organization</h3>
        <div className="grid grid-cols-2 gap-3 text-sm">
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
        QuickMark HRMS v0.1
      </div>
    </div>
  );
}
