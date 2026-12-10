import { prisma } from "./db";
import { suggest, type Suggestion } from "./suggest-rules";

export type SuggestRequest = {
  groupId: number; teacherId: number; classroomId?: number | null;
  duration: number; excludeLessonId?: number | null; limit: number;
};

export async function loadAndSuggest(req: SuggestRequest): Promise<Suggestion[]> {
  const [lessons, availability, travel, rooms, group] = await Promise.all([
    prisma.lesson.findMany({ include: { classroom: true } }),
    prisma.teacherAvailability.findMany(),
    prisma.branchTravel.findMany(),
    prisma.classroom.findMany(),
    prisma.studentGroup.findUnique({ where: { id: req.groupId } }),
  ]);
  if (!group) return [];
  const slots = lessons
    .filter((l) => l.id !== req.excludeLessonId)
    .map((l) => ({
      id: l.id, teacherId: l.teacherId, groupId: l.groupId, classroomId: l.classroomId,
      branchId: l.classroom.branchId, weekday: l.weekday, startMin: l.startMin, endMin: l.endMin,
    }));
  return suggest({
    lessons: slots, availability, travel,
    group: { id: group.id, studentCount: group.studentCount },
    teacherId: req.teacherId,
    rooms: req.classroomId ? rooms.filter((r) => r.id === req.classroomId) : rooms,
    checkCapacity: req.classroomId == null, // a classroom chosen by the person is always allowed
    duration: req.duration,
    limit: req.limit,
  });
}
