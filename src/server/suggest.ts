import { db } from "../prisma/db";
import { suggest, type Suggestion } from "./suggest-rules";

export type SuggestRequest = {
  groupId: number;
  teacherId: number;
  classroomId?: number | null;
  duration: number;
  excludeLessonId?: number | null;
  limit: number;
};

export async function loadAndSuggest(req: SuggestRequest): Promise<Suggestion[]> {
  const [lessons, availability, travel, rooms, groups] = await Promise.all([
    db.orm.public.Lesson.all(),
    db.orm.public.TeacherAvailability.all(),
    db.orm.public.BranchTravel.all(),
    db.orm.public.Classroom.all(),
    db.orm.public.StudentGroup.all(),
  ]);

  const group = groups.find((g) => g.id === req.groupId);
  if (!group) return [];

  const roomBranchById = new Map<number, number>(
    rooms.map((r) => [r.id, r.branchId]),
  );

  const slots = lessons
    .filter((l) => l.id !== req.excludeLessonId)
    .map((l) => ({
      id: l.id,
      teacherId: l.teacherId,
      groupId: l.groupId,
      classroomId: l.classroomId,
      branchId: roomBranchById.get(l.classroomId) ?? -1,
      weekday: l.weekday,
      startMin: l.startMin,
      endMin: l.endMin,
    }));

  return suggest({
    lessons: slots,
    availability,
    travel,
    group: { id: group.id, studentCount: group.studentCount },
    teacherId: req.teacherId,
    rooms: req.classroomId ? rooms.filter((r) => r.id === req.classroomId) : rooms,
    checkCapacity: req.classroomId == null, // a classroom chosen by the person is always allowed
    duration: req.duration,
    limit: req.limit,
  });
}