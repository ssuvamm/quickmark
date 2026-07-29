"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import { format } from "date-fns";
import type { Id } from "../../convex/_generated/dataModel";

/* ─── Types ─── */
export type Status = "present" | "absent" | "late";
export type Page =
  | "attendance"
  | "calendar"
  | "timeoff"
  | "team"
  | "holidays"
  | "history"
  | "settings";

export interface TenantInfo {
  _id: Id<"tenants">;
  name: string;
  slug: string;
}

export interface MemberInfo {
  _id: Id<"members">;
  name: string;
  role: "admin" | "member";
  department?: string;
}

/* ─── Store ─── */
interface AppState {
  // Multi-tenant / Auth
  currentTenant: TenantInfo | null;
  currentMember: MemberInfo | null;
  setCurrentTenant: (t: TenantInfo | null) => void;
  setCurrentMember: (m: MemberInfo | null) => void;
  logout: () => void;

  // Navigation
  activePage: Page;
  setActivePage: (p: Page) => void;

  // Date
  selectedDate: string;
  setSelectedDate: (d: string) => void;
  prevDay: () => void;
  nextDay: () => void;
  goToday: () => void;

  // Default attendance status
  defaultStatus: Status;
  setDefaultStatus: (s: Status) => void;
}

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      // Auth
      currentTenant: null,
      currentMember: null,
      setCurrentTenant: (t) => set({ currentTenant: t }),
      setCurrentMember: (m) => set({ currentMember: m }),
      logout: () => set({ currentTenant: null, currentMember: null }),

      // Nav
      activePage: "attendance",
      setActivePage: (p) => set({ activePage: p }),

      // Date
      selectedDate: format(new Date(), "yyyy-MM-dd"),
      setSelectedDate: (d) => set({ selectedDate: d }),
      prevDay: () =>
        set((s) => {
          const d = new Date(s.selectedDate + "T12:00:00");
          d.setDate(d.getDate() - 1);
          return { selectedDate: format(d, "yyyy-MM-dd") };
        }),
      nextDay: () =>
        set((s) => {
          const d = new Date(s.selectedDate + "T12:00:00");
          d.setDate(d.getDate() + 1);
          return { selectedDate: format(d, "yyyy-MM-dd") };
        }),
      goToday: () => set({ selectedDate: format(new Date(), "yyyy-MM-dd") }),

      // Default status
      defaultStatus: "present",
      setDefaultStatus: (s) => set({ defaultStatus: s }),
    }),
    {
      name: "quickmark-storage",
      version: 2,
      partialize: (state) => ({
        currentTenant: state.currentTenant,
        currentMember: state.currentMember,
        activePage: state.activePage,
        selectedDate: state.selectedDate,
        defaultStatus: state.defaultStatus,
      }),
    }
  )
);

/* ─── Helpers ─── */
/** Reactive admin check — re-renders when the signed-in member changes. */
export function useIsAdmin(): boolean {
  return useAppStore((s) => s.currentMember?.role === "admin");
}
