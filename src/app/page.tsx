"use client";

import Image from "next/image";
import { useState } from "react";
import { cn } from "@/lib/utils";
import { AttendanceList } from "@/components/attendance-list";
import { TeamManager } from "@/components/team-manager";
import { HistoryView } from "@/components/history-view";
import {
  ClipboardCheck,
  Users,
  History,
  Moon,
  Sun,
  Loader2,
} from "lucide-react";
import { useTheme } from "next-themes";
import { useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";

type Page = "attendance" | "team" | "history";

const tabs: { id: Page; label: string; icon: typeof ClipboardCheck }[] = [
  { id: "attendance", label: "Attendance", icon: ClipboardCheck },
  { id: "team", label: "Team", icon: Users },
  { id: "history", label: "History", icon: History },
];

export default function Home() {
  const [activePage, setActivePage] = useState<Page>("attendance");
  const { setTheme, theme } = useTheme();

  // Use Convex query to check if backend is connected
  const members = useQuery(api.members.getMembers);

  // Show a loading skeleton until Convex has connected
  if (members === undefined) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-background">
        <Loader2 className="w-6 h-6 animate-spin text-primary mb-3" />
        <p className="text-sm text-muted-foreground">Loading QuickMark...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-background">
      {/* Top Navigation */}
      <header className="sticky top-0 z-40 bg-background/80 backdrop-blur-lg border-b border-border">
        <div className="max-w-lg mx-auto px-4">
          {/* Brand Row */}
          <div className="flex items-center justify-between h-14">
            <div className="flex items-center gap-2">
              <div className="w-10 h-10 rounded-xl overflow-hidden bg-card border border-border flex items-center justify-center">
                <Image
                  src="/quickmark.png"
                  alt="QuickMark logo"
                  width={28}
                  height={28}
                  className="object-contain"
                />
              </div>
              <h1 className="font-bold text-lg tracking-tight">QuickMark</h1>
            </div>
            <button
              onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
              className="relative p-2 rounded-xl text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
              aria-label="Toggle dark mode"
              suppressHydrationWarning
            >
              <Sun className="w-5 h-5 rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0" />
              <Moon className="absolute w-5 h-5 rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100" />
              <span className="sr-only">Toggle theme</span>
            </button>
          </div>

          {/* Tab Bar */}
          <nav className="flex gap-1 -mb-px" role="tablist">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = activePage === tab.id;
              return (
                <button
                  key={tab.id}
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setActivePage(tab.id)}
                  className={cn(
                    "flex items-center gap-2 px-4 py-2.5 text-sm font-medium rounded-t-xl transition-all duration-200 cursor-pointer",
                    isActive
                      ? "bg-card text-foreground border border-border border-b-card -mb-px"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  <Icon className="w-4 h-4" />
                  <span className="hidden sm:inline">{tab.label}</span>
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-lg mx-auto px-4 py-5">
        <div role="tabpanel">
          {activePage === "attendance" && <AttendanceList />}
          {activePage === "team" && <TeamManager />}
          {activePage === "history" && <HistoryView />}
        </div>
      </main>

      {/* Footer */}
      <footer className="py-4 text-center text-xs text-muted-foreground/60">
        QuickMark — Open, tap, done.
      </footer>
    </div>
  );
}
