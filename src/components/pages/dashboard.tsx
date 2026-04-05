'use client'

import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { Users, UserCheck, UserX, Clock, ArrowRight } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend
} from 'recharts'
import { format } from 'date-fns'
import { toast } from 'sonner'
import { useAppStore } from '@/lib/store'

interface DashboardData {
  totalStudents: number
  presentToday: number
  absentToday: number
  lateToday: number
  attendancePercentage: number
  weeklyTrend: {
    day: string
    date: string
    present: number
    absent: number
    late: number
    total: number
    percentage: number
  }[]
  sectionDistribution: { section: string; count: number }[]
  recentActivity: {
    id: string
    studentId: string
    date: string
    status: string
    note: string | null
    createdAt: string
    student: { name: string; section: string }
  }[]
}

const PIE_COLORS = ['#0d9488', '#f97316', '#8b5cf6']

const statCards = [
  {
    key: 'totalStudents',
    label: 'Total Students',
    icon: Users,
    gradient: 'gradient-teal'
  },
  {
    key: 'presentToday',
    label: 'Present Today',
    icon: UserCheck,
    gradient: 'gradient-green'
  },
  {
    key: 'absentToday',
    label: 'Absent Today',
    icon: UserX,
    gradient: 'gradient-coral'
  },
  {
    key: 'lateToday',
    label: 'Late Today',
    icon: Clock,
    gradient: 'gradient-amber'
  }
]

function AnimatedNumber({ value }: { value: number }) {
  const [count, setCount] = useState(0)

  useEffect(() => {
    let start = 0
    const end = value
    const duration = 800
    const increment = Math.max(1, Math.ceil(end / (duration / 16)))
    const timer = setInterval(() => {
      start += increment
      if (start >= end) {
        setCount(end)
        clearInterval(timer)
      } else {
        setCount(start)
      }
    }, 16)
    return () => clearInterval(timer)
  }, [value])

  return <span>{count}</span>
}

export function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null)
  const [loading, setLoading] = useState(true)
  const { setActivePage } = useAppStore()

  useEffect(() => {
    async function fetchDashboard() {
      try {
        // Check if we need to seed
        const studentsRes = await fetch('/api/students')
        const studentsData = await studentsRes.json()
        if (studentsData.total === 0) {
          await fetch('/api/seed')
          toast.success('Database seeded with sample data')
        }

        const res = await fetch('/api/dashboard')
        if (!res.ok) throw new Error('Failed to fetch')
        const json = await res.json()
        setData(json)
      } catch {
        toast.error('Failed to load dashboard data')
      } finally {
        setLoading(false)
      }
    }
    fetchDashboard()
  }, [])

  if (loading) {
    return (
      <div className="space-y-6">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="h-32 rounded-2xl bg-muted animate-pulse" />
        ))}
      </div>
    )
  }

  if (!data) return null

  const statusColor: Record<string, string> = {
    PRESENT: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300',
    ABSENT: 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300',
    LATE: 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300'
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="space-y-6"
    >
      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {statCards.map((card, index) => (
          <motion.div
            key={card.key}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.1 }}
            whileHover={{ scale: 1.02, y: -2 }}
            className="cursor-default"
          >
            <Card className="border-0 shadow-lg overflow-hidden">
              <div className={`${card.gradient} p-1`}>
                <div className="bg-card rounded-t-[calc(var(--radius)-2px)]" />
              </div>
              <CardContent className="pt-0 -mt-1">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">{card.label}</p>
                    <p className="text-3xl font-bold mt-1">
                      <AnimatedNumber value={data[card.key as keyof DashboardData] as number} />
                    </p>
                  </div>
                  <div className={`${card.gradient} w-12 h-12 rounded-xl flex items-center justify-center`}>
                    <card.icon className="w-6 h-6 text-white" />
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>

      {/* Attendance Percentage */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.3 }}
      >
        <Card className="border-0 shadow-lg">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium text-muted-foreground">Today&apos;s Attendance Rate</span>
              <span className="text-2xl font-bold text-primary">{data.attendancePercentage}%</span>
            </div>
            <div className="w-full bg-muted rounded-full h-3">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${data.attendancePercentage}%` }}
                transition={{ duration: 1, delay: 0.5 }}
                className="h-3 rounded-full gradient-teal"
              />
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Weekly Trend */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="lg:col-span-2"
        >
          <Card className="border-0 shadow-lg">
            <CardHeader>
              <CardTitle className="text-base">Weekly Attendance Trend</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.weeklyTrend} barGap={2}>
                    <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
                    <XAxis dataKey="day" fontSize={12} tickLine={false} axisLine={false} />
                    <YAxis fontSize={12} tickLine={false} axisLine={false} />
                    <Tooltip
                      contentStyle={{
                        borderRadius: '12px',
                        border: 'none',
                        boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
                        fontSize: '12px'
                      }}
                    />
                    <Bar dataKey="present" fill="#0d9488" name="Present" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="absent" fill="#ef4444" name="Absent" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="late" fill="#f59e0b" name="Late" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Section Distribution */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
        >
          <Card className="border-0 shadow-lg h-full">
            <CardHeader>
              <CardTitle className="text-base">Section Distribution</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-52">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={data.sectionDistribution}
                      cx="50%"
                      cy="50%"
                      innerRadius={45}
                      outerRadius={75}
                      paddingAngle={4}
                      dataKey="count"
                      nameKey="section"
                      label={({ section, count }) => `${section}: ${count}`}
                    >
                      {data.sectionDistribution.map((_, index) => (
                        <Cell key={`cell-${index}`} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        borderRadius: '12px',
                        border: 'none',
                        boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
                        fontSize: '12px'
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </div>

      {/* Recent Activity */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.6 }}
      >
        <Card className="border-0 shadow-lg">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-base">Recent Activity</CardTitle>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setActivePage('attendance')}
              className="gap-1 text-xs"
            >
              View All <ArrowRight className="w-3 h-3" />
            </Button>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {data.recentActivity.map((record) => (
                <div
                  key={record.id}
                  className="flex items-center justify-between p-3 rounded-xl hover:bg-muted/50 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-muted flex items-center justify-center text-xs font-bold">
                      {record.student.name.charAt(0)}
                    </div>
                    <div>
                      <p className="text-sm font-medium">{record.student.name}</p>
                      <p className="text-xs text-muted-foreground">
                        Section {record.student.section} &middot; {format(new Date(record.date), 'MMM dd')}
                      </p>
                    </div>
                  </div>
                  <Badge variant="secondary" className={statusColor[record.status] || ''}>
                    {record.status}
                  </Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </motion.div>
    </motion.div>
  )
}
