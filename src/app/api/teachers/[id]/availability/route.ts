import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/server/db";
import { endMin, startMin, weekday } from "@/server/resources";

export const dynamic = "force-dynamic";
const slots = z.array(z.object({ weekday, startMin, endMin }).refine((s) => s.startMin < s.endMin));
const read = (teacherId: number) =>
  prisma.teacherAvailability.findMany({ where: { teacherId }, orderBy: [{ weekday: "asc" }, { startMin: "asc" }] });

export async function GET(_req: Request, { params }: { params: { id: string } }) {
  return NextResponse.json(await read(Number(params.id)));
}

// Replaces the teacher's whole availability list. An empty list means "no restriction".
export async function PUT(request: Request, { params }: { params: { id: string } }) {
  const parsed = slots.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  const teacherId = Number(params.id);
  await prisma.$transaction([
    prisma.teacherAvailability.deleteMany({ where: { teacherId } }),
    prisma.teacherAvailability.createMany({ data: parsed.data.map((s) => ({ ...s, teacherId })) }),
  ]);
  return NextResponse.json(await read(teacherId));
}
