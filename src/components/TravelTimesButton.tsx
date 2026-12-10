"use client";

import { useState } from "react";
import { Button, Form, InputNumber, Modal, Select, Space, Typography, message } from "antd";
import { MinusCircleOutlined, PlusOutlined } from "@ant-design/icons";
import { useTranslation } from "react-i18next";
import i18n from "@/lib/i18n";
import { api } from "@/lib/api";

type Pair = { fromId?: number; toId?: number; minutes?: number };

export default function TravelTimesButton() {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [branches, setBranches] = useState<{ value: number; label: string }[]>([]);
  const [form] = Form.useForm<{ rows: Pair[] }>();

  const show = async () => {
    setOpen(true);
    form.setFieldsValue({ rows: [] });
    try {
      const [b, saved] = await Promise.all([api<{ id: number; name: string }[]>("/branches"), api<Pair[]>("/branch-travel")]);
      setBranches(b.map((x) => ({ value: x.id, label: x.name })));
      const seen = new Set<string>(); // pairs are stored in both directions; show each once
      form.setFieldsValue({
        rows: saved.filter((r) => {
          const k = [r.fromId, r.toId].sort().join("-");
          return seen.has(k) ? false : (seen.add(k), true);
        }),
      });
    } catch {
      message.error(i18n.t("messages.loadError"));
    }
  };

  const save = async ({ rows = [] }: { rows?: Pair[] }) => {
    setSaving(true);
    try {
      await api("/branch-travel", { method: "PUT", body: JSON.stringify(rows) });
      message.success(t("messages.saved"));
      setOpen(false);
    } catch {
      message.error(t("messages.error"));
    } finally {
      setSaving(false);
    }
  };

  const req = [{ required: true, message: t("messages.required") }];

  return (
    <>
      <Button onClick={show}>{t("travel.button")}</Button>
      <Modal
        forceRender
        open={open}
        width={620}
        confirmLoading={saving}
        title={t("travel.title")}
        okText={t("actions.save")}
        cancelText={t("actions.cancel")}
        onOk={() => form.submit()}
        onCancel={() => setOpen(false)}
      >
        <Typography.Paragraph type="secondary">{t("travel.hint")}</Typography.Paragraph>
        <Form form={form} layout="vertical" onFinish={save}>
          <Form.List name="rows">
            {(items, { add, remove }) => (
              <>
                {items.map(({ key, name }) => (
                  <Space key={key} align="baseline" wrap style={{ display: "flex" }}>
                    <Form.Item name={[name, "fromId"]} rules={req}>
                      <Select style={{ width: 170 }} placeholder={t("travel.from")} options={branches} />
                    </Form.Item>
                    <Form.Item
                      name={[name, "toId"]}
                      dependencies={[["rows", name, "fromId"]]}
                      rules={[
                        ...req,
                        ({ getFieldValue }) => ({
                          validator: (_, v) => (v === undefined || v !== getFieldValue(["rows", name, "fromId"]) ? Promise.resolve() : Promise.reject(new Error(t("travel.same")))),
                        }),
                      ]}
                    >
                      <Select style={{ width: 170 }} placeholder={t("travel.to")} options={branches} />
                    </Form.Item>
                    <Form.Item name={[name, "minutes"]} rules={req}>
                      <InputNumber min={0} max={600} addonAfter={t("travel.min")} style={{ width: 130 }} />
                    </Form.Item>
                    <MinusCircleOutlined onClick={() => remove(name)} aria-label={t("actions.delete")} />
                  </Space>
                ))}
                <Button type="dashed" block icon={<PlusOutlined />} onClick={() => add()}>{t("travel.add")}</Button>
              </>
            )}
          </Form.List>
        </Form>
      </Modal>
    </>
  );
}
