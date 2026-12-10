"use client";

import { useState } from "react";
import { Button, Form, Modal, Select, Space, TimePicker, Typography, message } from "antd";
import { MinusCircleOutlined, PlusOutlined } from "@ant-design/icons";
import type { Dayjs } from "dayjs";
import { useTranslation } from "react-i18next";
import i18n from "@/lib/i18n";
import { api } from "@/lib/api";
import { WEEKDAYS, fromMin, toMin } from "@/lib/time";

type Slot = { weekday: number; range: [Dayjs, Dayjs] };
type Teacher = { id: number; firstName: string; lastName: string };

export default function AvailabilityButton({ teacher }: { teacher: Teacher }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form] = Form.useForm<{ slots: Slot[] }>();

  const show = async () => {
    setOpen(true);
    form.setFieldsValue({ slots: [] });
    try {
      const rows = await api<{ weekday: number; startMin: number; endMin: number }[]>(`/teachers/${teacher.id}/availability`);
      form.setFieldsValue({
        slots: rows.map((r) => ({ weekday: r.weekday, range: [fromMin(r.startMin), fromMin(r.endMin)] as Slot["range"] })),
      });
    } catch {
      message.error(i18n.t("messages.loadError"));
    }
  };

  const save = async ({ slots = [] }: { slots?: Slot[] }) => {
    setSaving(true);
    try {
      await api(`/teachers/${teacher.id}/availability`, {
        method: "PUT",
        body: JSON.stringify(slots.map((s) => ({ weekday: s.weekday, startMin: toMin(s.range[0]), endMin: toMin(s.range[1]) }))),
      });
      message.success(t("messages.saved"));
      setOpen(false);
    } catch {
      message.error(t("messages.error"));
    } finally {
      setSaving(false);
    }
  };

  const rangeRule = {
    validator: (_: unknown, v?: [Dayjs, Dayjs]) =>
      !v || toMin(v[1]) > toMin(v[0]) ? Promise.resolve() : Promise.reject(new Error(t("messages.invalidRange"))),
  };

  return (
    <>
      <Button type="link" onClick={show}>{t("availability.button")}</Button>
      <Modal
        forceRender
        open={open}
        width={560}
        confirmLoading={saving}
        title={`${t("availability.title")}: ${teacher.lastName} ${teacher.firstName}`}
        okText={t("actions.save")}
        cancelText={t("actions.cancel")}
        onOk={() => form.submit()}
        onCancel={() => setOpen(false)}
      >
        <Typography.Paragraph type="secondary">{t("availability.hint")}</Typography.Paragraph>
        <Form form={form} layout="vertical" onFinish={save}>
          <Form.List name="slots">
            {(items, { add, remove }) => (
              <>
                {items.map(({ key, name }) => (
                  <Space key={key} align="baseline" style={{ display: "flex" }}>
                    <Form.Item name={[name, "weekday"]} rules={[{ required: true, message: t("messages.required") }]}>
                      <Select style={{ width: 150 }} options={WEEKDAYS.map((d) => ({ value: d, label: t(`weekdays.${d}`) }))} />
                    </Form.Item>
                    <Form.Item name={[name, "range"]} rules={[{ required: true, message: t("messages.required") }, rangeRule]}>
                      <TimePicker.RangePicker format="HH:mm" minuteStep={5} />
                    </Form.Item>
                    <MinusCircleOutlined onClick={() => remove(name)} aria-label={t("actions.delete")} />
                  </Space>
                ))}
                <Button type="dashed" block icon={<PlusOutlined />} onClick={() => add()}>{t("availability.addSlot")}</Button>
              </>
            )}
          </Form.List>
        </Form>
      </Modal>
    </>
  );
}
