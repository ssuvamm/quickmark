import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { subDays, startOfDay } from 'date-fns'

export async function GET() {
  try {
    // Check if data already exists
    const existingStudents = await db.student.count()
    if (existingStudents > 0) {
      return NextResponse.json({ message: 'Database already seeded', count: existingStudents })
    }

    const sections = ['A', 'B', 'C']
    const firstNames = [
      'Emma', 'Liam', 'Olivia', 'Noah', 'Ava',
      'Ethan', 'Sophia', 'Mason', 'Isabella', 'James',
      'Mia', 'Benjamin', 'Charlotte', 'Lucas', 'Amelia',
      'Henry', 'Harper', 'Alexander', 'Evelyn', 'Daniel',
      'Abigail', 'Michael', 'Emily', 'Sebastian', 'Elizabeth'
    ]
    const lastNames = [
      'Smith', 'Johnson', 'Williams', 'Brown', 'Jones',
      'Garcia', 'Miller', 'Davis', 'Rodriguez', 'Martinez',
      'Hernandez', 'Lopez', 'Gonzalez', 'Wilson', 'Anderson',
      'Thomas', 'Taylor', 'Moore', 'Jackson', 'Martin'
    ]

    // Create 18 students
    const students = []
    for (let i = 0; i < 18; i++) {
      const section = sections[i % 3]
      const studentNum = String(i + 1).padStart(3, '0')
      const studentId = `STU${section}${studentNum}`
      const name = `${firstNames[i]} ${lastNames[i]}`
      const email = `${firstNames[i].toLowerCase()}.${lastNames[i].toLowerCase()}@school.edu`

      const student = await db.student.create({
        data: { name, studentId, section, email }
      })
      students.push(student)
    }

    // Create 30 days of attendance
    const statuses = ['PRESENT', 'PRESENT', 'PRESENT', 'PRESENT', 'PRESENT', 'PRESENT', 'PRESENT', 'ABSENT', 'LATE', 'PRESENT']
    const notes = [null, null, null, null, null, null, null, 'Sick leave', 'Traffic delay', null]

    for (let day = 29; day >= 0; day--) {
      const date = startOfDay(subDays(new Date(), day))

      for (const student of students) {
        const randIdx = Math.floor(Math.random() * statuses.length)
        const status = statuses[randIdx]

        await db.attendanceRecord.create({
          data: {
            studentId: student.id,
            date,
            status,
            note: status === 'ABSENT' || status === 'LATE' ? notes[randIdx] : null
          }
        })
      }
    }

    return NextResponse.json({
      message: 'Database seeded successfully',
      studentsCount: students.length,
      attendanceDays: 30
    })
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to seed database'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
