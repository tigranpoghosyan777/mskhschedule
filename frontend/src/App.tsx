import { useEffect, useState, type ReactNode } from "react";
import { ConfigProvider, Layout, Menu, Segmented, Typography } from "antd";
import { BankOutlined, BookOutlined, CalendarOutlined, HomeOutlined, TeamOutlined, UsergroupAddOutlined } from "@ant-design/icons";
import hyAM from "antd/locale/hy_AM";
import enUS from "antd/locale/en_US";
import ruRU from "antd/locale/ru_RU";
import { useTranslation } from "react-i18next";
import { LANGS, type Lang } from "./i18n";
import { sections, type SectionKey } from "./sections";
import CrudPage from "./pages/CrudPage";
import SchedulePage from "./pages/SchedulePage";

type PageKey = "schedule" | SectionKey;

const antdLocales = { hy: hyAM, en: enUS, ru: ruRU };
const langLabels: Record<Lang, string> = { hy: "Հայ", en: "EN", ru: "Рус" };
const icons: Record<PageKey, ReactNode> = {
  schedule: <CalendarOutlined />,
  teachers: <TeamOutlined />,
  subjects: <BookOutlined />,
  branches: <BankOutlined />,
  classrooms: <HomeOutlined />,
  groups: <UsergroupAddOutlined />,
};
const keys: PageKey[] = ["schedule", ...(Object.keys(sections) as SectionKey[])];
const pageFromHash = (): PageKey => {
  const h = window.location.hash.slice(1) as PageKey;
  return keys.includes(h) ? h : "schedule";
};

export default function App() {
  const { t, i18n } = useTranslation();
  const lang = (LANGS.includes(i18n.language as Lang) ? i18n.language : "hy") as Lang;
  const [page, setPage] = useState<PageKey>(pageFromHash);

  useEffect(() => {
    const onHash = () => setPage(pageFromHash());
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  return (
    <ConfigProvider
      locale={antdLocales[lang]}
      theme={{
        token: {
          colorPrimary: "#1D3F72",
          borderRadius: 6,
          fontFamily: "'Noto Sans Armenian', 'Noto Sans', system-ui, sans-serif",
        },
      }}
    >
      <Layout style={{ minHeight: "100vh" }}>
        <Layout.Header
          style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 16, background: "#1D3F72" }}
        >
          <div style={{ display: "flex", alignItems: "baseline", gap: 12, minWidth: 0 }}>
            <Typography.Text strong style={{ color: "#fff", fontSize: 18 }}>{t("app.title")}</Typography.Text>
            <Typography.Text style={{ color: "#C9D6EA" }} ellipsis>{t("app.subtitle")}</Typography.Text>
          </div>
          <Segmented
            value={lang}
            onChange={(v) => i18n.changeLanguage(v as string)}
            options={LANGS.map((l) => ({ value: l, label: langLabels[l] }))}
            aria-label="Language"
          />
        </Layout.Header>
        <div style={{ background: "#fff", borderBottom: "1px solid #f0f0f0", padding: "0 16px" }}>
          <Menu
            mode="horizontal"
            selectedKeys={[page]}
            onClick={({ key }) => { window.location.hash = key; }}
            items={keys.map((k) => ({ key: k, icon: icons[k], label: t(`nav.${k}`) }))}
            style={{ borderBottom: "none" }}
          />
        </div>
        <Layout.Content style={{ padding: 24, maxWidth: 1280, width: "100%", margin: "0 auto" }}>
          {page === "schedule" ? <SchedulePage /> : <CrudPage key={page} {...sections[page]} />}
        </Layout.Content>
      </Layout>
    </ConfigProvider>
  );
}
