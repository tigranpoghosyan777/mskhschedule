"use client";

import { useEffect, useState } from "react";
import { Button, Empty, Modal, Spin, Typography, message } from "antd";
import { useTranslation } from "react-i18next";
import i18n from "@/lib/i18n";
import { api } from "@/lib/api";
import { fmt } from "@/lib/time";

export type SuggestOption = { weekday: number; startMin: number; endMin: number; classroomId: number; score: number };
export type SuggestRequest = {
  groupId: number; teacherId: number; classroomId?: number | null;
  duration: number; excludeLessonId?: number;
};
type Room = { id: number; name: string; branch: { name: string } };

// Pass a new `request` object to open it; pass null to close. Keep the object stable (useMemo/useState) while open.
export default function SuggestModal({ request, onPick, onClose }: {
  request: SuggestRequest | null; onPick: (o: SuggestOption) => void; onClose: () => void;
}) {
  const { t } = useTranslation();
  const [options, setOptions] = useState<SuggestOption[]>([]);
  const [rooms, setRooms] = useState<Map<number, Room>>(new Map());
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!request) return;
    let cancelled = false;
    setLoading(true);
    Promise.all([
      api<SuggestOption[]>("/suggestions", { method: "POST", body: JSON.stringify({ ...request, limit: 6 }) }),
      api<Room[]>("/classrooms"),
    ])
      .then(([o, r]) => {
        if (cancelled) return;
        setOptions(o);
        setRooms(new Map(r.map((x) => [x.id, x])));
      })
      .catch(() => { if (!cancelled) message.error(i18n.t("messages.error")); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [request]);

  return (
    <Modal
      open={request !== null}
      title={t("suggest.title")}
      onCancel={onClose}
      footer={<Button onClick={onClose}>{t("actions.cancel")}</Button>}
    >
      <Typography.Paragraph type="secondary">{t("suggest.intro")}</Typography.Paragraph>
      <Spin spinning={loading}>
        {!loading && options.length === 0 && <Empty description={t("suggest.empty")} />}
        {options.map((o) => {
          const room = rooms.get(o.classroomId);
          return (
            <div key={`${o.weekday}-${o.startMin}`} className="sug">
              <div>
                <strong>{t(`weekdays.${o.weekday}`)} {fmt(o.startMin)}–{fmt(o.endMin)}</strong>
                <div style={{ fontSize: 13, color: "#4C5F58" }}>{room ? `${room.name} (${room.branch.name})` : ""}</div>
              </div>
              <Button type="primary" size="small" onClick={() => onPick(o)}>{t("suggest.use")}</Button>
            </div>
          );
        })}
      </Spin>
    </Modal>
  );
}
