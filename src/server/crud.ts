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

export async function list(r: Resource) {
  try {
    const rows = await r.model.all();
    return NextResponse.json(rows);
  } catch (e) {
    throw e;
  }
}

export async function create(r: Resource, body: unknown) {
  const parsed = r.schema.safeParse(body);
  if (!parsed.success) return invalid(parsed.error.flatten());
  try {
    const data = r.map ? r.map(parsed.data, "create") : parsed.data;
    const created = await r.model.create(data);
    return NextResponse.json(created, { status: 201 });
  } catch (e) {
    throw e;
  }
}

export async function update(r: Resource, id: number, body: unknown) {
  const parsed = r.schema.safeParse(body);
  if (!parsed.success) return invalid(parsed.error.flatten());
  try {
    const data = r.map ? r.map(parsed.data, "update") : parsed.data;
    const updated = await r.model.where({ id }).update(data);
    return NextResponse.json(updated);
  } catch (e) {
    throw e;
  }
}

export async function remove(r: Resource, id: number) {
  try {
    await r.model.where({ id }).delete();
    return new NextResponse(null, { status: 204 });
  } catch (e) {
    throw e;
  }
}