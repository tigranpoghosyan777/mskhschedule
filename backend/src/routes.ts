import { Router } from "express";
import { z } from "zod";
import { prisma } from "./db";
import { crudRouter } from "./crud";

const req = z.string().trim().min(1);
const optStr = z.string().trim().nullish().transform((v) => v || null);
const optInt = z.number().int().positive().nullish().transform((v) => v ?? null);
const optEmail = z.string().trim().email().or(z.literal("")).nullish().transform((v) => v || null);
const weekday = z.number().int().min(1).max(7);
const startMin = z.number().int().min(0).max(1439);
const endMin = z.number().int().min(1).max(1440);

const router = Router();

// ----- Teachers (with their subjects) and availability -----
const slotsSchema = z.array(z.object({ weekday, startMin, endMin }).refine((s) => s.startMin < s.endMin));

router.get("/teachers/:id/availability", async (request, res) => {
  res.json(await prisma.teacherAvailability.findMany({
    where: { teacherId: Number(request.params.id) },
    orderBy: [{ weekday: "asc" }, { startMin: "asc" }],
  }));
});

// Replaces the teacher's whole availability list. An empty list means "no restriction".
router.put("/teachers/:id/availability", async (request, res) => {
  const parsed = slotsSchema.safeParse(request.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
  const teacherId = Number(request.params.id);
  await prisma.$transaction([
    prisma.teacherAvailability.deleteMany({ where: { teacherId } }),
    prisma.teacherAvailability.createMany({ data: parsed.data.map((s) => ({ ...s, teacherId })) }),
  ]);
  res.json(await prisma.teacherAvailability.findMany({
    where: { teacherId },
    orderBy: [{ weekday: "asc" }, { startMin: "asc" }],
  }));
});

router.use("/teachers", crudRouter(
  prisma.teacher,
  z.object({
    firstName: req, lastName: req, email: optEmail, phone: optStr,
    subjectIds: z.array(z.number().int()).default([]),
  }),
  {
    orderBy: [{ lastName: "asc" }, { firstName: "asc" }],
    include: { subjects: true },
    map: ({ subjectIds, ...rest }, mode) => {
      const ids = subjectIds.map((id: number) => ({ id }));
      return { ...rest, subjects: mode === "create" ? { connect: ids } : { set: ids } };
    },
  }
));

// ----- Reference data -----
router.use("/subjects", crudRouter(prisma.subject, z.object({ name: req }), { orderBy: { name: "asc" } }));

router.use("/branches", crudRouter(
  prisma.branch, z.object({ name: req, address: optStr }), { orderBy: { name: "asc" } }
));

router.use("/classrooms", crudRouter(
  prisma.classroom,
  z.object({ name: req, branchId: z.number().int(), capacity: optInt }),
  { orderBy: { name: "asc" }, include: { branch: true } }
));

router.use("/groups", crudRouter(
  prisma.studentGroup,
  z.object({ name: req, grade: z.number().int().min(1).max(12), studentCount: optInt }),
  { orderBy: [{ grade: "asc" }, { name: "asc" }] }
));

// ----- Weekly schedule (lessons) -----
router.use("/lessons", crudRouter(
  prisma.lesson,
  z.object({
    groupId: z.number().int(), subjectId: z.number().int(),
    teacherId: z.number().int(), classroomId: z.number().int(),
    weekday, startMin, endMin,
  }).refine((l) => l.startMin < l.endMin),
  {
    orderBy: [{ weekday: "asc" }, { startMin: "asc" }],
    include: { group: true, subject: true, teacher: true, classroom: { include: { branch: true } } },
  }
));

export default router;
