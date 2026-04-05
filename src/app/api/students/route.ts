import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { name, studentId, section, email } = body

    if (!name || !studentId || !section) {
      return NextResponse.json(
        { error: 'Name, studentId, and section are required' },
        { status: 400 }
      )
    }

    const student = await db.student.create({
      data: { name, studentId, section, email }
    })

    return NextResponse.json(student, { status: 201 })
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to create student'
    if (message.includes('Unique')) {
      return NextResponse.json({ error: 'Student ID already exists' }, { status: 409 })
    }
    return NextResponse.json({ error: message }, { status: 500 })
  }
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const search = searchParams.get('search') || ''
    const section = searchParams.get('section') || ''
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '50')

    const where: Record<string, unknown> = {}
    if (search) {
      where.OR = [
        { name: { contains: search } },
        { studentId: { contains: search } },
        { email: { contains: search } }
      ]
    }
    if (section) {
      where.section = section
    }

    const [students, total] = await Promise.all([
      db.student.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
        include: {
          _count: { select: { attendance: true } }
        }
      }),
      db.student.count({ where })
    ])

    return NextResponse.json({
      students,
      total,
      page,
      totalPages: Math.ceil(total / limit)
    })
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to fetch students'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
