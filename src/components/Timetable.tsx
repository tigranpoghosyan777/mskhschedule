"use client";

import { useCallback, useEffect, useMemo, useState, type CSSProperties } from "react";
import { Button, Empty, Form, Modal, Popconfirm, Segmented, Select, Table, TimePicker, Tooltip, message } from "antd";
import { BulbOutlined, CalendarOutlined, EnvironmentOutlined, LeftOutlined, PlusOutlined, RightOutlined, WarningFilled } from "@ant-design/icons";
import dayjs, { type Dayjs } from "dayjs";
import { useTranslation } from "react-i18next";
import i18n from "@/lib/i18n";
import { api } from "@/lib/api";
import { PERIODS, WEEKDAYS, fmt, fromMin, toMin } from "@/lib/time";
import { detailLines, type Conflict, type LessonLite } from "@/lib/conflicts";
import SuggestModal, { type SuggestOption, type SuggestRequest } from "./SuggestModal";

type Named = { id: number; name: string };
type Person = { id: number; firstName: string; lastName: string };
type Classroom = Named & { branchId: number; branch: Named };
type Lesson = LessonLite & {
  groupId: number; subjectId: number; teacherId: number; classroomId: number;
  teacher: Person; classroom: Classroom;
};
type Mode = "group" | "teacher" | "classroom";
type View = "week" | "day" | "list";
type Values = Partial<{ groupId: number; subjectId: number; teacherId: number; classroomId: number; weekday: number; range: [Dayjs, Dayjs] }>;
type Option = { value: number; label: string };

// one soft colour per subject (dark text stays readable on all of them)
const LOOKS = [
  { bg: "#DCE8FF", bar: "#3B82F6" }, { bg: "#E6DFFF", bar: "#7C5CFF" }, { bg: "#DAF3E5", bar: "#22A06B" },
  { bg: "#FFE7D1", bar: "#F28C28" }, { bg: "#FFDDEA", bar: "#E5538B" }, { bg: "#E4E8F0", bar: "#7D8AA5" },
];
const short = (p: Person) => `${p.lastName} ${p.firstName.charAt(0)}.`;

