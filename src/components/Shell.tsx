"use client";

import "@/lib/i18n";
import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ConfigProvider } from "antd";
import {
  AppstoreOutlined, BellOutlined, BookOutlined, CalendarOutlined, EnvironmentOutlined, HomeOutlined, InfoCircleOutlined,
  ReadOutlined, TeamOutlined, ThunderboltOutlined, UsergroupAddOutlined, WarningOutlined,
} from "@ant-design/icons";
import hyAM from "antd/locale/hy_AM";
import enUS from "antd/locale/en_US";
import ruRU from "antd/locale/ru_RU";
import { useTranslation } from "react-i18next";
import { LANGS, type Lang } from "@/lib/i18n";
import { api } from "@/lib/api";
import GlobalSearch from "./GlobalSearch";
import HelpDrawer from "./HelpDrawer";

type Key = "dashboard" | "schedule" | "teachers" | "groups" | "subjects" | "classrooms" | "branches" | "conflicts" | "auto";

const MAIN: Key[] = ["dashboard", "schedule", "teachers", "groups", "subjects", "classrooms", "branches"];
const TOOLS: Key[] = ["conflicts", "auto"];
const icons: Record<Key, ReactNode> = {
  dashboard: <AppstoreOutlined />, schedule: <CalendarOutlined />, teachers: <TeamOutlined />, groups: <UsergroupAddOutlined />,
  subjects: <BookOutlined />, classrooms: <HomeOutlined />, branches: <EnvironmentOutlined />,
  conflicts: <WarningOutlined />, auto: <ThunderboltOutlined />,
};
const href = (k: Key) => (k === "dashboard" ? "/" : `/${k}`);
const antdLocales = { hy: hyAM, en: enUS, ru: ruRU };
const langLabels: Record<Lang, string> = { hy: "Հայ", en: "EN", ru: "Рус" };

const theme = {
  token: {
    colorPrimary: "#5B4BDB",
    colorText: "#1D1B4B",
    colorTextHeading: "#1D1B4B",
    colorTextSecondary: "#5C5A85",
    colorBorder: "#CFCBEF",
    colorBorderSecondary: "#E2DFF6",
    colorError: "#D6335A",
    borderRadius: 12,
    fontSize: 15,
    fontFamily: "'Inter', 'Noto Sans Armenian', 'Noto Sans', system-ui, sans-serif",
  },
  components: {
    Table: { headerBg: "#ECE9FF", headerColor: "#1D1B4B", rowHoverBg: "#F5F3FF", borderColor: "#E2DFF6" },
    Segmented: { itemSelectedBg: "#5B4BDB", itemSelectedColor: "#FFFFFF", trackBg: "#FFFFFF" },
  },
};

export default function Shell({ children }: { children: ReactNode }) {
  const { t, i18n } = useTranslation();
  const pathname = usePathname();
  const lang = (LANGS.includes(i18n.language as Lang) ? i18n.language : "hy") as Lang;
  const [conflicts, setConflicts] = useState(0);
  const [help, setHelp] = useState(false);

  // apply the saved language after loading and remember every change
  useEffect(() => {
    const saved = localStorage.getItem("lang");
    if (saved && LANGS.includes(saved as Lang) && saved !== i18n.language) i18n.changeLanguage(saved);
    const onChange = (l: string) => { localStorage.setItem("lang", l); document.documentElement.lang = l; };
    i18n.on("languageChanged", onChange);
    return () => { i18n.off("languageChanged", onChange); };
  }, [i18n]);

  // refresh the conflict badge whenever the page changes
  useEffect(() => {
    api<{ conflicts: number }>("/stats").then((s) => setConflicts(s.conflicts)).catch(() => {});
  }, [pathname]);

  const link = (k: Key) => (
    <Link key={k} href={href(k)} className={pathname === href(k) ? "on" : ""} aria-current={pathname === href(k) ? "page" : undefined}>
      {icons[k]}
      <span>{t(`nav.${k}`)}</span>
      {k === "conflicts" && conflicts > 0 && <span className="badge">{conflicts}</span>}
    </Link>
  );

  return (
    <ConfigProvider locale={antdLocales[lang]} theme={theme}>
      <div className="shell">
        <aside className="side">
          <Link className="logo" href="/">
            <img src="/logo.svg" alt="" />
            <div>
              <div className="logo-name">{t("app.title")}</div>
              <div className="logo-tag">{t("app.tagline")}</div>
            </div>
          </Link>
          <nav aria-label="Main">
            {MAIN.map(link)}
            <div className="nav-label">{t("nav.tools")}</div>
            {TOOLS.map(link)}
          </nav>
          <div className="school">
            <ReadOutlined />
            <strong>{t("app.school")}</strong>
            <em>{t("app.schoolTagline")}</em>
          </div>
        </aside>

        <div className="main">
          <header className="topbar">
            <GlobalSearch />
            <div className="grow" />
            <div className="lang" role="group" aria-label="Language">
              {LANGS.map((l) => (
                <button key={l} className={l === lang ? "on" : ""} aria-pressed={l === lang} onClick={() => i18n.changeLanguage(l)}>
                  {langLabels[l]}
                </button>
              ))}
            </div>
            <button type="button" className="bell" onClick={() => setHelp(true)} aria-label={t("help.title")} title={t("help.title")}>
              <InfoCircleOutlined />
            </button>
            <Link className="bell" href="/conflicts" aria-label={t("nav.conflicts")}>
              <BellOutlined />
              {conflicts > 0 && <i />}
            </Link>
          </header>
          <main>{children}</main>
        </div>
      </div>
      <HelpDrawer open={help} onClose={() => setHelp(false)} />
    </ConfigProvider>
  );
}
