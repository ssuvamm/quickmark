import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { format, subDays, startOfDay, endOfDay } from 'date-fns'

export async function GET() {
  try {
    const today = startOfDay(new Date())
    const todayEnd = endOfDay(new Date())

    // Total students
    const totalStudents = await db.student.count()

    // Today's attendance
    const todayAttendance = await db.attendanceRecord.findMany({
      where: {
        date: {
          gte: today,
          lte: todayEnd
        }
      },
      include: { student: true }
    })

    const presentToday = todayAttendance.filter(r => r.status === 'PRESENT').length
    const absentToday = todayAttendance.filter(r => r.status === 'ABSENT').length
    const lateToday = todayAttendance.filter(r => r.status === 'LATE').length
    const attendancePercentage = totalStudents > 0
      ? Math.round(((presentToday + lateToday) / totalStudents) * 100)
      : 0

    // Weekly trend (last 7 days)
    const weeklyTrend = []
    for (let i = 6; i >= 0; i--) {
      const date = subDays(new Date(), i)
      const dayStart = startOfDay(date)
      const dayEnd = endOfDay(date)

      const dayRecords = await db.attendanceRecord.findMany({
        where: { date: { gte: dayStart, lte: dayEnd } }
      })

      const dayPresent = dayRecords.filter(r => r.status === 'PRESENT').length
      const dayAbsent = dayRecords.filter(r => r.status === 'ABSENT').length
      const dayLate = dayRecords.filter(r => r.status === 'LATE').length
      const total = dayRecords.length

      weeklyTrend.push({
        day: format(date, 'EEE'),
        date: format(date, 'MMM dd'),
        present: dayPresent,
        absent: dayAbsent,
        late: dayLate,
        total,
        percentage: total > 0 ? Math.round(((dayPresent + dayLate) / total) * 100) : 0
      })
    }

    // Section distribution
    const sections = await db.student.groupBy({
      by: ['section'],
      _count: { id: true }
    })

    // Recent activity (last 5 records)
    const recentActivity = await db.attendanceRecord.findMany({
      take: 5,
      orderBy: { createdAt: 'desc' },
      include: { student: true }
    })

    return NextResponse.json({
      totalStudents,
      presentToday,
      absentToday,
      lateToday,
      attendancePercentage,
      weeklyTrend,
      sectionDistribution: sections.map(s => ({
        section: s.section,
        count: s._count.id
      })),
      recentActivity
    })
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to fetch dashboard data'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
