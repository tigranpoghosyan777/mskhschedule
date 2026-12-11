import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/prisma/db";

export const dynamic = "force-dynamic";

const slotSchema = z
  .object({
    weekday: z.number().int().min(1).max(7),
    startMin: z.number().int().min(0).max(1439),
    endMin: z.number().int().min(1).max(1440),
  })
  .refine((s) => s.startMin < s.endMin);

const bodySchema = z.array(slotSchema);

export async function GET(
  _request: Request,
  context: { params: { id: string } },
) {
  const teacherId = Number(context.params.id);
  if (!Number.isInteger(teacherId) || teacherId <= 0) {
    return NextResponse.json({ error: "Invalid teacher id" }, { status: 400 });
  }

  const allRows = await db.orm.public.TeacherAvailability.all();
  const rows = allRows.filter((r) => r.teacherId === teacherId);
  return NextResponse.json(rows);
}

export async function PUT(
  request: Request,
  context: { params: { id: string } },
) {
  const teacherId = Number(context.params.id);
  if (!Number.isInteger(teacherId) || teacherId <= 0) {
    return NextResponse.json({ error: "Invalid teacher id" }, { status: 400 });
  }

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  await db.orm.public.TeacherAvailability
    .where((m) => m.teacherId.eq(teacherId))
    .deleteAll();

  for (const slot of parsed.data) {
    await db.orm.public.TeacherAvailability.create({
      teacherId,
      weekday: slot.weekday,
      startMin: slot.startMin,
      endMin: slot.endMin,
    });
  }

  const allRows = await db.orm.public.TeacherAvailability.all();
  return NextResponse.json(allRows.filter((r) => r.teacherId === teacherId));
}