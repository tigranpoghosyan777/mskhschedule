import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/server/db";

export const dynamic = "force-dynamic";
const travelSchema = z.array(
  z.object({ fromId: z.number().int(), toId: z.number().int(), minutes: z.number().int().min(0).max(600) })
    .refine((r) => r.fromId !== r.toId)
);

export async function GET() {
  return NextResponse.json(await prisma.branchTravel.findMany());
}

// Replaces all travel times. Each pair is stored in both directions.
export async function PUT(request: Request) {
  const parsed = travelSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  const data = parsed.data.flatMap((r) => [r, { fromId: r.toId, toId: r.fromId, minutes: r.minutes }]);
  await prisma.$transaction([
    prisma.branchTravel.deleteMany(),
    prisma.branchTravel.createMany({ data, skipDuplicates: true }),
  ]);
  return NextResponse.json(await prisma.branchTravel.findMany());
}
