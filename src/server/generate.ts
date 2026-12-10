import { prisma } from "./db";
import { generate } from "./generate-rules";

// Builds the missing lessons from the curriculum requirements. With apply=false nothing is saved (preview).
export async function generateSchedule(apply: boolean) {
  const [reqs, lessons, availability, travel, rooms] = await Promise.all([
    prisma.requirement.findMany({ include: { group: true, subject: true, teacher: true } }),
    prisma.lesson.findMany({ include: { classroom: true } }),
    prisma.teacherAvailability.findMany(),
    prisma.branchTravel.findMany(),
    prisma.classroom.findMany(),
  ]);
  const usedDays = new Map<string, number[]>();
  const existing = new Map<string, number>();
  for (const l of lessons) {
    const k = `${l.groupId}-${l.subjectId}`;
    usedDays.set(k, [...(usedDays.get(k) ?? []), l.weekday]);
    existing.set(k, (existing.get(k) ?? 0) + 1);
  }
  const result = generate({
    requirements: reqs.map((r) => ({
      id: r.id, groupId: r.groupId, subjectId: r.subjectId, teacherId: r.teacherId,
      perWeek: r.perWeek, existing: existing.get(`${r.groupId}-${r.subjectId}`) ?? 0,
    })),
    groupSize: new Map(reqs.map((r) => [r.groupId, r.group.studentCount])),
    lessons: lessons.map((l) => ({
      id: l.id, teacherId: l.teacherId, groupId: l.groupId, classroomId: l.classroomId,
      branchId: l.classroom.branchId, weekday: l.weekday, startMin: l.startMin, endMin: l.endMin,
    })),
    usedDays, availability, travel, rooms,
  });

  if (apply && result.placed.length > 0) {
    await prisma.lesson.createMany({ data: result.placed.map(({ requirementId, ...lesson }) => lesson) });
  }

  const byId = new Map(reqs.map((r) => [r.id, r]));
  const roomName = new Map(rooms.map((r) => [r.id, r.name]));
  const names = (id: number) => {
    const r = byId.get(id)!;
    return { groupName: r.group.name, subjectName: r.subject.name, teacherName: `${r.teacher.lastName} ${r.teacher.firstName}` };
  };
  return {
    applied: apply && result.placed.length > 0,
    placed: result.placed.map((p) => ({ ...p, ...names(p.requirementId), classroomName: roomName.get(p.classroomId) ?? "" })),
    unplaced: result.unplaced.map((u) => ({ ...u, ...names(u.requirementId) })),
  };
}
