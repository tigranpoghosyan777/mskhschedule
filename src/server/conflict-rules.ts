export type ConflictType = "teacher" | "group" | "classroom" | "availability" | "travelTeacher" | "travelGroup";
export type Conflict = { type: ConflictType; lessonIds: number[]; minutes?: number; gap?: number };
export type Slot = {
  id: number; teacherId: number; groupId: number; classroomId: number; branchId: number;
  weekday: number; startMin: number; endMin: number;
};
export type Availability = { teacherId: number; weekday: number; startMin: number; endMin: number };
export type Travel = { fromId: number; toId: number; minutes: number };
export type Ctx = { travel: Map<string, number>; avail: Map<number, Availability[]> };

const pairKey = (a: number, b: number) => `${Math.min(a, b)}-${Math.max(a, b)}`;

export function buildCtx(availability: Availability[], travel: Travel[]): Ctx {
  const t = new Map<string, number>();
  for (const x of travel) t.set(pairKey(x.fromId, x.toId), Math.max(t.get(pairKey(x.fromId, x.toId)) ?? 0, x.minutes));
  const avail = new Map<number, Availability[]>();
  for (const a of availability) avail.set(a.teacherId, [...(avail.get(a.teacherId) ?? []), a]);
  return { travel: t, avail };
}

// A teacher with NO availability entries is available at any time.
function availabilityConflict(l: Slot, ctx: Ctx): Conflict | null {
  const slots = ctx.avail.get(l.teacherId);
  if (slots && !slots.some((s) => s.weekday === l.weekday && s.startMin <= l.startMin && s.endMin >= l.endMin)) {
    return { type: "availability", lessonIds: [l.id] };
  }
  return null;
}

function pairConflicts(a: Slot, b: Slot, ctx: Ctx): Conflict[] {
  if (a.weekday !== b.weekday) return [];
  const out: Conflict[] = [];
  if (a.startMin < b.endMin && b.startMin < a.endMin) {
    const ids = [a.id, b.id];
    if (a.teacherId === b.teacherId) out.push({ type: "teacher", lessonIds: ids });
    if (a.groupId === b.groupId) out.push({ type: "group", lessonIds: ids });
    if (a.classroomId === b.classroomId) out.push({ type: "classroom", lessonIds: ids });
  } else if (a.branchId !== b.branchId) {
    const need = ctx.travel.get(pairKey(a.branchId, b.branchId));
    if (need !== undefined) {
      const [first, second] = a.startMin < b.startMin ? [a, b] : [b, a];
      const gap = second.startMin - first.endMin;
      if (gap < need) {
        const base = { lessonIds: [first.id, second.id], minutes: need, gap };
        if (a.teacherId === b.teacherId) out.push({ type: "travelTeacher", ...base });
        if (a.groupId === b.groupId) out.push({ type: "travelGroup", ...base });
      }
    }
  }
  return out;
}

// All conflicts inside a schedule.
export function findConflicts(lessons: Slot[], availability: Availability[], travel: Travel[]): Conflict[] {
  const ctx = buildCtx(availability, travel);
  const out: Conflict[] = [];
  for (const l of lessons) {
    const c = availabilityConflict(l, ctx);
    if (c) out.push(c);
  }
  for (let i = 0; i < lessons.length; i++) {
    for (let j = i + 1; j < lessons.length; j++) out.push(...pairConflicts(lessons[i], lessons[j], ctx));
  }
  return out;
}

// Conflicts a single new/moved lesson would cause (fast: one pass over the existing lessons).
export function conflictsForDraft(draft: Slot, lessons: Slot[], ctx: Ctx): Conflict[] {
  const out: Conflict[] = [];
  const c = availabilityConflict(draft, ctx);
  if (c) out.push(c);
  for (const l of lessons) out.push(...pairConflicts(draft, l, ctx));
  return out;
}
