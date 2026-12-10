"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { BookOutlined, CalendarOutlined, CheckCircleFilled, DatabaseOutlined, PlusCircleOutlined, RightOutlined, TeamOutlined, ThunderboltOutlined, UserOutlined, WarningFilled, WarningOutlined } from "@ant-design/icons";
import { useTranslation } from "react-i18next";
import { api } from "@/lib/api";
import { fmt } from "@/lib/time";
import Timetable from "./Timetable";

export type Stats = { students: number; teachers: number; subjects: number; lessons: number; conflicts: number };
type L = { id: number; weekday: number; startMin: number; endMin: number; subjectId: number; subject: { name: string }; classroom: { name: string } };
const DOTS = ["#3B82F6", "#7C5CFF", "#22A06B", "#F28C28", "#E5538B", "#7D8AA5"];

export default function Dashboard() {
  const { t } = useTranslation();
  const [lessons, setLessons] = useState<L[]>([]);
  const [stats, setStats] = useState<Stats | null>(null);
  useEffect(() => {
    api<L[]>("/lessons").then(setLessons).catch(() => {});
    api<Stats>("/stats").then(setStats).catch(() => {});
  }, []);

  // the next three lessons counted from now (the weekly timetable repeats)
  const upcoming = useMemo(() => {
    const now = new Date();
    const dow = ((now.getDay() + 6) % 7) + 1;
    const nowMin = now.getHours() * 60 + now.getMinutes();
    const key = (l: L) => { const k = ((l.weekday - dow + 7) % 7) * 1440 + l.startMin - nowMin; return k < 0 ? k + 7 * 1440 : k; };
    return [...lessons].sort((a, b) => key(a) - key(b)).slice(0, 3);
  }, [lessons]);

  const v = (n?: number) => (n === undefined ? "–" : n);
  const count = stats?.conflicts ?? 0;
  const cards = [
    { icon: <TeamOutlined />, value: v(stats?.students), label: t("dash.students") },
    { icon: <UserOutlined />, value: v(stats?.teachers), label: t("dash.teachers") },
    { icon: <BookOutlined />, value: v(stats?.subjects), label: t("dash.subjects") },
    { icon: <CalendarOutlined />, value: v(stats?.lessons), label: t("dash.lessons") },
  ];

  return (
    <>
      <section className="hero">
        <div className="hero-body">
          <span className="pill">{t("dash.welcome")} 👋</span>
          <h1>MSKH<em>Schedule</em></h1>
          <p>{t("dash.heroSub")}</p>
        </div>
      </section>

      <section className="stats">
        {cards.map((c) => (
          <div key={c.label} className="stat">
            <span className="stat-icon" aria-hidden="true">{c.icon}</span>
            <div><b>{c.value}</b><span className="l">{c.label}</span></div>
          </div>
        ))}
        <Link href="/conflicts" className="stat bad">
          <span className="stat-icon" aria-hidden="true"><WarningOutlined /></span>
          <div><b>{v(stats?.conflicts)}</b><span className="l">{t("dash.conflicts")}</span></div>
          <RightOutlined className="go" />
        </Link>
      </section>

      <div className="dgrid">
        <Timetable />
        <aside className="dside">
          <div className="alert">
            <div className="alert-head">
              <WarningFilled /> <span>{t("dash.alertTitle")}</span>
              <Link href="/conflicts">{t("schedule.viewAll")} →</Link>
            </div>
            {count > 0 ? (
              <>
                <div className="alert-count">{t("dash.alertCount", { count })}</div>
                <p>{t("dash.alertText")}</p>
                <Link className="btn-violet" href="/conflicts">{t("dash.review")} →</Link>
              </>
            ) : (
              <div className="alert-count ok"><CheckCircleFilled /> {t("dash.alertOk")}</div>
            )}
          </div>

          <div className="card">
            <div className="card-head">
              <h2 className="card-title" style={{ fontSize: 17 }}><CalendarOutlined /> {t("dash.upcoming")}</h2>
              <Link href="/schedule" style={{ color: "#5B4BDB", fontSize: 13 }}>{t("schedule.viewAll")} →</Link>
            </div>
            {upcoming.length === 0 && <span className="muted">{t("dash.upcomingNone")}</span>}
            {upcoming.map((l) => (
              <div key={l.id} className="up">
                <i style={{ background: DOTS[l.subjectId % DOTS.length] }} />
                <div>
                  <b>{l.subject.name}</b>
                  <span>{t(`weekdaysShort.${l.weekday}`)} {fmt(l.startMin)} – {fmt(l.endMin)}, {l.classroom.name}</span>
                </div>
              </div>
            ))}
          </div>

          <div className="card">
            <h2 className="card-title" style={{ fontSize: 17, marginBottom: 12 }}><ThunderboltOutlined /> {t("dash.quick")}</h2>
            <div className="quick">
              <Link href="/schedule"><PlusCircleOutlined />{t("dash.qAdd")}</Link>
              <Link href="/auto"><ThunderboltOutlined />{t("dash.qAuto")}</Link>
              <Link href="/teachers"><DatabaseOutlined />{t("dash.qData")}</Link>
            </div>
          </div>
        </aside>
      </div>
    </>
  );
}
