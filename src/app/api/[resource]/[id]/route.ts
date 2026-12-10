import { NextResponse } from "next/server";
import { getResource } from "@/server/resources";
import { remove, update } from "@/server/crud";

export const dynamic = "force-dynamic";
const notFound = () => NextResponse.json({ error: "Not found" }, { status: 404 });
type Ctx = { params: { resource: string; id: string } };

export async function PUT(request: Request, { params }: Ctx) {
  const r = getResource(params.resource);
  return r ? update(r, Number(params.id), await request.json().catch(() => null)) : notFound();
}

export async function DELETE(_req: Request, { params }: Ctx) {
  const r = getResource(params.resource);
  return r ? remove(r, Number(params.id)) : notFound();
}
