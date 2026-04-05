'use client'

import { useAppStore } from '@/lib/store'
import { AppSidebar } from '@/components/app-sidebar'
import { AppNavbar } from '@/components/app-navbar'
import { DashboardPage } from '@/components/pages/dashboard'
import { StudentsPage } from '@/components/pages/students'
import { AttendancePage } from '@/components/pages/attendance'
import { ReportsPage } from '@/components/pages/reports'
import { AnimatePresence, motion } from 'framer-motion'

export default function Home() {
  const { activePage } = useAppStore()

  return (
    <div className="min-h-screen bg-background">
      <AppSidebar />
      <div className="lg:pl-64 flex flex-col min-h-screen">
        <AppNavbar />
        <main className="flex-1 p-4 lg:p-6 max-w-[1400px] mx-auto w-full">
          <AnimatePresence mode="wait">
            <motion.div
              key={activePage}
              initial={{ opacity: 0, x: 10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -10 }}
              transition={{ duration: 0.25 }}
            >
              {activePage === 'dashboard' && <DashboardPage />}
              {activePage === 'students' && <StudentsPage />}
              {activePage === 'attendance' && <AttendancePage />}
              {activePage === 'reports' && <ReportsPage />}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
    </div>
  )
}
