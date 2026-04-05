import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const body = await request.json()
    const { status, note } = body

    const record = await db.attendanceRecord.update({
      where: { id },
      data: { status, note }
    })

    return NextResponse.json(record)
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to update attendance'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    await db.attendanceRecord.delete({ where: { id } })
    return NextResponse.json({ success: true })
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to delete attendance'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
