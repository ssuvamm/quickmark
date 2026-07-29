"use client";

import { useState } from "react";
import { useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import { cn } from "@/lib/utils";
import { useAppStore, isAdmin } from "@/lib/store";
import { TenantSetup } from "@/components/tenant-setup";
import { MemberSelect } from "@/components/member-select";
import { AttendanceList } from "@/components/attendance-list";
import { TeamManager } from "@/components/team-manager";
import { HistoryView } from "@/components/history-view";
import { CalendarView } from "@/components/calendar-view";
import { HolidayManager } from "@/components/holiday-manager";
import { TimeOffManager } from "@/components/timeoff-manager";
import { SettingsView } from "@/components/settings-view";
import {
  ClipboardCheck,
  Calendar,
  Clock,
  Users,
  History,
  Settings,
  Building2,
  LogOut,
  Sun,
  Moon,
  Umbrella,
} from "lucide-react";
import { useTheme } from "next-themes";

export default function Home() {
  const currentTenant = useAppStore((s) => s.currentTenant);
  const currentMember = useAppStore((s) => s.currentMember);
  const setCurrentTenant = useAppStore((s) => s.setCurrentTenant);
  const setCurrentMember = useAppStore((s) => s.setCurrentMember);
  const activePage = useAppStore((s) => s.activePage);
  const setActivePage = useAppStore((s) => s.setActivePage);
  const { theme, setTheme } = useTheme();

  // If no tenant selected, show setup
  if (!currentTenant) return <TenantSetup />;

  // If tenant selected but no member, show member picker
  if (!currentMember) return <MemberSelect />;

  const tabs: {
    id: typeof activePage;
    label: string;
    icon: React.ReactNode;
    adminOnly?: boolean;
  }[] = [
    { id: "attendance", label: "Attendance", icon: <ClipboardCheck className="w-4 h-4" /> },
    { id: "calendar", label: "Calendar", icon: <Calendar className="w-4 h-4" /> },
    { id: "timeoff", label: "Time Off", icon: <Umbrella className="w-4 h-4" /> },
    { id: "team", label: "Team", icon: <Users className="w-4 h-4" />, adminOnly: true },
    { id: "history", label: "History", icon: <History className="w-4 h-4" /> },
    { id: "holidays", label: "Holidays", icon: <Sun className="w-4 h-4" /> },
    { id: "settings", label: "Settings", icon: <Settings className="w-4 h-4" />, adminOnly: true },
  ];

  function handleLogout() {
    setCurrentMember(null);
    setCurrentTenant(null);
  }

  const tenantId = currentTenant._id;

  return (
    <div className="min-h-screen bg-background">
      {/* Top bar */}
      <header className="sticky top-0 z-40 bg-background/95 backdrop-blur-lg border-b border-border">
        <div className="max-w-4xl mx-auto px-4 h-12 flex items-center justify-between">
          {/* Left: org + member */}
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-7 h-7 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
              <Building2 className="w-3.5 h-3.5 text-primary" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-medium truncate leading-tight">
                {currentTenant.name}
              </p>
              <p className="text-[10px] text-muted-foreground leading-tight truncate">
                {currentMember.name}
                {currentMember.role === "admin" && (
                  <span className="ml-1 text-amber-500 font-medium">· Admin</span>
                )}
              </p>
            </div>
          </div>

          {/* Right: theme + logout */}
          <div className="flex items-center gap-1">
            <button
              onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
              className="w-8 h-8 rounded-xl flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-all cursor-pointer"
              title="Toggle theme"
            >
              {theme === "dark" ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            <button
              onClick={handleLogout}
              className="w-8 h-8 rounded-xl flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-all cursor-pointer"
              title="Switch organization"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Navigation */}
      <nav
        className="sticky top-12 z-30 bg-background/95 backdrop-blur-lg border-b border-border scrollbar-none"
        role="tablist"
      >
        <div className="max-w-4xl mx-auto px-2 flex gap-1 overflow-x-auto scrollbar-none">
          {tabs
            .filter((t) => !t.adminOnly || isAdmin())
            .map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActivePage(tab.id)}
                className={cn(
                  "flex items-center gap-1.5 px-3 py-2.5 text-xs font-medium whitespace-nowrap border-b-2 transition-all cursor-pointer flex-shrink-0",
                  activePage === tab.id
                    ? "border-primary text-foreground"
                    : "border-transparent text-muted-foreground hover:text-foreground hover:border-muted-foreground/30"
                )}
                role="tab"
                aria-selected={activePage === tab.id}
              >
                {tab.icon}
                {tab.label}
              </button>
            ))}
        </div>
      </nav>

      {/* Page content */}
      <main className="max-w-4xl mx-auto px-4 py-4">
        {activePage === "attendance" && <AttendanceList tenantId={tenantId} />}
        {activePage === "calendar" && <CalendarView tenantId={tenantId} />}
        {activePage === "timeoff" && <TimeOffManager tenantId={tenantId} />}
        {activePage === "team" && isAdmin() && <TeamManager tenantId={tenantId} />}
        {activePage === "history" && <HistoryView tenantId={tenantId} />}
        {activePage === "holidays" && <HolidayManager tenantId={tenantId} />}
        {activePage === "settings" && isAdmin() && <SettingsView tenantId={tenantId} />}
      </main>
    </div>
  );
}
