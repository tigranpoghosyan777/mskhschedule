"use client";

import { Collapse, Drawer, Typography } from "antd";
import { useTranslation } from "react-i18next";

type Section = { title: string; ordered?: boolean; steps: string[] };

// The guide text lives in the locale files (help.sections) so it is available in Armenian, English and Russian.
export default function HelpDrawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t } = useTranslation();
  const raw = t("help.sections", { returnObjects: true }) as unknown;
  const sections = Array.isArray(raw) ? (raw as Section[]) : [];

  return (
    <Drawer open={open} onClose={onClose} width={520} title={t("help.title")}>
      <Typography.Paragraph type="secondary">{t("help.intro")}</Typography.Paragraph>
      <Collapse
        defaultActiveKey={[0]}
        items={sections.map((s, i) => ({
          key: i,
          label: <strong>{s.title}</strong>,
          children: s.ordered ? (
            <ol className="help-list">{s.steps.map((x, j) => <li key={j}>{x}</li>)}</ol>
          ) : (
            <ul className="help-list">{s.steps.map((x, j) => <li key={j}>{x}</li>)}</ul>
          ),
        }))}
      />
    </Drawer>
  );
}
