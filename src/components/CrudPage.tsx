"use client";

import { useCallback, useEffect, useState, type ReactNode } from "react";
import { Button, Form, Input, InputNumber, Modal, Popconfirm, Select, Space, Table, message, type TableColumnsType } from "antd";
import { PlusOutlined } from "@ant-design/icons";
import { useTranslation } from "react-i18next";
import i18n from "@/lib/i18n";
import { api, ApiError } from "@/lib/api";

export type Field = {
  name: string;
  label: string; // translation key, e.g. "fields.firstName"
  type?: "text" | "email" | "number" | "select" | "multiselect";
  required?: boolean;
  min?: number;
  max?: number;
  optionsFrom?: string; // for "select": API endpoint whose items have { id, name }
  optionLabel?: (item: any) => string; // for "select": label when items have no `name`
  show?: (row: Row) => ReactNode; // custom table cell
  initial?: (row: Row) => unknown; // initial form value when editing
};

export type Row = { id: number } & Record<string, any>;
type Option = { value: number; label: string };

// Translation keys used: `${ns}.title|add|edit|empty|confirmDelete`
export default function CrudPage({ endpoint, ns, fields, rowActions, headerExtra, compact }: { endpoint: string; ns: string; fields: Field[]; rowActions?: (row: Row) => ReactNode; headerExtra?: ReactNode; compact?: boolean }) {
  const { t } = useTranslation();
  const [rows, setRows] = useState<Row[]>([]);
  const [options, setOptions] = useState<Record<string, Option[]>>({});
  const [loading, setLoading] = useState(false);
  const [editing, setEditing] = useState<Row | "new" | null>(null);
  const [form] = Form.useForm();

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setRows(await api<Row[]>(endpoint));
    } catch {
      message.error(i18n.t("messages.loadError"));
    } finally {
      setLoading(false);
    }
  }, [endpoint]);

  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    fields.filter((f) => f.optionsFrom).forEach((f) => {
      api<any[]>(f.optionsFrom!)
        .then((list) => setOptions((o) => ({ ...o, [f.name]: list.map((x) => ({ value: x.id, label: f.optionLabel ? f.optionLabel(x) : x.name })) })))
        .catch(() => {});
    });
  }, [fields]);

  const failMessage = (e: unknown, kind: "save" | "delete") =>
    e instanceof ApiError && e.status === 409
      ? t(kind === "save" ? "messages.duplicate" : "messages.inUse")
      : t("messages.error");

  const save = async (values: Record<string, unknown>) => {
    const isNew = editing === "new";
    try {
      await api(isNew ? endpoint : `${endpoint}/${(editing as Row).id}`, {
        method: isNew ? "POST" : "PUT",
        body: JSON.stringify(values),
      });
      message.success(t("messages.saved"));
      setEditing(null);
      load();
    } catch (e) {
      message.error(failMessage(e, "save"));
    }
  };

  const remove = async (id: number) => {
    try {
      await api(`${endpoint}/${id}`, { method: "DELETE" });
      message.success(t("messages.deleted"));
      load();
    } catch (e) {
      message.error(failMessage(e, "delete"));
    }
  };

  const initialFor = (row: Row) => ({
    ...row,
    ...Object.fromEntries(fields.filter((f) => f.initial).map((f) => [f.name, f.initial!(row)])),
  });

  const columns: TableColumnsType<Row> = [
    ...fields.map((f) => ({
      title: t(f.label),
      dataIndex: f.name,
      render: (v: ReactNode, r: Row) => (f.show ? f.show(r) : v),
    })),
    {
      key: "actions",
      align: "right",
      render: (_: unknown, r: Row) => (
        <Space>
          {rowActions?.(r)}
          <Button type="link" onClick={() => setEditing(r)}>{t("actions.edit")}</Button>
          <Popconfirm
            title={t(`${ns}.confirmDelete`)}
            okText={t("actions.delete")}
            cancelText={t("actions.cancel")}
            onConfirm={() => remove(r.id)}
          >
            <Button type="link" danger>{t("actions.delete")}</Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <>
      <div className="page-head">
        {compact ? <h2 className="card-title">{t(`${ns}.title`)}</h2> : <h1 className="page-title">{t(`${ns}.title`)}</h1>}
        <Space>
          {headerExtra}
          <Button type="primary" icon={<PlusOutlined />} onClick={() => setEditing("new")}>{t(`${ns}.add`)}</Button>
        </Space>
      </div>

      <Table<Row>
        rowKey="id"
        loading={loading}
        dataSource={rows}
        columns={columns}
        locale={{ emptyText: t(`${ns}.empty`) }}
        scroll={{ x: "max-content" }}
        pagination={{ pageSize: 15, hideOnSinglePage: true }}
      />

      <Modal
        open={editing !== null}
        title={editing === "new" ? t(`${ns}.add`) : t(`${ns}.edit`)}
        okText={t("actions.save")}
        cancelText={t("actions.cancel")}
        onOk={() => form.submit()}
        onCancel={() => setEditing(null)}
      >
        <Form
          key={editing === null ? "closed" : editing === "new" ? "new" : editing.id}
          form={form}
          layout="vertical"
          initialValues={editing && editing !== "new" ? initialFor(editing) : {}}
          onFinish={save}
        >
          {fields.map((f) => (
            <Form.Item
              key={f.name}
              name={f.name}
              label={t(f.label)}
              rules={[
                ...(f.required ? [{ required: true, message: t("messages.required") }] : []),
                ...(f.type === "email" ? [{ type: "email" as const, message: t("messages.invalidEmail") }] : []),
              ]}
            >
              {f.type === "number" ? (
                <InputNumber min={f.min} max={f.max} style={{ width: "100%" }} />
              ) : f.type === "select" || f.type === "multiselect" ? (
                <Select mode={f.type === "multiselect" ? "multiple" : undefined} optionFilterProp="label" options={options[f.name] ?? []} notFoundContent={t("messages.noOptions")} />
              ) : (
                <Input />
              )}
            </Form.Item>
          ))}
        </Form>
      </Modal>
    </>
  );
}
