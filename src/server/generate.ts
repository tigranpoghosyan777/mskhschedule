import { db } from "../prisma/db";
import { generate } from "./generate-rules";

// Builds the missing lessons from the curriculum requirements. With apply=false nothing is saved (preview).
export async function generateSchedule(apply: boolean) {
  const [reqs, lessons, availability, travel, rooms, groups, subjects, teachers] =
    await Promise.all([
      db.orm.public.Requirement.all(),
      db.orm.public.Lesson.all(),
      db.orm.public.TeacherAvailability.all(),
      db.orm.public.BranchTravel.all(),
      db.orm.public.Classroom.all(),
      db.orm.public.StudentGroup.all(),
      db.orm.public.Subject.all(),
      db.orm.public.Teacher.all(),
    ]);

  const groupById = new Map(groups.map((g) => [g.id, g]));
  const subjectById = new Map(subjects.map((s) => [s.id, s]));
  const teacherById = new Map(teachers.map((t) => [t.id, t]));
  const roomById = new Map(rooms.map((r) => [r.id, r]));

  const usedDays = new Map<string, number[]>();
  const existing = new Map<string, number>();
  for (const l of lessons) {
    const k = `${l.groupId}-${l.subjectId}`;
    usedDays.set(k, [...(usedDays.get(k) ?? []), l.weekday]);
    existing.set(k, (existing.get(k) ?? 0) + 1);
  }

  const result = generate({
    requirements: reqs.map((r) => ({
      id: r.id,
      groupId: r.groupId,
      subjectId: r.subjectId,
      teacherId: r.teacherId,
      perWeek: r.perWeek,
      existing: existing.get(`${r.groupId}-${r.subjectId}`) ?? 0,
    })),
    groupSize: new Map(
      reqs.map((r) => [r.groupId, groupById.get(r.groupId)?.studentCount ?? 0]),
    ),
    lessons: lessons.map((l) => ({
      id: l.id,
      teacherId: l.teacherId,
      groupId: l.groupId,
      classroomId: l.classroomId,
      branchId: roomById.get(l.classroomId)?.branchId ?? -1,
      weekday: l.weekday,
      startMin: l.startMin,
      endMin: l.endMin,
    })),
    usedDays,
    availability,
    travel,
    rooms,
  });

  if (apply && result.placed.length > 0) {
    await Promise.all(
      result.placed.map(({ requirementId: _requirementId, ...lesson }) =>
        db.orm.public.Lesson.create(lesson),
      ),
    );
  }

  const byId = new Map(reqs.map((r) => [r.id, r]));
  const roomName = new Map(rooms.map((r) => [r.id, r.name]));
  const names = (id: number) => {
    const r = byId.get(id)!;
    const group = groupById.get(r.groupId);
    const subject = subjectById.get(r.subjectId);
    const teacher = teacherById.get(r.teacherId);
    return {
      groupName: group?.name ?? "",
      subjectName: subject?.name ?? "",
      teacherName: teacher ? `${teacher.lastName} ${teacher.firstName}` : "",
    };
  };

  return {
    applied: apply && result.placed.length > 0,
    placed: result.placed.map((p) => ({
      ...p,
      ...names(p.requirementId),
      classroomName: roomName.get(p.classroomId) ?? "",
    })),
    unplaced: result.unplaced.map((u) => ({ ...u, ...names(u.requirementId) })),
  };
}