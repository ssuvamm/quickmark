---
## Task ID: 1 — Complete Rebuild: Minimal Attendance App (QuickMark)

### Work Task
Rebuilt the attendance tracking app from scratch with a minimal, speed-first philosophy. Removed all complex features (charts, dashboards, sidebar, pagination, Prisma, API routes) and replaced with a hyper-simple localStorage-based SPA.

### Work Summary

#### Removed
- All Prisma database code (schema, API routes, db.ts)
- Complex dashboard with charts, donut graphs, stat cards
- Sidebar navigation
- Pagination system
- Multi-step forms
- Glassmorphism/gradient effects
- Framer Motion animations

#### Built
- **Zustand store with localStorage persistence** (`src/lib/store.ts`)
  - Members CRUD with ordering
  - Attendance records keyed by date
  - Weekly/member summary helpers
  - Default status setting

- **AttendanceList** (`src/components/attendance-list.tsx`)
  - One-tap status buttons (Present/Absent/Late) per member row
  - Keyboard shortcuts: P, A, L, Arrow Up/Down
  - Auto-save (no submit button)
  - Date switcher (Prev/Next/Today)
  - "Mark All Present" bulk action
  - Default status toggle
  - Quick summary badges (present/absent/late counts)

- **TeamManager** (`src/components/team-manager.tsx`)
  - Simple add/edit inline form (Name + Role)
  - Delete with confirmation dialog
  - Shows attendance % per member
  - Enter to save, Escape to cancel

- **HistoryView** (`src/components/history-view.tsx`)
  - Navigate dates with records
  - Weekly summary (4 stat cards)
  - Day records list with status badges
  - Full CSV export

- **Main page** (`src/app/page.tsx`)
  - Top tab navigation (Attendance | Team | History)
  - Dark mode toggle with Sun/Moon animation
  - Max-width centered layout (mobile-first)
  - Clean, minimal branding

#### Design
- Soft teal/emerald primary palette
- Rounded 2xl cards with subtle borders
- Light shadows, no glassmorphism
- Mobile-first with large tap targets
- Clean typography and spacing

#### Seeded Data
- 8 team members with roles
- 14 days of attendance history

#### Quality
- Zero lint errors
- 200 OK page loads
- ~40ms render time after initial compile
