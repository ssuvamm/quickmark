'use client'

import { useEffect, useState, useCallback } from 'react'
import { motion } from 'framer-motion'
import { format, subDays, startOfDay } from 'date-fns'
import {
  Download,
  FileSpreadsheet,
  Search,
  ArrowUpDown,
  BarChart3,
  TrendingUp
} from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '@/components/ui/table'
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend
} from 'recharts'
import { toast } from 'sonner'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Calendar } from '@/components/ui/calendar'
import { CalendarIcon } from 'lucide-react'
import { cn } from '@/lib/utils'

interface StudentSummary {
  studentId: string
  studentName: string
  section: string
  totalDays: number
  present: number
  absent: number
  late: number
  percentage: number
}

interface DailyTrend {
  date: string
  present: number
  absent: number
  late: number
}

type SortField = 'studentName' | 'section' | 'totalDays' | 'present' | 'absent' | 'late' | 'percentage'
type SortDir = 'asc' | 'desc'

export function ReportsPage() {
  const [summaries, setSummaries] = useState<StudentSummary[]>([])
  const [dailyTrend, setDailyTrend] = useState<DailyTrend[]>([])
  const [loading, setLoading] = useState(true)
  const [sortField, setSortField] = useState<SortField>('studentName')
  const [sortDir, setSortDir] = useState<SortDir>('asc')
  const [sectionFilter, setSectionFilter] = useState('')
  const [studentSearch, setStudentSearch] = useState('')
  const [startDate, setStartDate] = useState<Date | undefined>(subDays(new Date(), 30))
  const [endDate, setEndDate] = useState<Date | undefined>(new Date())

  const fetchReports = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      if (startDate) params.set('startDate', startOfDay(startDate).toISOString())
      if (endDate) params.set('endDate', startOfDay(endDate).toISOString())
      if (sectionFilter) params.set('section', sectionFilter)
      if (studentSearch) params.set('studentSearch', studentSearch)

      const res = await fetch(`/api/reports?${params}`)
      if (!res.ok) throw new Error('Failed to fetch')
      const json = await res.json()
      setSummaries(json.summaries)
      setDailyTrend(json.dailyTrend)
    } catch {
      toast.error('Failed to load report data')
    } finally {
      setLoading(false)
    }
  }, [startDate, endDate, sectionFilter, studentSearch])

  useEffect(() => {
    fetchReports()
  }, [fetchReports])

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDir(sortDir === 'asc' ? 'desc' : 'asc')
    } else {
      setSortField(field)
      setSortDir('asc')
    }
  }

  const sortedSummaries = [...summaries].sort((a, b) => {
    const aVal = a[sortField]
    const bVal = b[sortField]
    if (typeof aVal === 'string' && typeof bVal === 'string') {
      return sortDir === 'asc' ? aVal.localeCompare(bVal) : bVal.localeCompare(aVal)
    }
    return sortDir === 'asc' ? (aVal as number) - (bVal as number) : (bVal as number) - (aVal as number)
  })

  const exportCSV = () => {
    if (sortedSummaries.length === 0) {
      toast.error('No data to export')
      return
    }

    const headers = ['Student Name', 'Section', 'Total Days', 'Present', 'Absent', 'Late', 'Percentage (%)']
    const rows = sortedSummaries.map((s) => [
      s.studentName,
      s.section,
      s.totalDays,
      s.present,
      s.absent,
      s.late,
      s.percentage
    ])

    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n')
    const blob = new Blob([csv], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `attendance-report-${format(new Date(), 'yyyy-MM-dd')}.csv`
    a.click()
    URL.revokeObjectURL(url)
    toast.success('Report exported as CSV')
  }

  const SortHeader = ({ field, children }: { field: SortField; children: React.ReactNode }) => (
    <TableHead
      className="cursor-pointer select-none hover:text-foreground"
      onClick={() => handleSort(field)}
    >
      <div className="flex items-center gap-1">
        {children}
        <ArrowUpDown className="w-3 h-3 opacity-50" />
      </div>
    </TableHead>
  )

  // Section comparison data
  const sectionData = summaries.reduce((acc, s) => {
    const existing = acc.find((a) => a.section === s.section)
    if (existing) {
      existing.present += s.present
      existing.absent += s.absent
      existing.late += s.late
      existing.total += s.totalDays
    } else {
      acc.push({
        section: `Section ${s.section}`,
        present: s.present,
        absent: s.absent,
        late: s.late,
        total: s.totalDays
      })
    }
    return acc
  }, [] as { section: string; present: number; absent: number; late: number; total: number }[])

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="space-y-6"
    >
      {/* Filters */}
      <Card className="border-0 shadow-lg">
        <CardContent className="p-4">
          <div className="flex flex-col md:flex-row gap-3 items-end">
            {/* Date Range */}
            <div className="flex flex-col gap-1">
              <label className="text-xs font-medium text-muted-foreground">Start Date</label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button variant="outline" className={cn('w-44 justify-start text-left font-normal gap-2')}>
                    <CalendarIcon className="w-4 h-4" />
                    {startDate ? format(startDate, 'MMM dd, yyyy') : 'Pick a date'}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar
                    mode="single"
                    selected={startDate}
                    onSelect={setStartDate}
                    initialFocus
                  />
                </PopoverContent>
              </Popover>
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-xs font-medium text-muted-foreground">End Date</label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button variant="outline" className={cn('w-44 justify-start text-left font-normal gap-2')}>
                    <CalendarIcon className="w-4 h-4" />
                    {endDate ? format(endDate, 'MMM dd, yyyy') : 'Pick a date'}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar
                    mode="single"
                    selected={endDate}
                    onSelect={setEndDate}
                    initialFocus
                  />
                </PopoverContent>
              </Popover>
            </div>

            {/* Section */}
            <div className="flex flex-col gap-1">
              <label className="text-xs font-medium text-muted-foreground">Section</label>
              <Select value={sectionFilter} onValueChange={(v) => setSectionFilter(v === 'all' ? '' : v)}>
                <SelectTrigger className="w-36">
                  <SelectValue placeholder="All Sections" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Sections</SelectItem>
                  <SelectItem value="A">Section A</SelectItem>
                  <SelectItem value="B">Section B</SelectItem>
                  <SelectItem value="C">Section C</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Search */}
            <div className="flex flex-col gap-1 flex-1">
              <label className="text-xs font-medium text-muted-foreground">Student Search</label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  placeholder="Search by name..."
                  className="pl-9"
                  value={studentSearch}
                  onChange={(e) => setStudentSearch(e.target.value)}
                />
              </div>
            </div>

            {/* Export */}
            <Button onClick={exportCSV} className="gap-2 shrink-0">
              <Download className="w-4 h-4" />
              Export CSV
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Summary Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card className="border-0 shadow-lg">
          <CardContent className="p-4 text-center">
            <p className="text-2xl font-bold text-primary">{summaries.length}</p>
            <p className="text-xs text-muted-foreground mt-1">Students</p>
          </CardContent>
        </Card>
        <Card className="border-0 shadow-lg">
          <CardContent className="p-4 text-center">
            <p className="text-2xl font-bold text-emerald-600">
              {dailyTrend.reduce((a, d) => a + d.present, 0)}
            </p>
            <p className="text-xs text-muted-foreground mt-1">Total Present</p>
          </CardContent>
        </Card>
        <Card className="border-0 shadow-lg">
          <CardContent className="p-4 text-center">
            <p className="text-2xl font-bold text-red-600">
              {dailyTrend.reduce((a, d) => a + d.absent, 0)}
            </p>
            <p className="text-xs text-muted-foreground mt-1">Total Absent</p>
          </CardContent>
        </Card>
        <Card className="border-0 shadow-lg">
          <CardContent className="p-4 text-center">
            <p className="text-2xl font-bold text-amber-600">
              {dailyTrend.reduce((a, d) => a + d.late, 0)}
            </p>
            <p className="text-xs text-muted-foreground mt-1">Total Late</p>
          </CardContent>
        </Card>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Attendance Trend */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
        >
          <Card className="border-0 shadow-lg">
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <TrendingUp className="w-4 h-4" />
                Attendance Trend
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={dailyTrend}>
                    <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
                    <XAxis
                      dataKey="date"
                      fontSize={11}
                      tickLine={false}
                      axisLine={false}
                      tickFormatter={(val) => format(new Date(val), 'MMM dd')}
                    />
                    <YAxis fontSize={11} tickLine={false} axisLine={false} />
                    <Tooltip
                      contentStyle={{
                        borderRadius: '12px',
                        border: 'none',
                        boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
                        fontSize: '12px'
                      }}
                      labelFormatter={(val) => format(new Date(val), 'MMM dd, yyyy')}
                    />
                    <Legend />
                    <Line type="monotone" dataKey="present" stroke="#0d9488" strokeWidth={2} name="Present" dot={false} />
                    <Line type="monotone" dataKey="absent" stroke="#ef4444" strokeWidth={2} name="Absent" dot={false} />
                    <Line type="monotone" dataKey="late" stroke="#f59e0b" strokeWidth={2} name="Late" dot={false} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Section Comparison */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
        >
          <Card className="border-0 shadow-lg">
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <BarChart3 className="w-4 h-4" />
                Section Comparison
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={sectionData} barGap={2}>
                    <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
                    <XAxis dataKey="section" fontSize={12} tickLine={false} axisLine={false} />
                    <YAxis fontSize={12} tickLine={false} axisLine={false} />
                    <Tooltip
                      contentStyle={{
                        borderRadius: '12px',
                        border: 'none',
                        boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
                        fontSize: '12px'
                      }}
                    />
                    <Legend />
                    <Bar dataKey="present" fill="#0d9488" name="Present" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="absent" fill="#ef4444" name="Absent" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="late" fill="#f59e0b" name="Late" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </div>

      {/* Summary Table */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
      >
        <Card className="border-0 shadow-lg">
          <CardHeader>
            <CardTitle className="text-base">Student Attendance Summary</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {loading ? (
              <div className="p-8 space-y-4">
                {[1, 2, 3, 4, 5].map((i) => (
                  <div key={i} className="h-12 bg-muted rounded-lg animate-pulse" />
                ))}
              </div>
            ) : sortedSummaries.length === 0 ? (
              <div className="p-12 text-center">
                <FileSpreadsheet className="w-12 h-12 mx-auto text-muted-foreground/50 mb-4" />
                <p className="text-muted-foreground">No data available for the selected filters</p>
              </div>
            ) : (
              <div className="overflow-x-auto max-h-96 overflow-y-auto custom-scrollbar">
                <Table>
                  <TableHeader className="sticky top-0 bg-card z-10">
                    <TableRow className="hover:bg-transparent">
                      <SortHeader field="studentName">Student</SortHeader>
                      <SortHeader field="section">Section</SortHeader>
                      <SortHeader field="totalDays">Total Days</SortHeader>
                      <SortHeader field="present">Present</SortHeader>
                      <SortHeader field="absent">Absent</SortHeader>
                      <SortHeader field="late">Late</SortHeader>
                      <SortHeader field="percentage">Rate</SortHeader>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {sortedSummaries.map((s) => (
                      <TableRow key={s.studentId}>
                        <TableCell className="font-medium">{s.studentName}</TableCell>
                        <TableCell>
                          <Badge className="bg-primary/10 text-primary border-primary/20 text-xs">
                            {s.section}
                          </Badge>
                        </TableCell>
                        <TableCell>{s.totalDays}</TableCell>
                        <TableCell>
                          <span className="text-emerald-600 font-medium">{s.present}</span>
                        </TableCell>
                        <TableCell>
                          <span className="text-red-600 font-medium">{s.absent}</span>
                        </TableCell>
                        <TableCell>
                          <span className="text-amber-600 font-medium">{s.late}</span>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <div className="w-16 bg-muted rounded-full h-2">
                              <div
                                className="h-2 rounded-full transition-all"
                                style={{
                                  width: `${Math.min(s.percentage, 100)}%`,
                                  backgroundColor:
                                    s.percentage >= 80 ? '#0d9488' :
                                    s.percentage >= 60 ? '#f59e0b' : '#ef4444'
                                }}
                              />
                            </div>
                            <span className="text-sm font-medium">{s.percentage}%</span>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>
      </motion.div>
    </motion.div>
  )
}
