---
## Task ID: 2 — Error Audit & Full Fix

### Issues Found & Fixed

#### 1. SSR Hydration Mismatch (Critical)
**Problem:** Zustand `persist` loads from `localStorage` on the client, but the server renders with seed data. `Math.random()` in seed records produced different output on server vs client. The `selectedDate` could also differ between server/client. This caused React hydration warnings and a flash of wrong content.
**Fix:** 
- Added `_hydrated: boolean` flag to store
- `onRehydrateStorage` callback sets `_hydrated = true` after localStorage loads
- Main page shows a loading spinner until `_hydrated` is true
- Replaced `Math.random()` with deterministic `pseudoRandom()` for seed data
- Removed all `get()` calls inside selectors (replaced with pure functions)

#### 2. Unused Imports
- `GripVertical` in team-manager.tsx → removed
- `History`, `subDays`, `addDays`, `isToday` in history-view.tsx → removed
- `React` unused default import → removed

#### 3. Store Getter Functions Bypass Selector Tracking
**Problem:** `getRecord()`, `getHistoryForDate()`, `getMemberSummary()` etc. used internal `get()` inside Zustand selectors, making dependency tracking impossible and causing unnecessary re-renders.
**Fix:** Extracted all helper functions as pure functions (`getRecordFromState`, `getHistoryForDateFromState`, `getDatesWithRecordsFromState`, `getWeeklySummaryFromState`, `getMemberSummaryFromState`). Components now select raw state slices and call pure functions.

#### 4. Dead Files
- `src/lib/db.ts` (stub) → deleted
- `db/custom.db` (SQLite from old app) → deleted

#### 5. Cross-Origin Dev Warning
**Problem:** `allowedDevOrigins` not configured in next.config.ts
**Fix:** Added `allowedDevOrigins` to next.config.ts

#### 6. Prisma Schema
**Status:** Left minimal placeholder model for dev.sh compatibility (db:push step). Not used by the app.

### Verification
- Zero lint errors
- 200 OK with clean compile
- No hydration warnings
- Proper loading → content transition
