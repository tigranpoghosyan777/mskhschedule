import { Router, type Response } from "express";
import type { ZodTypeAny } from "zod";

type Opts = { orderBy?: unknown; include?: unknown; map?: (data: any, mode: "create" | "update") => any };

// 409 = duplicate value or record still in use; 404 = not found; anything else goes to the error handler
function handle(e: any, res: Response) {
  if (e?.code === "P2002" || e?.code === "P2003") return res.status(409).json({ error: e.code });
  if (e?.code === "P2025") return res.status(404).json({ error: "Not found" });
  throw e;
}

export function crudRouter(model: any, schema: ZodTypeAny, opts: Opts = {}) {
  const r = Router();

  r.get("/", async (_req, res) => {
    res.json(await model.findMany({ orderBy: opts.orderBy, include: opts.include }));
  });

  r.post("/", async (req, res) => {
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
    try {
      res.status(201).json(await model.create({ data: opts.map ? opts.map(parsed.data, "create") : parsed.data, include: opts.include }));
    } catch (e) {
      handle(e, res);
    }
  });

  r.put("/:id", async (req, res) => {
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
    try {
      res.json(await model.update({ where: { id: Number(req.params.id) }, data: opts.map ? opts.map(parsed.data, "update") : parsed.data, include: opts.include }));
    } catch (e) {
      handle(e, res);
    }
  });

  r.delete("/:id", async (req, res) => {
    try {
      await model.delete({ where: { id: Number(req.params.id) } });
      res.status(204).end();
    } catch (e) {
      handle(e, res);
    }
  });

  return r;
}
