"use client";

import { useTranslation } from "react-i18next";
import Timetable from "@/components/Timetable";

export default function Page() {
  const { t } = useTranslation();
  return (
    <>
      <div className="page-head"><h1 className="page-title">{t("nav.schedule")}</h1></div>
      <Timetable />
    </>
  );
}
