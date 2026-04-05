"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import { format, subDays, addDays } from "date-fns";

/* ─── Types ─── */
export type Status = "present" | "absent" | "late";
export type Page = "attendance" | "team" | "history";

export interface Member {
  id: string;
  name: string;
  role?: string;
  order: number;
}

export interface AttendanceData {
  members: Member[];
  records: Record<string, Record<string, Status>>; // [dateKey][memberId] = status
  defaultStatus: Status;
}

interface AppState extends AttendanceData {
  // Hydration
  _hydrated: boolean;

  // Navigation
  activePage: Page;
  setActivePage: (p: Page) => void;

  // Date
  selectedDate: string; // YYYY-MM-DD
  setSelectedDate: (d: string) => void;
  prevDay: () => void;
  nextDay: () => void;
  goToday: () => void;

  // Members
  addMember: (name: string, role?: string) => void;
  updateMember: (id: string, name: string, role?: string) => void;
  deleteMember: (id: string) => void;
  reorderMembers: (members: Member[]) => void;

  // Attendance
  setRecord: (memberId: string, status: Status) => void;
  markAllPresent: () => void;

  // Default status
  setDefaultStatus: (s: Status) => void;
}

/* ─── Pure helpers (no state dependency) ─── */
export function getRecordFromState(
  state: AttendanceData & { selectedDate: string },
  memberId: string
): Status | undefined {
  return state.records[state.selectedDate]?.[memberId];
}

export function getHistoryForDateFromState(
  state: AttendanceData,
  dateKey: string
): Record<string, Status> {
  return state.records[dateKey] ?? {};
}

export function getDatesWithRecordsFromState(
  state: AttendanceData
): string[] {
  return Object.keys(state.records)
    .filter((d) => Object.keys(state.records[d]).length > 0)
    .sort()
    .reverse();
}

export function getWeeklySummaryFromState(
  state: AttendanceData,
  dateKey: string
): { present: number; absent: number; late: number; total: number } {
  const date = new Date(dateKey + "T12:00:00");
  let present = 0;
  let absent = 0;
  let late = 0;
  let total = 0;
  for (let i = 0; i < 7; i++) {
    const dk = format(subDays(date, i), "yyyy-MM-dd");
    const dayRec = state.records[dk];
    if (dayRec) {
      for (const mid of Object.keys(dayRec)) {
        if (state.members.find((m) => m.id === mid)) {
          total++;
          if (dayRec[mid] === "present") present++;
          else if (dayRec[mid] === "absent") absent++;
          else if (dayRec[mid] === "late") late++;
        }
      }
    }
  }
  return { present, absent, late, total };
}

export function getMemberSummaryFromState(
  state: AttendanceData,
  memberId: string
): { present: number; absent: number; late: number; total: number; percentage: number } {
  let present = 0;
  let absent = 0;
  let late = 0;
  for (const dateKey of Object.keys(state.records)) {
    const st = state.records[dateKey][memberId];
    if (st === "present") present++;
    else if (st === "absent") absent++;
    else if (st === "late") late++;
  }
  const total = present + absent + late;
  const percentage = total > 0 ? Math.round((present / total) * 100) : 0;
  return { present, absent, late, total, percentage };
}

/* ─── Seed data (deterministic, no Math.random) ─── */
function seedMembers(): Member[] {
  return [
    { id: "m1", name: "Alex Chen", role: "Lead", order: 0 },
    { id: "m2", name: "Sarah Kim", role: "Designer", order: 1 },
    { id: "m3", name: "Mike Ross", role: "Developer", order: 2 },
    { id: "m4", name: "Priya Patel", role: "QA", order: 3 },
    { id: "m5", name: "Jordan Lee", role: "DevOps", order: 4 },
    { id: "m6", name: "Emma Wilson", role: "Developer", order: 5 },
    { id: "m7", name: "Raj Sharma", role: "PM", order: 6 },
    { id: "m8", name: "Lisa Zhang", role: "Designer", order: 7 },
  ];
}

