import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/prisma/db";

export const dynamic = "force-dynamic";

const travelSchema = z.array(
  z
    .object({
      fromId: z.number().int(),
      toId: z.number().int(),
      minutes: z.number().int().min(0).max(600),
    })
    .refine((r) => r.fromId !== r.toId),
);

export async function GET() {
  const rows = await db.orm.public.BranchTravel.all();
  return NextResponse.json(rows);
}

// Replaces all travel times. Each pair is stored in both directions.
export async function PUT(request: Request) {
  const parsed = travelSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const data = parsed.data.flatMap((r) => [
    r,
    { fromId: r.toId, toId: r.fromId, minutes: r.minutes },
  ]);

  await db.orm.public.BranchTravel.where((m) => m.minutes.gte(0)).deleteAll();

  const seen = new Set<string>();
  for (const row of data) {
    const key = `${row.fromId}->${row.toId}`;
    if (seen.has(key)) continue;
    seen.add(key);
    await db.orm.public.BranchTravel.create(row);
  }

  const updated = await db.orm.public.BranchTravel.all();
  return NextResponse.json(updated);
}