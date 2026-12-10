import { NextResponse } from "next/server";
import { z } from "zod";
import { checkConflicts } from "@/server/conflicts";
import { lessonBase } from "@/server/resources";

export const dynamic = "force-dynamic";
const checkSchema = lessonBase.extend({ id: z.number().int().optional() });

// Conflicts a lesson would cause if it were saved (id = the lesson being edited, if any)
export async function POST(request: Request) {
  const parsed = checkSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  return NextResponse.json(await checkConflicts(parsed.data));
}
