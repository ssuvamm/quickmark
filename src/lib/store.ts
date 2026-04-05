import { create } from 'zustand'

export type ActivePage = 'dashboard' | 'students' | 'attendance' | 'reports'

interface AppState {
  activePage: ActivePage
  setActivePage: (page: ActivePage) => void
  sidebarOpen: boolean
  setSidebarOpen: (open: boolean) => void
  toggleSidebar: () => void
  selectedDate: Date
  setSelectedDate: (date: Date) => void
  filters: {
    section: string
    search: string
  }
  setFilters: (filters: Partial<{ section: string; search: string }>) => void
  resetFilters: () => void
}

export const useAppStore = create<AppState>((set) => ({
  activePage: 'dashboard',
  setActivePage: (page) => set({ activePage: page }),
  sidebarOpen: false,
  setSidebarOpen: (open) => set({ sidebarOpen: open }),
  toggleSidebar: () => set((state) => ({ sidebarOpen: !state.sidebarOpen })),
  selectedDate: new Date(),
  setSelectedDate: (date) => set({ selectedDate: date }),
  filters: {
    section: '',
    search: ''
  },
  setFilters: (filters) =>
    set((state) => ({
      filters: { ...state.filters, ...filters }
    })),
  resetFilters: () =>
    set({
      filters: {
        section: '',
        search: ''
      }
    })
}))
