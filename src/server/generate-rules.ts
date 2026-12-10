import { suggest, type Room } from "./suggest-rules";
import type { Availability, Slot, Travel } from "./conflict-rules";

// Bell schedule: the 45-minute periods lessons are placed into. Change here (the timetable page uses the same list in frontend/src/time.ts).
export const PERIODS = [
  { start: 510, end: 555 }, { start: 565, end: 610 }, { start: 630, end: 675 }, { start: 685, end: 730 },
  { start: 740, end: 785 }, { start: 795, end: 840 }, { start: 850, end: 895 },
];

export type Requirement = { id: number; groupId: number; subjectId: number; teacherId: number; perWeek: number; existing: number };
export type Placement = {
  requirementId: number; groupId: number; subjectId: number; teacherId: number; classroomId: number;
  weekday: number; startMin: number; endMin: number;
};
export type GenerateInput = {
  requirements: Requirement[];
  groupSize: Map<number, number | null>;
  lessons: Slot[];                      // lessons that already exist
  usedDays: Map<string, number[]>;      // "groupId-subjectId" -> weekdays that already have that subject
  availability: Availability[]; travel: Travel[]; rooms: Room[];
  periods?: { start: number; end: number }[];
};

const cmp = (a: number, b: number) => (a === b ? 0 : a < b ? -1 : 1);

// Greedy: teachers with the least availability first, then the biggest demand. One lesson per requirement per round,
// so no group or subject takes all the best places. Each lesson goes to the best conflict-free (day, period, room).
export function generate(inp: GenerateInput) {
  const periods = inp.periods ?? PERIODS;
  const lessons = [...inp.lessons];
  const used = new Map(inp.usedDays);
  const branchOf = new Map(inp.rooms.map((r) => [r.id, r.branchId]));
  const scarcity = (teacherId: number) =>
    inp.availability.filter((a) => a.teacherId === teacherId).reduce((s, a) => s + a.endMin - a.startMin, 0) || Infinity;

  const reqs = inp.requirements
    .filter((r) => r.perWeek > r.existing)
    .sort((a, b) => cmp(scarcity(a.teacherId), scarcity(b.teacherId)) || cmp(b.perWeek - b.existing, a.perWeek - a.existing) || cmp(a.id, b.id));
  const left = new Map(reqs.map((r) => [r.id, r.perWeek - r.existing]));
  const active = new Set(reqs.map((r) => r.id));
  const placed: Placement[] = [];
  let nextId = -2; // -1 is reserved for the draft inside the conflict checker

  const pick = (r: Requirement, weekdays: number[]) =>
    suggest({
      lessons, availability: inp.availability, travel: inp.travel,
      group: { id: r.groupId, studentCount: inp.groupSize.get(r.groupId) ?? null },
      teacherId: r.teacherId, rooms: inp.rooms, duration: 45, checkCapacity: true, limit: 1, weekdays, slots: periods,
    })[0];

  while (active.size > 0) {
    for (const r of reqs) {
      if (!active.has(r.id)) continue;
      const key = `${r.groupId}-${r.subjectId}`;
      const days = used.get(key) ?? [];
      // prefer a day without this subject; if impossible, allow a second lesson on the same day
      const best = pick(r, [1, 2, 3, 4, 5].filter((d) => !days.includes(d))) ?? pick(r, [1, 2, 3, 4, 5]);
      if (!best) { active.delete(r.id); continue; }
      placed.push({ requirementId: r.id, groupId: r.groupId, subjectId: r.subjectId, teacherId: r.teacherId, classroomId: best.classroomId, weekday: best.weekday, startMin: best.startMin, endMin: best.endMin });
      lessons.push({ id: nextId--, teacherId: r.teacherId, groupId: r.groupId, classroomId: best.classroomId, branchId: branchOf.get(best.classroomId) ?? -1, weekday: best.weekday, startMin: best.startMin, endMin: best.endMin });
      used.set(key, [...days, best.weekday]);
      left.set(r.id, left.get(r.id)! - 1);
      if (left.get(r.id)! <= 0) active.delete(r.id);
    }
  }
  const unplaced = reqs.filter((r) => (left.get(r.id) ?? 0) > 0).map((r) => ({ requirementId: r.id, missing: left.get(r.id)! }));
  return { placed, unplaced };
}
