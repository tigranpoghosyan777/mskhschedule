import { notFound } from "next/navigation";
import SectionPage from "@/components/SectionPage";

const VALID = ["teachers", "groups", "subjects", "classrooms", "branches"];

export default function Page({ params }: { params: { section: string } }) {
  if (!VALID.includes(params.section)) notFound();
  return <SectionPage name={params.section} />;
}
