import { z } from "zod";
import { db } from "../prisma/db";
import type { Resource } from "./crud";

const req = z.string().trim().min(1);
const optStr = z.string().trim().nullish().transform((v) => v || null);
const optInt = z.number().int().positive().nullish().transform((v) => v ?? null);
const optEmail = z.string().trim().email().or(z.literal("")).nullish().transform((v) => v || null);
export const weekday = z.number().int().min(1).max(7);
export const startMin = z.number().int().min(0).max(1439);
export const endMin = z.number().int().min(1).max(1440);

export const lessonBase = z.object({
  groupId: z.number().int(),
  subjectId: z.number().int(),
  teacherId: z.number().int(),
  classroomId: z.number().int(),
  weekday,
  startMin,
  endMin,
});
const lessonSchema = lessonBase.refine((l) => l.startMin < l.endMin);

// Everything the generic /api/<name> endpoints can list, create, edit and delete.
export const resources: Record<string, Resource> = {
  teachers: {
    model: db.orm.public.Teacher,
    schema: z.object({
      firstName: req,
      lastName: req,
      email: optEmail,
      phone: optStr,
      subjectIds: z.array(z.number().int()).default([]),
    }),
    orderBy: [{ lastName: "asc" }, { firstName: "asc" }],
    include: { subjects: true },
    map: ({ subjectIds: _subjectIds, ...rest }) => rest,
  },
  subjects: {
    model: db.orm.public.Subject,
    schema: z.object({ name: req }),
    orderBy: { name: "asc" },
  },
  branches: {
    model: db.orm.public.Branch,
    schema: z.object({ name: req, address: optStr }),
    orderBy: { name: "asc" },
  },
  classrooms: {
    model: db.orm.public.Classroom,
    schema: z.object({ name: req, branchId: z.number().int(), capacity: optInt }),
    orderBy: { name: "asc" },
    include: { branch: true },
  },
  groups: {
    model: db.orm.public.StudentGroup,
    schema: z.object({
      name: req,
      grade: z.number().int().min(1).max(12),
      studentCount: optInt,
    }),
    orderBy: [{ grade: "asc" }, { name: "asc" }],
  },
  lessons: {
    model: db.orm.public.Lesson,
    schema: lessonSchema,
    orderBy: [{ weekday: "asc" }, { startMin: "asc" }],
    include: { group: true, subject: true, teacher: true, classroom: { include: { branch: true } } },
  },
  requirements: {
    model: db.orm.public.Requirement,
    schema: z.object({
      groupId: z.number().int(),
      subjectId: z.number().int(),
      teacherId: z.number().int(),
      perWeek: z.number().int().min(1).max(10),
    }),
    orderBy: [{ groupId: "asc" }, { subjectId: "asc" }],
    include: { group: true, subject: true, teacher: true },
  },
};

export const getResource = (name: string): Resource | undefined =>
  Object.prototype.hasOwnProperty.call(resources, name) ? resources[name] : undefined;