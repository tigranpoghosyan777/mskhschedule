import { buildCtx, conflictsForDraft, type Availability, type Slot, type Travel } from "./conflict-rules";

export type Suggestion = { weekday: number; startMin: number; endMin: number; classroomId: number; score: number };
export type Room = { id: number; branchId: number; capacity: number | null };
export type SuggestInput = {
  lessons: Slot[]; availability: Availability[]; travel: Travel[];
  group: { id: number; studentCount: number | null };
  teacherId: number; rooms: Room[]; duration: number;
  checkCapacity?: boolean; limit?: number;
  slots?: { start: number; end: number }[]; // if given, only these (start, end) positions are tried
  dayStart?: number; dayEnd?: number; step?: number; weekdays?: number[];
};

// Back-to-back with a neighbouring lesson is rewarded, a gap ("window") is penalised.
function neighbours(list: Slot[], start: number, end: number, bonus: number, div: number) {
  let prev = -Infinity, next = Infinity;
  for (const l of list) {
    if (l.endMin <= start && l.endMin > prev) prev = l.endMin;
    if (l.startMin >= end && l.startMin < next) next = l.startMin;
  }
  let s = 0;
  for (const gap of [start - prev, next - end]) {
    if (Number.isFinite(gap)) s += gap === 0 ? bonus : -Math.min(gap, 120) / div;
  }
  return s;
}

// Every free position (no conflict of any kind) with its best classroom and a quality score.
export function candidates(inp: SuggestInput): Suggestion[] {
  const { lessons, group, teacherId, rooms, duration } = inp;
  const dayStart = inp.dayStart ?? 480, dayEnd = inp.dayEnd ?? 1020, step = inp.step ?? 5;
  const ctx = buildCtx(inp.availability, inp.travel);
  const out: Suggestion[] = [];
  const positions: { start: number; end: number }[] = inp.slots ?? [];
  if (!inp.slots) for (let s = dayStart; s + duration <= dayEnd; s += step) positions.push({ start: s, end: s + duration });
  for (const day of inp.weekdays ?? [1, 2, 3, 4, 5]) {
    const today = lessons.filter((l) => l.weekday === day);
    const gl = today.filter((l) => l.groupId === group.id);
    const tl = today.filter((l) => l.teacherId === teacherId);
    for (const { start, end } of positions) {
      let best: Suggestion | null = null;
      for (const room of rooms) {
        const needed = group.studentCount;
        if (inp.checkCapacity && room.capacity != null && needed != null && room.capacity < needed) continue;
        const draft: Slot = { id: -1, teacherId, groupId: group.id, classroomId: room.id, branchId: room.branchId, weekday: day, startMin: start, endMin: end };
        if (conflictsForDraft(draft, today, ctx).length > 0) continue;
        let score = 100 + neighbours(gl, start, end, 10, 4) + neighbours(tl, start, end, 5, 8)
          - 3 * gl.length - (start - dayStart) / 60;
        score += start % 30 === 0 ? 4 : start % 15 === 0 ? 2 : 0;
        if (room.capacity != null && needed != null) score -= Math.min(5, (room.capacity - needed) / 10);
        if (gl.some((l) => l.branchId === room.branchId)) score += 3;
        if (!best || score > best.score) best = { weekday: day, startMin: start, endMin: end, classroomId: room.id, score: Math.round(score * 100) / 100 };
      }
      if (best) out.push(best);
    }
  }
  return out;
}

// Best options first; at most 2 per weekday and no two options that overlap on the same day.
export function suggest(inp: SuggestInput): Suggestion[] {
  const limit = inp.limit ?? 6;
  const sorted = candidates(inp).sort((a, b) => b.score - a.score || a.weekday - b.weekday || a.startMin - b.startMin);
  const chosen: Suggestion[] = [];
  for (const c of sorted) {
    const sameDay = chosen.filter((x) => x.weekday === c.weekday);
    if (sameDay.length >= 2) continue;
    if (sameDay.some((x) => Math.abs(x.startMin - c.startMin) < inp.duration)) continue;
    chosen.push(c);
    if (chosen.length >= limit) break;
  }
  return chosen;
}
