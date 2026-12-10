"use client";

import { sections, type SectionKey } from "@/lib/sections";
import CrudPage from "./CrudPage";

export default function SectionPage({ name }: { name: string }) {
  return <CrudPage key={name} {...sections[name as SectionKey]} />;
}
