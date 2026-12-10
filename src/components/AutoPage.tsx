"use client";

import { useState } from "react";
import { Alert, Button, Table, message } from "antd";
import { ThunderboltOutlined } from "@ant-design/icons";
import { useTranslation } from "react-i18next";
import { api } from "@/lib/api";
import { fmt } from "@/lib/time";
import { requirementsSection } from "@/lib/sections";
import CrudPage from "./CrudPage";

type Placed = { weekday: number; startMin: number; endMin: number; groupName: string; subjectName: string; teacherName: string; classroomName: string };
type Unplaced = { missing: number; groupName: string; subjectName: string; teacherName: string };
type Result = { placed: Placed[]; unplaced: Unplaced[] };

function GeneratePanel() {
  const { t } = useTranslation();
  const [result, setResult] = useState<Result | null>(null);
  const [busy, setBusy] = useState(false);

  // apply=false: preview only. apply=true: the same generation, saved.
  const run = async (apply: boolean) => {
    setBusy(true);
    try {
      const r = await api<Result>("/generate", { method: "POST", body: JSON.stringify({ apply }) });
      if (apply) { message.success(t("auto.applied")); setResult(null); } else setResult(r);
    } catch {
      message.error(t("messages.error"));
    } finally {
      setBusy(false);
    }
  };

  const missing = result?.unplaced.reduce((s, u) => s + u.missing, 0) ?? 0;

  return (
    <div className="card" style={{ marginBottom: 24 }}>
      <h2 className="card-title"><ThunderboltOutlined /> {t("auto.generate")}</h2>
      <p className="muted" style={{ maxWidth: 760 }}>{t("auto.intro")}</p>
      <Button type="primary" size="large" icon={<ThunderboltOutlined />} loading={busy} onClick={() => run(false)}>
        {t("auto.generate")}
      </Button>

      {result && result.placed.length === 0 && result.unplaced.length === 0 && (
        <Alert style={{ marginTop: 16 }} type="info" showIcon message={t("auto.nothing")} />
      )}
      {result && result.placed.length > 0 && (
        <div style={{ marginTop: 16 }}>
          <Alert type="success" showIcon message={t("auto.placed", { count: result.placed.length })} style={{ marginBottom: 12 }} />
          <Table<Placed>
            size="small"
            rowKey={(_, i) => String(i)}
            dataSource={result.placed}
            pagination={{ pageSize: 8, hideOnSinglePage: true }}
            scroll={{ x: "max-content" }}
            columns={[
              { title: t("fields.group"), dataIndex: "groupName" },
              { title: t("fields.subject"), dataIndex: "subjectName" },
              { title: t("fields.teacher"), dataIndex: "teacherName" },
              { title: t("fields.weekday"), render: (_, p) => t(`weekdays.${p.weekday}`) },
              { title: t("fields.time"), render: (_, p) => `${fmt(p.startMin)} – ${fmt(p.endMin)}` },
              { title: t("fields.classroom"), dataIndex: "classroomName" },
            ]}
          />
          <Button type="primary" loading={busy} onClick={() => run(true)} style={{ marginTop: 12 }}>{t("auto.apply")}</Button>
        </div>
      )}
      {result && result.unplaced.length > 0 && (
        <Alert
          style={{ marginTop: 16 }}
          type="warning"
          showIcon
          message={t("auto.unplaced", { count: missing })}
          description={result.unplaced.map((u, i) => (
            <div key={i}>{u.groupName}, {u.subjectName}, {u.teacherName}: {t("auto.missing", { count: u.missing })}</div>
          ))}
        />
      )}
    </div>
  );
}

export default function AutoPage() {
  const { t } = useTranslation();
  return (
    <>
      <div className="page-head"><h1 className="page-title">{t("auto.title")}</h1></div>
      <GeneratePanel />
      <CrudPage compact {...requirementsSection} />
    </>
  );
}
