'use client'

import { useEffect, useState, useCallback } from 'react'
import { motion } from 'framer-motion'
import { format, startOfDay, endOfDay } from 'date-fns'
import {
  CheckCircle2,
  XCircle,
  Clock,
  Save,
  CheckCheck,
  ClipboardCheck,
  History
} from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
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
import { toast } from 'sonner'
import { useAppStore } from '@/lib/store'

interface Student {
  id: string
  name: string
  studentId: string
  section: string
}

interface AttendanceEntry {
  studentId: string
  studentName: string
  studentSection: string
  status: 'PRESENT' | 'ABSENT' | 'LATE'
  note: string
}

interface HistoryRecord {
  id: string
  studentId: string
  date: string
  status: string
  note: string | null
  student: {
    name: string
    section: string
    studentId: string
  }
}

const STATUS_CONFIG = {
  PRESENT: {
    label: 'Present',
    color: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800',
    icon: CheckCircle2,
    dot: 'bg-emerald-500'
  },
  ABSENT: {
    label: 'Absent',
    color: 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300 border-red-200 dark:border-red-800',
    icon: XCircle,
    dot: 'bg-red-500'
  },
  LATE: {
    label: 'Late',
    color: 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300 border-amber-200 dark:border-amber-800',
    icon: Clock,
    dot: 'bg-amber-500'
  }
}

