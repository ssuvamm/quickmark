import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const records = body.records // Array of {studentId, status, note, date}

    if (!records || !Array.isArray(records) || records.length === 0) {
      return NextResponse.json(
        { error: 'records array is required' },
        { status: 400 }
      )
    }

    const results = await Promise.all(
      records.map(async (record: { studentId: string; status: string; note?: string; date: string }) => {
        const date = new Date(record.date)
        // Normalize date to start of day
        date.setHours(0, 0, 0, 0)

        return db.attendanceRecord.upsert({
          where: {
            studentId_date: {
              studentId: record.studentId,
              date
            }
          },
          update: {
            status: record.status,
            note: record.note
          },
          create: {
            studentId: record.studentId,
            date,
            status: record.status,
            note: record.note
          }
        })
      })
    )

    return NextResponse.json({ success: true, count: results.length })
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to mark attendance'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const startDate = searchParams.get('startDate')
    const endDate = searchParams.get('endDate')
    const section = searchParams.get('section') || ''
    const studentId = searchParams.get('studentId') || ''

    const where: Record<string, unknown> = {}

    if (startDate || endDate) {
      where.date = {}
      if (startDate) (where.date as Record<string, unknown>).gte = new Date(startDate)
      if (endDate) (where.date as Record<string, unknown>).lte = new Date(endDate)
    }

    if (studentId) {
      where.studentId = studentId
    }

    const includeFilter: Record<string, unknown> = { student: true }
    if (section) {
      includeFilter.student = { where: { section } }
    }

    const records = await db.attendanceRecord.findMany({
      where,
      include: includeFilter,
      orderBy: [{ date: 'desc' }, { createdAt: 'desc' }]
    })

    return NextResponse.json(records)
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to fetch attendance'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
