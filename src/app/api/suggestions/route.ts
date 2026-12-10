import { NextResponse } from "next/server";
import { z } from "zod";
import { loadAndSuggest } from "@/server/suggest";

export const dynamic = "force-dynamic";
const suggestSchema = z.object({
  groupId: z.number().int(), teacherId: z.number().int(),
  classroomId: z.number().int().nullish(),
  duration: z.number().int().min(5).max(240),
  excludeLessonId: z.number().int().nullish(),
  limit: z.number().int().min(1).max(12).default(6),
});

export async function POST(request: Request) {
  const parsed = suggestSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  return NextResponse.json(await loadAndSuggest(parsed.data));
}
