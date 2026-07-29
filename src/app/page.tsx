"use client";

import { useEffect, useState } from "react";
import { cn, focusRing, iconButtonSm } from "@/lib/utils";
import { useAppStore, useIsAdmin, type Page } from "@/lib/store";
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

const TABS: {
  id: Page;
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

export default function Home() {
  const currentTenant = useAppStore((s) => s.currentTenant);
  const currentMember = useAppStore((s) => s.currentMember);
  const logout = useAppStore((s) => s.logout);
  const activePage = useAppStore((s) => s.activePage);
  const setActivePage = useAppStore((s) => s.setActivePage);
  const isAdmin = useIsAdmin();
  const { resolvedTheme, setTheme } = useTheme();

  // next-themes only knows the real theme after hydration; render a stable
  // placeholder until then so the icon doesn't flip on first paint.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  // If no tenant selected, show setup
  if (!currentTenant) return <TenantSetup />;

  // If tenant selected but no member, show member picker
  if (!currentMember) return <MemberSelect />;

  const visibleTabs = TABS.filter((t) => !t.adminOnly || isAdmin);

  // The persisted activePage may point at an admin-only tab after switching to
  // a non-admin member — fall back to the first tab that member can see.
  const currentPage = visibleTabs.some((t) => t.id === activePage)
    ? activePage
    : "attendance";

  const isDark = resolvedTheme === "dark";
  const tenantId = currentTenant._id;

  return (
    <div className="min-h-screen bg-background">
      {/* Top bar */}
      <header className="sticky top-0 z-40 bg-background/95 backdrop-blur-lg border-b border-border">
        <div className="max-w-4xl mx-auto px-4 h-12 flex items-center justify-between">
          {/* Left: org + member */}
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-7 h-7 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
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
              onClick={() => setTheme(isDark ? "light" : "dark")}
              className={iconButtonSm}
              title={isDark ? "Switch to light theme" : "Switch to dark theme"}
              aria-label={isDark ? "Switch to light theme" : "Switch to dark theme"}
            >
              {mounted && isDark ? (
                <Sun className="w-4 h-4" />
              ) : (
                <Moon className="w-4 h-4" />
              )}
            </button>
            <button
              onClick={logout}
              className={iconButtonSm}
              title="Switch organization"
              aria-label="Switch organization"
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
          {visibleTabs.map((tab) => (
            <button
              key={tab.id}
              id={`tab-${tab.id}`}
              onClick={() => setActivePage(tab.id)}
              className={cn(
                "flex items-center gap-1.5 px-3 py-2.5 text-xs font-medium whitespace-nowrap border-b-2 transition-all cursor-pointer shrink-0",
                focusRing,
                currentPage === tab.id
                  ? "border-primary text-foreground"
                  : "border-transparent text-muted-foreground hover:text-foreground hover:border-muted-foreground/30"
              )}
              role="tab"
              aria-selected={currentPage === tab.id}
              aria-controls="page-panel"
            >
              {tab.icon}
              {tab.label}
            </button>
          ))}
        </div>
      </nav>

      {/* Page content */}
      <main
        id="page-panel"
        role="tabpanel"
        aria-labelledby={`tab-${currentPage}`}
        className="max-w-4xl mx-auto px-4 py-4"
      >
        {currentPage === "attendance" && <AttendanceList tenantId={tenantId} />}
        {currentPage === "calendar" && <CalendarView tenantId={tenantId} />}
        {currentPage === "timeoff" && <TimeOffManager tenantId={tenantId} />}
        {currentPage === "team" && <TeamManager tenantId={tenantId} />}
        {currentPage === "history" && <HistoryView tenantId={tenantId} />}
        {currentPage === "holidays" && <HolidayManager tenantId={tenantId} />}
        {currentPage === "settings" && <SettingsView tenantId={tenantId} />}
      </main>
    </div>
  );
}