export default function Timetable() {
  const { t } = useTranslation();
  const [modal, modalHolder] = Modal.useModal();
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [conflicts, setConflicts] = useState<Conflict[]>([]);
  const [groups, setGroups] = useState<Named[]>([]);
  const [subjects, setSubjects] = useState<Named[]>([]);
  const [teachers, setTeachers] = useState<Person[]>([]);
  const [classrooms, setClassrooms] = useState<Classroom[]>([]);
  const [mode, setMode] = useState<Mode>("group");
  const [selected, setSelected] = useState<number | undefined>();
  const [view, setView] = useState<View>("week");
  const [day, setDay] = useState(() => { const d = ((new Date().getDay() + 6) % 7) + 1; return d <= 5 ? d : 1; });
  const [week, setWeek] = useState(0);
  const [branchId, setBranchId] = useState<number | "all">("all");
  const [loading, setLoading] = useState(false);
  const [editor, setEditor] = useState<{ id?: number; values: Values; key: number } | null>(null);
  const [suggest, setSuggest] = useState<SuggestRequest | null>(null);
  const [form] = Form.useForm<Values>();

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [l, g, s, te, c, cf] = await Promise.all([
        api<Lesson[]>("/lessons"), api<Named[]>("/groups"), api<Named[]>("/subjects"),
        api<Person[]>("/teachers"), api<Classroom[]>("/classrooms"), api<Conflict[]>("/conflicts"),
      ]);
      setLessons(l); setGroups(g); setSubjects(s); setTeachers(te); setClassrooms(c); setConflicts(cf);
    } catch {
      message.error(i18n.t("messages.loadError"));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const byId = useMemo(() => new Map<number, LessonLite>(lessons.map((l) => [l.id, l])), [lessons]);
  const flags = useMemo(() => {
    const m = new Map<number, Conflict[]>();
    conflicts.forEach((c) => c.lessonIds.forEach((id) => m.set(id, [...(m.get(id) ?? []), c])));
    return m;
  }, [conflicts]);
  const branches = useMemo(() => Array.from(new Map(classrooms.map((c) => [c.branch.id, c.branch])).values()), [classrooms]);

  const opts: Record<Mode | "subject", Option[]> = {
    group: groups.map((g) => ({ value: g.id, label: g.name })),
    subject: subjects.map((s) => ({ value: s.id, label: s.name })),
    teacher: teachers.map((p) => ({ value: p.id, label: `${p.lastName} ${p.firstName}` })),
    classroom: classrooms.map((c) => ({ value: c.id, label: `${c.name} (${c.branch.name})` })),
  };
  const current = selected ?? opts[mode][0]?.value;
  const shown = lessons.filter(
    (l) => l[`${mode}Id` as const] === current && (branchId === "all" || l.classroom.branchId === branchId)
  );

  // rows of the table: the bell schedule plus any lesson time that is not in it
  const periods = useMemo(() => {
    const m = new Map<string, [number, number]>();
    [...PERIODS, ...shown.map((l) => [l.startMin, l.endMin] as [number, number])].forEach((p) => m.set(`${p[0]}-${p[1]}`, p));
    return [...m.values()].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  }, [shown]);

  const monday = dayjs().startOf("day").subtract((dayjs().day() + 6) % 7, "day").add(week * 7, "day");
  const rangeText = `${monday.format("DD.MM")} – ${monday.add(6, "day").format("DD.MM.YYYY")}`;
  const days = view === "day" ? [day] : WEEKDAYS;

  const details = (l: Lesson) =>
    mode === "group" ? [short(l.teacher), l.classroom.name]
    : mode === "teacher" ? [l.group.name, l.classroom.name]
    : [l.group.name, short(l.teacher)];

  const openEditor = (lesson?: Lesson, weekday?: number, period?: [number, number]) =>
    setEditor({
      id: lesson?.id,
      key: Date.now(),
      values: lesson
        ? {
            groupId: lesson.groupId, subjectId: lesson.subjectId, teacherId: lesson.teacherId,
            classroomId: lesson.classroomId, weekday: lesson.weekday,
            range: [fromMin(lesson.startMin), fromMin(lesson.endMin)],
          }
        : ({
            weekday, [`${mode}Id`]: current,
            range: period ? [fromMin(period[0]), fromMin(period[1])] : undefined,
          } as Values),
    });

  const persist = async (body: object) => {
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

  // Check for conflicts first; if there are any, let the person decide whether to save anyway.
  const save = async (v: Values) => {
    const [s, e] = v.range!;
    const body = {
      groupId: v.groupId, subjectId: v.subjectId, teacherId: v.teacherId, classroomId: v.classroomId,
      weekday: v.weekday, startMin: toMin(s), endMin: toMin(e),
    };
    try {
      const found = await api<Conflict[]>("/conflicts/check", { method: "POST", body: JSON.stringify({ ...body, id: editor?.id }) });
      if (found.length === 0) return persist(body);
      modal.confirm({
        title: t("conflicts.saveTitle"),
        width: 540,
        content: (
          <div>
            {found.map((c, i) => (
              <div key={i} style={{ marginBottom: 10 }}>
                <strong>{t(`conflicts.type.${c.type}`)}</strong>
                {detailLines(c, byId, t).map((line, j) => <div key={j} style={{ fontSize: 13 }}>{line}</div>)}
              </div>
            ))}
          </div>
        ),
        okText: t("conflicts.saveAnyway"),
        cancelText: t("conflicts.goBack"),
        onOk: () => persist(body),
      });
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

  // "Suggest times": uses the chosen group, teacher and (if set) classroom; duration comes from the time range, else 45 min.
  const openSuggest = () => {
    const v = form.getFieldsValue();
    if (!v.groupId || !v.teacherId) { message.warning(t("suggest.pick")); return; }
    const mins = v.range ? toMin(v.range[1]) - toMin(v.range[0]) : 0;
    setSuggest({ groupId: v.groupId, teacherId: v.teacherId, classroomId: v.classroomId ?? null, duration: mins > 0 ? mins : 45, excludeLessonId: editor?.id });
  };
  const useSuggestion = (o: SuggestOption) => {
    form.setFieldsValue({ weekday: o.weekday, classroomId: o.classroomId, range: [fromMin(o.startMin), fromMin(o.endMin)] });
    setSuggest(null);
  };

  const card = (l: Lesson) => {
    const look = LOOKS[l.subjectId % LOOKS.length];
    const flagged = flags.get(l.id);
    const btn = (
      <button type="button" key={l.id} className={`les${flagged ? " bad" : ""}`} style={{ "--bg": look.bg, "--bar": look.bar } as CSSProperties} onClick={() => openEditor(l)}>
        {flagged && <WarningFilled className="warn" aria-hidden="true" />}
        {flagged && <span className="sr">{t("conflicts.title")}</span>}
        <b>{l.subject.name}</b>
        {details(l).map((line, i) => <span key={i}>{line}</span>)}
      </button>
    );
    return flagged ? (
      <Tooltip key={l.id} title={flagged.map((c, i) => <div key={i}>{t(`conflicts.type.${c.type}`)}</div>)}>{btn}</Tooltip>
    ) : btn;
  };

  const req = [{ required: true, message: t("messages.required") }];
  const selects: [keyof Values, string, Option[]][] = [
    ["groupId", "fields.group", opts.group],
    ["subjectId", "fields.subject", opts.subject],
    ["teacherId", "fields.teacher", opts.teacher],
    ["classroomId", "fields.classroom", opts.classroom],
  ];

  const body =
    current === undefined ? (
      <Empty description={t("schedule.needData")} />
    ) : view === "list" ? (
      <Table<Lesson>
        rowKey="id"
        loading={loading}
        dataSource={[...shown].sort((a, b) => a.weekday - b.weekday || a.startMin - b.startMin)}
        pagination={{ pageSize: 12, hideOnSinglePage: true }}
        scroll={{ x: "max-content" }}
        onRow={(l) => ({ onClick: () => openEditor(l), style: { cursor: "pointer" } })}
        columns={[
          { title: t("fields.weekday"), render: (_, l) => t(`weekdays.${l.weekday}`) },
          { title: t("fields.time"), render: (_, l) => `${fmt(l.startMin)} – ${fmt(l.endMin)}` },
          { title: t("fields.subject"), render: (_, l) => l.subject.name },
          { title: t("fields.group"), render: (_, l) => l.group.name },
          { title: t("fields.teacher"), render: (_, l) => `${l.teacher.lastName} ${l.teacher.firstName}` },
          { title: t("fields.classroom"), render: (_, l) => l.classroom.name },
        ]}
      />
    ) : (
      <div className="tt-wrap">
        <table className="tt">
          <thead>
            <tr>
              <th>{t("tt.time")}</th>
              {days.map((d) => (
                <th key={d}>{t(view === "day" ? `weekdays.${d}` : `weekdaysShort.${d}`)}, {monday.add(d - 1, "day").date()}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {periods.map(([s, e]) => (
              <tr key={`${s}-${e}`}>
                <td className="time">{fmt(s)} – {fmt(e)}</td>
                {days.map((d) => {
                  const cell = shown.filter((l) => l.weekday === d && l.startMin === s && l.endMin === e);
                  return (
                    <td key={d}>
                      {cell.map(card)}
                      {cell.length === 0 && (
                        <button type="button" className="empty" aria-label={t("tt.addHere")} onClick={() => openEditor(undefined, d, [s, e])}>
                          <PlusOutlined />
                        </button>
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );

  return (
    <>
      {modalHolder}
      <div className="card">
        <div className="card-head">
          <h2 className="card-title"><CalendarOutlined /> {t("tt.title")}</h2>
          <div className="card-tools">
            <div className="weeknav">
              <Button type="text" size="small" icon={<LeftOutlined />} aria-label={t("tt.prev")} onClick={() => setWeek((w) => w - 1)} />
              <span>{rangeText}</span>
              <Button type="text" size="small" icon={<RightOutlined />} aria-label={t("tt.next")} onClick={() => setWeek((w) => w + 1)} />
            </div>
            <Select
              value={branchId}
              onChange={setBranchId}
              suffixIcon={<EnvironmentOutlined />}
              style={{ minWidth: 170 }}
              options={[{ value: "all", label: t("tt.allBranches") }, ...branches.map((b) => ({ value: b.id, label: b.name }))]}
            />
            <Segmented value={view} onChange={(v) => setView(v as View)} options={(["week", "day", "list"] as View[]).map((v) => ({ value: v, label: t(`tt.${v}`) }))} />
          </div>
        </div>

        <div className="card-tools filters">
          <Segmented
            value={mode}
            onChange={(m) => { setMode(m as Mode); setSelected(undefined); }}
            options={(["group", "teacher", "classroom"] as Mode[]).map((m) => ({ value: m, label: t(`schedule.by.${m}`) }))}
          />
          <Select showSearch optionFilterProp="label" style={{ minWidth: 240 }} loading={loading} value={current} onChange={setSelected} options={opts[mode]} />
          {view === "day" && (
            <Segmented value={day} onChange={(d) => setDay(d as number)} options={WEEKDAYS.map((d) => ({ value: d, label: t(`weekdaysShort.${d}`) }))} />
          )}
          <Button type="primary" icon={<PlusOutlined />} disabled={current === undefined} onClick={() => openEditor()} style={{ marginLeft: "auto" }}>
            {t("schedule.add")}
          </Button>
        </div>

        {body}
      </div>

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
            <Button icon={<BulbOutlined />} onClick={openSuggest}>{t("suggest.button")}</Button>
            <div className="muted" style={{ fontSize: 12.5, marginTop: 6 }}>{t("suggest.hint")}</div>
          </Form>
        )}
      </Modal>
      <SuggestModal request={suggest} onPick={useSuggestion} onClose={() => setSuggest(null)} />
    </>
  );
}