export function AttendancePage() {
  const { selectedDate, filters } = useAppStore()
  const [students, setStudents] = useState<Student[]>([])
  const [attendance, setAttendance] = useState<AttendanceEntry[]>([])
  const [history, setHistory] = useState<HistoryRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [activeTab, setActiveTab] = useState('mark')

  const fetchStudents = useCallback(async () => {
    try {
      const params = new URLSearchParams()
      if (filters.section) params.set('section', filters.section)
      params.set('limit', '100')

      const res = await fetch(`/api/students?${params}`)
      if (!res.ok) throw new Error('Failed to fetch students')
      const json = await res.json()
      return json.students
    } catch {
      toast.error('Failed to load students')
      return []
    }
  }, [filters.section])

  const fetchAttendance = useCallback(async (studentList: Student[]) => {
    try {
      const dateStart = startOfDay(selectedDate).toISOString()
      const dateEnd = endOfDay(selectedDate).toISOString()

      const params = new URLSearchParams({
        startDate: dateStart,
        endDate: dateEnd
      })

      const res = await fetch(`/api/attendance?${params}`)
      if (!res.ok) throw new Error('Failed to fetch attendance')
      const records = await res.json()

      // Map existing records to entries
      const existingMap = new Map<string, { status: string; note: string }>()
      records.forEach((r: HistoryRecord) => {
        existingMap.set(r.studentId, { status: r.status, note: r.note || '' })
      })

      // Build attendance entries for all students
      const entries = studentList.map((s) => {
        const existing = existingMap.get(s.id)
        return {
          studentId: s.id,
          studentName: s.name,
          studentSection: s.section,
          status: (existing?.status as 'PRESENT' | 'ABSENT' | 'LATE') || 'PRESENT',
          note: existing?.note || ''
        }
      })

      setAttendance(entries)
    } catch {
      toast.error('Failed to load attendance records')
    }
  }, [selectedDate])

  const fetchHistory = useCallback(async () => {
    try {
      const dateStart = startOfDay(selectedDate).toISOString()
      const dateEnd = endOfDay(selectedDate).toISOString()

      const params = new URLSearchParams({
        startDate: dateStart,
        endDate: dateEnd
      })

      const res = await fetch(`/api/attendance?${params}`)
      if (!res.ok) throw new Error('Failed to fetch')
      setHistory(await res.json())
    } catch {
      toast.error('Failed to load history')
    }
  }, [selectedDate])

  useEffect(() => {
    async function load() {
      setLoading(true)
      const studentList = await fetchStudents()
      setStudents(studentList)
      await fetchAttendance(studentList)
      await fetchHistory()
      setLoading(false)
    }
    load()
  }, [fetchStudents, fetchAttendance, fetchHistory])

  const updateStatus = (studentId: string, status: 'PRESENT' | 'ABSENT' | 'LATE') => {
    setAttendance((prev) =>
      prev.map((entry) =>
        entry.studentId === studentId ? { ...entry, status } : entry
      )
    )
  }

  const updateNote = (studentId: string, note: string) => {
    setAttendance((prev) =>
      prev.map((entry) =>
        entry.studentId === studentId ? { ...entry, note } : entry
      )
    )
  }

  const markAllPresent = () => {
    setAttendance((prev) =>
      prev.map((entry) => ({ ...entry, status: 'PRESENT' }))
    )
    toast.success('All students marked as present')
  }

  const saveAttendance = async () => {
    setSaving(true)
    try {
      const records = attendance.map((entry) => ({
        studentId: entry.studentId,
        status: entry.status,
        note: entry.note || null,
        date: selectedDate.toISOString()
      }))

      const res = await fetch('/api/attendance', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ records })
      })

      if (!res.ok) throw new Error('Failed to save')

      toast.success(`Attendance saved for ${format(selectedDate, 'MMM dd, yyyy')}`)
      fetchHistory()
    } catch {
      toast.error('Failed to save attendance')
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="space-y-6">
        {[1, 2, 3].map((i) => (
          <div key={i} className="h-16 rounded-2xl bg-muted animate-pulse" />
        ))}
      </div>
    )
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="space-y-6"
    >
      {/* Header */}
      <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold">
            {format(selectedDate, 'EEEE, MMMM d, yyyy')}
          </h3>
          <p className="text-sm text-muted-foreground">
            {students.length} students &middot;{' '}
            {attendance.filter((a) => a.status === 'PRESENT').length} present,{' '}
            {attendance.filter((a) => a.status === 'ABSENT').length} absent,{' '}
            {attendance.filter((a) => a.status === 'LATE').length} late
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={markAllPresent} className="gap-2">
            <CheckCheck className="w-4 h-4" />
            Mark All Present
          </Button>
          <Button onClick={saveAttendance} disabled={saving} className="gap-2">
            <Save className="w-4 h-4" />
            {saving ? 'Saving...' : 'Save'}
          </Button>
        </div>
      </div>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList>
          <TabsTrigger value="mark" className="gap-2">
            <ClipboardCheck className="w-4 h-4" />
            Mark Attendance
          </TabsTrigger>
          <TabsTrigger value="history" className="gap-2">
            <History className="w-4 h-4" />
            View History
          </TabsTrigger>
        </TabsList>

        <TabsContent value="mark" className="mt-4">
          <Card className="border-0 shadow-lg">
            <CardContent className="p-0">
              {attendance.length === 0 ? (
                <div className="p-12 text-center">
                  <ClipboardCheck className="w-12 h-12 mx-auto text-muted-foreground/50 mb-4" />
                  <p className="text-muted-foreground">No students to display</p>
                </div>
              ) : (
                <>
                  {/* Desktop Table */}
                  <div className="hidden md:block overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow className="hover:bg-transparent">
                          <TableHead className="w-12">#</TableHead>
                          <TableHead>Student Name</TableHead>
                          <TableHead>ID</TableHead>
                          <TableHead>Section</TableHead>
                          <TableHead className="w-44">Status</TableHead>
                          <TableHead>Note</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {attendance.map((entry, index) => (
                          <TableRow key={entry.studentId} className="group">
                            <TableCell className="text-muted-foreground text-sm">
                              {index + 1}
                            </TableCell>
                            <TableCell className="font-medium">{entry.studentName}</TableCell>
                            <TableCell>
                              <Badge variant="outline" className="text-xs">{entry.studentId}</Badge>
                            </TableCell>
                            <TableCell>
                              <Badge className="bg-primary/10 text-primary border-primary/20 text-xs">
                                {entry.studentSection}
                              </Badge>
                            </TableCell>
                            <TableCell>
                              <Select
                                value={entry.status}
                                onValueChange={(val) => updateStatus(entry.studentId, val as 'PRESENT' | 'ABSENT' | 'LATE')}
                              >
                                <SelectTrigger className={`h-8 text-xs ${STATUS_CONFIG[entry.status].color} border`}>
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                  {Object.entries(STATUS_CONFIG).map(([key, config]) => (
                                    <SelectItem key={key} value={key}>
                                      <div className="flex items-center gap-2">
                                        <div className={`w-2 h-2 rounded-full ${config.dot}`} />
                                        {config.label}
                                      </div>
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            </TableCell>
                            <TableCell>
                              <Input
                                className="h-8 text-xs"
                                placeholder="Add note..."
                                value={entry.note}
                                onChange={(e) => updateNote(entry.studentId, e.target.value)}
                              />
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>

                  {/* Mobile Cards */}
                  <div className="md:hidden divide-y max-h-[60vh] overflow-y-auto custom-scrollbar">
                    {attendance.map((entry) => (
                      <div key={entry.studentId} className="p-4 space-y-3">
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="font-medium text-sm">{entry.studentName}</p>
                            <p className="text-xs text-muted-foreground">
                              {entry.studentId} &middot; Sec {entry.studentSection}
                            </p>
                          </div>
                          <Select
                            value={entry.status}
                            onValueChange={(val) => updateStatus(entry.studentId, val as 'PRESENT' | 'ABSENT' | 'LATE')}
                          >
                            <SelectTrigger className={`h-8 w-28 text-xs ${STATUS_CONFIG[entry.status].color} border`}>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              {Object.entries(STATUS_CONFIG).map(([key, config]) => (
                                <SelectItem key={key} value={key}>
                                  <div className="flex items-center gap-2">
                                    <div className={`w-2 h-2 rounded-full ${config.dot}`} />
                                    {config.label}
                                  </div>
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                        <Input
                          className="h-8 text-xs"
                          placeholder="Add note..."
                          value={entry.note}
                          onChange={(e) => updateNote(entry.studentId, e.target.value)}
                        />
                      </div>
                    ))}
                  </div>
                </>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="history" className="mt-4">
          <Card className="border-0 shadow-lg">
            <CardHeader>
              <CardTitle className="text-base">
                Attendance for {format(selectedDate, 'MMMM d, yyyy')}
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              {history.length === 0 ? (
                <div className="p-12 text-center">
                  <History className="w-12 h-12 mx-auto text-muted-foreground/50 mb-4" />
                  <p className="text-muted-foreground">No attendance records for this date</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow className="hover:bg-transparent">
                        <TableHead>Student</TableHead>
                        <TableHead>ID</TableHead>
                        <TableHead>Section</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Note</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {history.map((record) => (
                        <TableRow key={record.id}>
                          <TableCell className="font-medium">
                            {record.student.name}
                          </TableCell>
                          <TableCell className="text-sm">{record.student.studentId}</TableCell>
                          <TableCell>
                            <Badge className="bg-primary/10 text-primary border-primary/20 text-xs">
                              {record.student.section}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <Badge variant="secondary" className={STATUS_CONFIG[record.status as keyof typeof STATUS_CONFIG]?.color || ''}>
                              {record.status}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-sm text-muted-foreground">
                            {record.note || '—'}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </motion.div>
  )
}
