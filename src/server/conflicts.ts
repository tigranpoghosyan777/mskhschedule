import { db } from "../prisma/db";
import {
  buildCtx,
  conflictsForDraft,
  findConflicts,
  type Conflict,
  type Slot,
} from "./conflict-rules";

type Draft = Omit<Slot, "id" | "branchId"> & { id?: number };

// Without a draft: all conflicts in the saved schedule.
// With a draft (a lesson about to be saved): only the conflicts that lesson would cause. The draft has id -1.
export async function checkConflicts(draft?: Draft): Promise<Conflict[]> {
  const [lessons, classrooms, availability, travel] = await Promise.all([
    db.orm.public.Lesson.all(),
    db.orm.public.Classroom.all(),
    db.orm.public.TeacherAvailability.all(),
    db.orm.public.BranchTravel.all(),
  ]);

  const roomBranchById = new Map<number, number>(
    classrooms.map((c) => [c.id, c.branchId]),
  );

  const slots: Slot[] = lessons
    .filter((l) => l.id !== draft?.id)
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

  if (!draft) {
    return findConflicts(slots, availability, travel);
  }

  const branchId = roomBranchById.get(draft.classroomId) ?? -1;
  return conflictsForDraft(
    { ...draft, id: -1, branchId },
    slots,
    buildCtx(availability, travel),
  );
}