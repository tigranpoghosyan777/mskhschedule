import { NextResponse } from "next/server";
import type { ZodTypeAny } from "zod";

export type Resource = {
  model: any;
  schema: ZodTypeAny;
  orderBy?: unknown;
  include?: unknown;
  map?: (data: any, mode: "create" | "update") => any;
};

const invalid = (error: unknown) => NextResponse.json({ error }, { status: 400 });

// 409 = duplicate value or record still in use; 404 = not found; anything else becomes a 500
function fail(e: any) {
  if (e?.code === "P2002" || e?.code === "P2003") return NextResponse.json({ error: e.code }, { status: 409 });
  if (e?.code === "P2025") return NextResponse.json({ error: "Not found" }, { status: 404 });
  throw e;
}

export async function list(r: Resource) {
  return NextResponse.json(await r.model.findMany({ orderBy: r.orderBy, include: r.include }));
}

export async function create(r: Resource, body: unknown) {
  const parsed = r.schema.safeParse(body);
  if (!parsed.success) return invalid(parsed.error.flatten());
  try {
    const data = r.map ? r.map(parsed.data, "create") : parsed.data;
    return NextResponse.json(await r.model.create({ data, include: r.include }), { status: 201 });
  } catch (e) {
    return fail(e);
  }
}

export async function update(r: Resource, id: number, body: unknown) {
  const parsed = r.schema.safeParse(body);
  if (!parsed.success) return invalid(parsed.error.flatten());
  try {
    const data = r.map ? r.map(parsed.data, "update") : parsed.data;
    return NextResponse.json(await r.model.update({ where: { id }, data, include: r.include }));
  } catch (e) {
    return fail(e);
  }
}

export async function remove(r: Resource, id: number) {
  try {
    await r.model.delete({ where: { id } });
    return new NextResponse(null, { status: 204 });
  } catch (e) {
    return fail(e);
  }
}
