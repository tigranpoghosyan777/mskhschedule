import dayjs, { type Dayjs } from "dayjs";

export const WEEKDAYS = [1, 2, 3, 4, 5]; // Monday..Friday
export const toMin = (d: Dayjs) => d.hour() * 60 + d.minute();
export const fromMin = (m: number) => dayjs().startOf("day").add(m, "minute");
export const fmt = (m: number) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
