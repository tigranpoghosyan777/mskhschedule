import { NextResponse } from "next/server";
import { generateSchedule } from "@/server/generate";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

// { apply: false } = preview only, { apply: true } = save the generated lessons
export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  return NextResponse.json(await generateSchedule(body?.apply === true));
}
