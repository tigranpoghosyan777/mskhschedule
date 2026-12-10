"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Button, Empty, Table, Tag, message } from "antd";
import { useTranslation } from "react-i18next";
import i18n from "@/lib/i18n";
import { api } from "@/lib/api";
import { lessonText, type Conflict, type LessonFull } from "@/lib/conflicts";
import SuggestModal, { type SuggestOption, type SuggestRequest } from "./SuggestModal";

export default function ConflictsPage() {
  const { t } = useTranslation();
  const [rows, setRows] = useState<Conflict[]>([]);
  const [lessons, setLessons] = useState<LessonFull[]>([]);
  const [loading, setLoading] = useState(false);
  const [moving, setMoving] = useState<LessonFull | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [c, l] = await Promise.all([api<Conflict[]>("/conflicts"), api<LessonFull[]>("/lessons")]);
      setRows(c);
      setLessons(l);
    } catch {
      message.error(i18n.t("messages.loadError"));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const byId = useMemo(() => new Map(lessons.map((l) => [l.id, l])), [lessons]);
  const request = useMemo<SuggestRequest | null>(
    () => (moving ? { groupId: moving.groupId, teacherId: moving.teacherId, classroomId: null, duration: moving.endMin - moving.startMin, excludeLessonId: moving.id } : null),
    [moving]
  );

  const apply = async (o: SuggestOption) => {
    const l = moving!;
    try {
      await api(`/lessons/${l.id}`, {
        method: "PUT",
        body: JSON.stringify({
          groupId: l.groupId, subjectId: l.subjectId, teacherId: l.teacherId,
          classroomId: o.classroomId, weekday: o.weekday, startMin: o.startMin, endMin: o.endMin,
        }),
      });
      message.success(t("suggest.moved"));
      setMoving(null);
      load();
    } catch {
      message.error(t("messages.error"));
    }
  };

  return (
    <>
      <div className="page-head">
        <h1 className="page-title">{t("conflicts.title")}</h1>
      </div>
      <Table<Conflict>
        rowKey={(_, i) => String(i)}
        loading={loading}
        dataSource={rows}
        locale={{ emptyText: <Empty description={t("conflicts.empty")} /> }}
        scroll={{ x: "max-content" }}
        pagination={{ pageSize: 15, hideOnSinglePage: true }}
        columns={[
          { title: t("conflicts.colType"), render: (_, c) => <Tag color="red" style={{ whiteSpace: "normal" }}>{t(`conflicts.type.${c.type}`)}</Tag> },
          {
            title: t("conflicts.colDetails"),
            render: (_, c) => (
              <>
                {c.lessonIds.filter((id) => byId.has(id)).map((id) => (
                  <div key={id} style={{ display: "flex", gap: 12, alignItems: "center", justifyContent: "space-between", marginBottom: 4 }}>
                    <span>{lessonText(byId.get(id)!, t)}</span>
                    <Button size="small" onClick={() => setMoving(byId.get(id)!)}>{t("suggest.move")}</Button>
                  </div>
                ))}
                {c.minutes !== undefined && <div>{t("conflicts.travelNote", { need: c.minutes, gap: c.gap })}</div>}
              </>
            ),
          },
        ]}
      />
      <SuggestModal request={request} onPick={apply} onClose={() => setMoving(null)} />
    </>
  );
}
