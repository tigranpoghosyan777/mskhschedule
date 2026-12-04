import { useCallback, useEffect, useState } from "react";
import { Button, Card, Empty, Form, Modal, Popconfirm, Segmented, Select, TimePicker, Typography, message } from "antd";
import { PlusOutlined } from "@ant-design/icons";
import type { Dayjs } from "dayjs";
import { useTranslation } from "react-i18next";
import i18n from "../i18n";
import { api } from "../api";
import { WEEKDAYS, fmt, fromMin, toMin } from "../time";

type Named = { id: number; name: string };
type Person = { id: number; firstName: string; lastName: string };
type Classroom = Named & { branch: Named };
type Lesson = {
  id: number; groupId: number; subjectId: number; teacherId: number; classroomId: number;
  weekday: number; startMin: number; endMin: number;
  group: Named; subject: Named; teacher: Person; classroom: Classroom;
};
type Mode = "group" | "teacher" | "classroom";
type Values = Partial<{ groupId: number; subjectId: number; teacherId: number; classroomId: number; weekday: number; range: [Dayjs, Dayjs] }>;
type Option = { value: number; label: string };

const short = (p: Person) => `${p.lastName} ${p.firstName.charAt(0)}.`;

export default function SchedulePage() {
  const { t } = useTranslation();
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [groups, setGroups] = useState<Named[]>([]);
  const [subjects, setSubjects] = useState<Named[]>([]);
  const [teachers, setTeachers] = useState<Person[]>([]);
  const [classrooms, setClassrooms] = useState<Classroom[]>([]);
  const [mode, setMode] = useState<Mode>("group");
  const [selected, setSelected] = useState<number | undefined>();
  const [loading, setLoading] = useState(false);
  const [editor, setEditor] = useState<{ id?: number; values: Values; key: number } | null>(null);
  const [form] = Form.useForm<Values>();

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [l, g, s, te, c] = await Promise.all([
        api<Lesson[]>("/lessons"), api<Named[]>("/groups"), api<Named[]>("/subjects"),
        api<Person[]>("/teachers"), api<Classroom[]>("/classrooms"),
      ]);
      setLessons(l); setGroups(g); setSubjects(s); setTeachers(te); setClassrooms(c);
    } catch {
      message.error(i18n.t("messages.loadError"));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const opts: Record<Mode | "subject", Option[]> = {
    group: groups.map((g) => ({ value: g.id, label: g.name })),
    subject: subjects.map((s) => ({ value: s.id, label: s.name })),
    teacher: teachers.map((p) => ({ value: p.id, label: `${p.lastName} ${p.firstName}` })),
    classroom: classrooms.map((c) => ({ value: c.id, label: `${c.name} (${c.branch.name})` })),
  };
  const current = selected ?? opts[mode][0]?.value;
  const shown = lessons.filter((l) => l[`${mode}Id` as const] === current);

  const details = (l: Lesson) =>
    mode === "group" ? `${short(l.teacher)} · ${l.classroom.name}`
    : mode === "teacher" ? `${l.group.name} · ${l.classroom.name}`
    : `${l.group.name} · ${short(l.teacher)}`;

  const openEditor = (lesson?: Lesson, weekday?: number) =>
    setEditor({
      id: lesson?.id,
      key: Date.now(),
      values: lesson
        ? {
            groupId: lesson.groupId, subjectId: lesson.subjectId, teacherId: lesson.teacherId,
            classroomId: lesson.classroomId, weekday: lesson.weekday,
            range: [fromMin(lesson.startMin), fromMin(lesson.endMin)],
          }
        : ({ weekday, [`${mode}Id`]: current } as Values),
    });

  const save = async (v: Values) => {
    const [s, e] = v.range!;
    const body = {
      groupId: v.groupId, subjectId: v.subjectId, teacherId: v.teacherId, classroomId: v.classroomId,
      weekday: v.weekday, startMin: toMin(s), endMin: toMin(e),
    };
    try {
      await api(editor?.id ? `/lessons/${editor.id}` : "/lessons", {
        method: editor?.id ? "PUT" : "POST",
        body: JSON.stringify(body),
      });
      message.success(t("messages.saved"));
      setEditor(null);
      load();
    } catch {
      message.error(t("messages.error"));
    }
  };

  const remove = async () => {
    try {
      await api(`/lessons/${editor!.id}`, { method: "DELETE" });
      message.success(t("messages.deleted"));
      setEditor(null);
      load();
    } catch {
      message.error(t("messages.error"));
    }
  };

  const req = [{ required: true, message: t("messages.required") }];
  const selects: [keyof Values, string, Option[]][] = [
    ["groupId", "fields.group", opts.group],
    ["subjectId", "fields.subject", opts.subject],
    ["teacherId", "fields.teacher", opts.teacher],
    ["classroomId", "fields.classroom", opts.classroom],
  ];

  return (
    <>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16, gap: 12, flexWrap: "wrap" }}>
        <Typography.Title level={3} style={{ margin: 0 }}>{t("schedule.title")}</Typography.Title>
        <Button type="primary" icon={<PlusOutlined />} disabled={current === undefined} onClick={() => openEditor()}>
          {t("schedule.add")}
        </Button>
      </div>

      <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginBottom: 16 }}>
        <Segmented
          value={mode}
          onChange={(m) => { setMode(m as Mode); setSelected(undefined); }}
          options={(["group", "teacher", "classroom"] as Mode[]).map((m) => ({ value: m, label: t(`schedule.by.${m}`) }))}
        />
        <Select
          showSearch
          optionFilterProp="label"
          style={{ minWidth: 260 }}
          loading={loading}
          value={current}
          onChange={setSelected}
          options={opts[mode]}
        />
      </div>

      {current === undefined ? (
        <Empty description={t("schedule.needData")} />
      ) : (
        <div style={{ overflowX: "auto" }}>
          <div style={{ display: "grid", gridTemplateColumns: `repeat(${WEEKDAYS.length}, minmax(190px, 1fr))`, gap: 12 }}>
            {WEEKDAYS.map((day) => {
              const dayLessons = shown.filter((l) => l.weekday === day);
              return (
                <div key={day}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
                    <Typography.Text strong>{t(`weekdays.${day}`)}</Typography.Text>
                    <Button size="small" type="text" icon={<PlusOutlined />} aria-label={t("schedule.add")} onClick={() => openEditor(undefined, day)} />
                  </div>
                  <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                    {dayLessons.length === 0 && <Typography.Text type="secondary">{t("schedule.noLessons")}</Typography.Text>}
                    {dayLessons.map((l) => (
                      <Card key={l.id} size="small" hoverable onClick={() => openEditor(l)}>
                        <Typography.Text strong>{fmt(l.startMin)}–{fmt(l.endMin)}</Typography.Text>
                        <div>{l.subject.name}</div>
                        <Typography.Text type="secondary" style={{ fontSize: 12 }}>{details(l)}</Typography.Text>
                      </Card>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <Modal
        open={editor !== null}
        title={editor?.id ? t("schedule.edit") : t("schedule.add")}
        onCancel={() => setEditor(null)}
        footer={[
          editor?.id ? (
            <Popconfirm key="d" title={t("schedule.confirmDelete")} okText={t("actions.delete")} cancelText={t("actions.cancel")} onConfirm={remove}>
              <Button danger>{t("actions.delete")}</Button>
            </Popconfirm>
          ) : null,
          <Button key="c" onClick={() => setEditor(null)}>{t("actions.cancel")}</Button>,
          <Button key="s" type="primary" onClick={() => form.submit()}>{t("actions.save")}</Button>,
        ]}
      >
        {editor && (
          <Form key={editor.key} form={form} layout="vertical" initialValues={editor.values} onFinish={save}>
            {selects.map(([name, label, options]) => (
              <Form.Item key={name} name={name} label={t(label)} rules={req}>
                <Select showSearch optionFilterProp="label" options={options} notFoundContent={t("messages.noOptions")} />
              </Form.Item>
            ))}
            <Form.Item name="weekday" label={t("fields.weekday")} rules={req}>
              <Select options={WEEKDAYS.map((d) => ({ value: d, label: t(`weekdays.${d}`) }))} />
            </Form.Item>
            <Form.Item
              name="range"
              label={t("fields.time")}
              rules={[
                ...req,
                { validator: (_, v?: [Dayjs, Dayjs]) => !v || toMin(v[1]) > toMin(v[0]) ? Promise.resolve() : Promise.reject(new Error(t("messages.invalidRange"))) },
              ]}
            >
              <TimePicker.RangePicker format="HH:mm" minuteStep={5} style={{ width: "100%" }} />
            </Form.Item>
          </Form>
        )}
      </Modal>
    </>
  );
}
