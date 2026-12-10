"use client";

import { useEffect, useRef, useState } from "react";
import { AutoComplete, Input } from "antd";
import { SearchOutlined } from "@ant-design/icons";
import { useTranslation } from "react-i18next";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";

type Item = { page: string; label: string };
const SOURCES: [string, string, (x: any) => string][] = [
  ["teachers", "/teachers", (x) => `${x.lastName} ${x.firstName}`],
  ["groups", "/groups", (x) => x.name],
  ["subjects", "/subjects", (x) => x.name],
  ["classrooms", "/classrooms", (x) => x.name],
  ["branches", "/branches", (x) => x.name],
];

// Finds teachers, groups, subjects, classrooms and branches by name and opens the matching page. Ctrl+K focuses it.
export default function GlobalSearch() {
  const { t } = useTranslation();
  const router = useRouter();
  const [items, setItems] = useState<Item[]>([]);
  const [text, setText] = useState("");
  const ref = useRef<any>(null);

  useEffect(() => {
    Promise.all(SOURCES.map(([page, url, label]) => api<any[]>(url).then((l) => l.map((x) => ({ page, label: label(x) }))).catch(() => [] as Item[])))
      .then((r) => setItems(r.flat()));
    const onKey = (e: KeyboardEvent) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); ref.current?.focus(); } };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const q = text.trim().toLowerCase();
  const options = q
    ? items.filter((i) => i.label.toLowerCase().includes(q)).slice(0, 8).map((i, n) => ({
        value: `${i.page}|${n}`,
        page: i.page,
        label: <div className="sres"><span>{i.label}</span><small>{t(`nav.${i.page}`)}</small></div>,
      }))
    : [];

  return (
    <AutoComplete
      ref={ref}
      className="search"
      value={text}
      options={options}
      onChange={setText}
      onSelect={(_, option) => { router.push("/" + (option as { page: string }).page); setText(""); }}
      notFoundContent={q ? t("search.empty") : null}
    >
      <Input prefix={<SearchOutlined />} placeholder={t("search.placeholder")} allowClear aria-label={t("search.placeholder")} />
    </AutoComplete>
  );
}
