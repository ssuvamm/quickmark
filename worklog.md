---
## Task ID: 2 - Full-Stack Developer
### Work Task
Build a complete Attendance Tracking Web App with Next.js 16, Prisma (SQLite), Zustand, Recharts, Framer Motion, and next-themes. Single-page architecture with tab-based client-side navigation.

### Work Summary

#### Database Schema
- Updated `prisma/schema.prisma` with `Student` and `AttendanceRecord` models, replacing the old `User` and `Post` models
- Ran `db:push` to sync schema with SQLite database
- Student has: id, name, studentId (unique), section, email, timestamps
- AttendanceRecord has: id, studentId (FK with cascade delete), date, status (PRESENT/ABSENT/LATE), note, timestamp
- Unique constraint on [studentId, date] to prevent duplicate records

#### API Routes (10 endpoints)
- `POST /api/students` - Create student with validation
- `GET /api/students` - List with search, section filter, pagination
- `GET /api/students/[id]` - Get student with attendance history
- `PUT /api/students/[id]` - Update student
- `DELETE /api/students/[id]` - Delete student (cascades to attendance)
- `POST /api/attendance` - Bulk mark attendance (upsert by studentId + date)
- `GET /api/attendance` - Get records by date range, section, student
- `PUT /api/attendance/[id]` - Update single record
- `DELETE /api/attendance/[id]` - Delete single record
- `GET /api/dashboard` - Stats: totals, weekly trend, section distribution, recent activity
- `GET /api/reports` - Student summaries with daily trends, filterable
- `GET /api/seed` - Seeds 18 students across 3 sections with 30 days of attendance data

#### State Management (Zustand)
- `src/lib/store.ts` - Global app state: activePage, sidebarOpen, selectedDate, filters (section/search)

#### Layout & Theming
- Updated `layout.tsx` with ThemeProvider (next-themes), Sonner toaster
- Created `src/components/theme-provider.tsx` wrapper
- Updated `globals.css` with teal/emerald primary palette, custom glassmorphism utilities, gradient classes, custom scrollbar styles

#### UI Components
- **AppSidebar** (`src/components/app-sidebar.tsx`): Fixed left sidebar with glassmorphism, navigation items with animated hover, dark mode toggle, responsive mobile Sheet variant
- **AppNavbar** (`src/components/app-navbar.tsx`): Sticky top bar with date picker (Calendar in Popover), search input, mobile hamburger menu

#### Pages (4 tab views)
- **Dashboard** (`src/components/pages/dashboard.tsx`): 4 animated stat cards with count-up, attendance percentage bar, weekly bar chart (Recharts), section donut chart, recent activity feed. Auto-seeds on first load.
- **Students** (`src/components/pages/students.tsx`): Search + section filter, paginated table with sticky headers, responsive mobile card view, add/edit dialog, delete confirmation dialog
- **Attendance** (`src/components/pages/attendance.tsx`): Tab view (Mark/History), status dropdown per student (color-coded), note inputs, mark-all-present, bulk save, history table
- **Reports** (`src/components/pages/reports.tsx`): Date range pickers, section/student filters, sortable summary table with percentage bars, line chart (attendance trend), bar chart (section comparison), CSV export

#### Architecture
- Single `/` route with client-side tab navigation via Zustand
- All components use `'use client'` directive
- Framer Motion for page transitions and animations
- Dark mode support via next-themes
- Zero lint errors
- Database seeded with 18 students, 3 sections, 30 days of attendance data
