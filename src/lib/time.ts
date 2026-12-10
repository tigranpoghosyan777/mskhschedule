import dayjs, { type Dayjs } from "dayjs";

export const WEEKDAYS = [1, 2, 3, 4, 5]; // Monday..Friday
// Bell schedule shown as rows of the timetable (same list as PERIODS in backend/src/generate-rules.ts)
export const PERIODS: [number, number][] = [[510, 555], [565, 610], [630, 675], [685, 730], [740, 785], [795, 840], [850, 895]];
export const toMin = (d: Dayjs) => d.hour() * 60 + d.minute();
export const fromMin = (m: number) => dayjs().startOf("day").add(m, "minute");
export const fmt = (m: number) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
