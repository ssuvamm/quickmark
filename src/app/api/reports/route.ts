import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const startDate = searchParams.get('startDate')
    const endDate = searchParams.get('endDate')
    const section = searchParams.get('section') || ''
    const studentSearch = searchParams.get('studentSearch') || ''

    const where: Record<string, unknown> = {}

    if (startDate || endDate) {
      where.date = {}
      if (startDate) (where.date as Record<string, unknown>).gte = new Date(startDate)
      if (endDate) (where.date as Record<string, unknown>).lte = new Date(endDate)
    }

    if (section || studentSearch) {
      where.student = {}
      if (section) (where.student as Record<string, unknown>).section = section
      if (studentSearch) (where.student as Record<string, unknown>).name = { contains: studentSearch }
    }

    const records = await db.attendanceRecord.findMany({
      where,
      include: { student: true },
      orderBy: [{ date: 'desc' }, { student: { name: 'asc' } }]
    })

    // Build student summaries
    const studentMap = new Map<string, {
      studentId: string
      studentName: string
      section: string
      totalDays: number
      present: number
      absent: number
      late: number
    }>()

    for (const record of records) {
      const key = record.studentId
      if (!studentMap.has(key)) {
        studentMap.set(key, {
          studentId: record.studentId,
          studentName: record.student.name,
          section: record.student.section,
          totalDays: 0,
          present: 0,
          absent: 0,
          late: 0
        })
      }
      const summary = studentMap.get(key)!
      summary.totalDays++
      if (record.status === 'PRESENT') summary.present++
      else if (record.status === 'ABSENT') summary.absent++
      else if (record.status === 'LATE') summary.late++
    }

    const summaries = Array.from(studentMap.values()).map(s => ({
      ...s,
      percentage: s.totalDays > 0
        ? Math.round(((s.present + s.late) / s.totalDays) * 100)
        : 0
    }))

    // Daily trend
    const dailyTrend = new Map<string, { date: string; present: number; absent: number; late: number }>()
    for (const record of records) {
      const dateKey = record.date.toISOString().split('T')[0]
      if (!dailyTrend.has(dateKey)) {
        dailyTrend.set(dateKey, { date: dateKey, present: 0, absent: 0, late: 0 })
      }
      const day = dailyTrend.get(dateKey)!
      if (record.status === 'PRESENT') day.present++
      else if (record.status === 'ABSENT') day.absent++
      else if (record.status === 'LATE') day.late++
    }

    return NextResponse.json({
      summaries,
      dailyTrend: Array.from(dailyTrend.values()).sort((a, b) => a.date.localeCompare(b.date)),
      totalRecords: records.length
    })
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to fetch reports'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
