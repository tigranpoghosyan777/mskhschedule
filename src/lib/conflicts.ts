import type { TFunction } from "i18next";
import { fmt } from "./time";

export type ConflictType = "teacher" | "group" | "classroom" | "availability" | "travelTeacher" | "travelGroup";
export type Conflict = { type: ConflictType; lessonIds: number[]; minutes?: number; gap?: number };
export type LessonLite = {
  id: number; weekday: number; startMin: number; endMin: number;
  subject: { name: string }; group: { name: string };
  teacher: { firstName: string; lastName: string }; classroom: { name: string };
};

export const lessonText = (l: LessonLite, t: TFunction) =>
  `${t(`weekdays.${l.weekday}`)} ${fmt(l.startMin)}–${fmt(l.endMin)}, ${l.subject.name}, ${l.group.name}, ${l.teacher.lastName}, ${l.classroom.name}`;

// Lines describing the lessons involved (id -1 is the lesson being edited, so it is skipped).
export function detailLines(c: Conflict, byId: Map<number, LessonLite>, t: TFunction): string[] {
  const lines = c.lessonIds.filter((id) => id !== -1 && byId.has(id)).map((id) => lessonText(byId.get(id)!, t));
  if (c.minutes !== undefined) lines.push(t("conflicts.travelNote", { need: c.minutes, gap: c.gap }));
  return lines;
}

export type LessonFull = LessonLite & { groupId: number; subjectId: number; teacherId: number; classroomId: number };
