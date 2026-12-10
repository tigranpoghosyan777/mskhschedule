import { NextResponse } from "next/server";
import { checkConflicts } from "@/server/conflicts";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json(await checkConflicts());
}
