import { prisma } from "./db";
import { buildCtx, conflictsForDraft, findConflicts, type Conflict, type Slot } from "./conflict-rules";

type Draft = Omit<Slot, "id" | "branchId"> & { id?: number };

// Without a draft: all conflicts in the saved schedule.
// With a draft (a lesson about to be saved): only the conflicts that lesson would cause. The draft has id -1.
export async function checkConflicts(draft?: Draft): Promise<Conflict[]> {
  const [lessons, availability, travel] = await Promise.all([
    prisma.lesson.findMany({ include: { classroom: true } }),
    prisma.teacherAvailability.findMany(),
    prisma.branchTravel.findMany(),
  ]);
  const slots: Slot[] = lessons
    .filter((l) => l.id !== draft?.id)
    .map((l) => ({
      id: l.id, teacherId: l.teacherId, groupId: l.groupId, classroomId: l.classroomId,
      branchId: l.classroom.branchId, weekday: l.weekday, startMin: l.startMin, endMin: l.endMin,
    }));
  if (!draft) return findConflicts(slots, availability, travel);
  const room = await prisma.classroom.findUnique({ where: { id: draft.classroomId } });
  return conflictsForDraft({ ...draft, id: -1, branchId: room?.branchId ?? -1 }, slots, buildCtx(availability, travel));
}
