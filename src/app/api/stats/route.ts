import { NextResponse } from "next/server";
import { prisma } from "@/server/db";
import { checkConflicts } from "@/server/conflicts";

export const dynamic = "force-dynamic";

export async function GET() {
  const [students, teachers, subjects, lessons, conflicts] = await Promise.all([
    prisma.studentGroup.aggregate({ _sum: { studentCount: true } }),
    prisma.teacher.count(), prisma.subject.count(), prisma.lesson.count(), checkConflicts(),
  ]);
  return NextResponse.json({ students: students._sum.studentCount ?? 0, teachers, subjects, lessons, conflicts: conflicts.length });
}
