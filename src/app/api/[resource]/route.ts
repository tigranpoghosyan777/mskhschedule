import { NextResponse } from "next/server";
import { getResource } from "@/server/resources";
import { create, list } from "@/server/crud";

export const dynamic = "force-dynamic";
const notFound = () => NextResponse.json({ error: "Not found" }, { status: 404 });

export async function GET(_req: Request, { params }: { params: { resource: string } }) {
  const r = getResource(params.resource);
  return r ? list(r) : notFound();
}

export async function POST(request: Request, { params }: { params: { resource: string } }) {
  const r = getResource(params.resource);
  return r ? create(r, await request.json().catch(() => null)) : notFound();
}