// Deterministic pseudo-random based on index (avoids Math.random hydration mismatch)
function pseudoRandom(i: number): number {
  return ((i * 9301 + 49297) % 233280) / 233280;
}

function seedRecords(members: Member[]): Record<string, Record<string, Status>> {
  const records: Record<string, Record<string, Status>> = {};
  for (let i = 0; i < 14; i++) {
    const d = format(subDays(new Date(), i), "yyyy-MM-dd");
    records[d] = {};
    let idx = 0;
    for (const m of members) {
      const r = pseudoRandom(i * 100 + idx);
      if (r < 0.75) records[d][m.id] = "present";
      else if (r < 0.9) records[d][m.id] = "late";
      else records[d][m.id] = "absent";
      idx++;
    }
  }
  return records;
}

/* ─── Store ─── */
export const useAppStore = create<AppState>()(
  persist(
    (set) => {
      const initialMembers = seedMembers();
      const initialRecords = seedRecords(initialMembers);

      return {
        // Hydration tracking
        _hydrated: false,

        // Data
        members: initialMembers,
        records: initialRecords,
        defaultStatus: "present",

        // Nav
        activePage: "attendance",
        setActivePage: (p) => set({ activePage: p }),

        // Date
        selectedDate: format(new Date(), "yyyy-MM-dd"),
        setSelectedDate: (d) => set({ selectedDate: d }),
        prevDay: () =>
          set((s) => ({
            selectedDate: format(subDays(new Date(s.selectedDate + "T12:00:00"), 1), "yyyy-MM-dd"),
          })),
        nextDay: () =>
          set((s) => ({
            selectedDate: format(addDays(new Date(s.selectedDate + "T12:00:00"), 1), "yyyy-MM-dd"),
          })),
        goToday: () => set({ selectedDate: format(new Date(), "yyyy-MM-dd") }),

        // Members
        addMember: (name, role) =>
          set((s) => ({
            members: [
              ...s.members,
              {
                id: "m" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
                name,
                role,
                order: s.members.length,
              },
            ],
          })),

        updateMember: (id, name, role) =>
          set((s) => ({
            members: s.members.map((m) => (m.id === id ? { ...m, name, role } : m)),
          })),

        deleteMember: (id) =>
          set((s) => {
            const newMembers = s.members.filter((m) => m.id !== id);
            const newRecords = { ...s.records };
            for (const dateKey of Object.keys(newRecords)) {
              const { [id]: _, ...rest } = newRecords[dateKey];
              if (Object.keys(rest).length > 0) newRecords[dateKey] = rest;
              else delete newRecords[dateKey];
            }
            return { members: newMembers.map((m, i) => ({ ...m, order: i })), records: newRecords };
          }),

        reorderMembers: (members) => set({ members }),

        // Attendance
        setRecord: (memberId, status) =>
          set((s) => {
            const dateKey = s.selectedDate;
            return {
              records: {
                ...s.records,
                [dateKey]: { ...s.records[dateKey], [memberId]: status },
              },
            };
          }),

        markAllPresent: () =>
          set((s) => {
            const dateKey = s.selectedDate;
            const dayRecords: Record<string, Status> = {};
            for (const m of s.members) {
              dayRecords[m.id] = "present";
            }
            return {
              records: { ...s.records, [dateKey]: dayRecords },
            };
          }),

        setDefaultStatus: (s) => set({ defaultStatus: s }),
      };
    },
    {
      name: "quickmark-storage",
      version: 1,
      // Only persist data, not functions or transient state
      partialize: (state) => ({
        members: state.members,
        records: state.records,
        defaultStatus: state.defaultStatus,
        activePage: state.activePage,
        selectedDate: state.selectedDate,
      }),
      onRehydrateStorage: () => (state) => {
        // Mark as hydrated after localStorage is loaded
        if (state) state._hydrated = true;
      },
    }
  )
);
