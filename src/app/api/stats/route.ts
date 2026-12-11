import { NextResponse } from "next/server";
import { db } from "@/prisma/db";

export const dynamic = "force-dynamic";

export async function GET() {
  const [
    teachers,
    subjects,
    branches,
    classrooms,
    groups,
    lessons,
    requirements,
  ] = await Promise.all([
    db.orm.public.Teacher.all(),
    db.orm.public.Subject.all(),
    db.orm.public.Branch.all(),
    db.orm.public.Classroom.all(),
    db.orm.public.StudentGroup.all(),
    db.orm.public.Lesson.all(),
    db.orm.public.Requirement.all(),
  ]);

  return NextResponse.json({
    teachers: teachers.length,
    subjects: subjects.length,
    branches: branches.length,
    classrooms: classrooms.length,
    groups: groups.length,
    lessons: lessons.length,
    requirements: requirements.length,
  });
}