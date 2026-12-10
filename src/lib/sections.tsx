import type { Field, Row } from "@/components/CrudPage";
import AvailabilityButton from "@/components/AvailabilityButton";
import TravelTimesButton from "@/components/TravelTimesButton";

// To add a new data section: add an entry here, translation keys in the three locale files, and an icon in App.tsx.
export const sections = {
  teachers: {
    ns: "teachers",
    endpoint: "/teachers",
    fields: [
      { name: "lastName", label: "fields.lastName", required: true },
      { name: "firstName", label: "fields.firstName", required: true },
      {
        name: "subjectIds", label: "fields.subjects", type: "multiselect", optionsFrom: "/subjects",
        initial: (r) => r.subjects.map((s: { id: number }) => s.id),
        show: (r) => r.subjects.map((s: { name: string }) => s.name).join(", "),
      },
      { name: "email", label: "fields.email", type: "email" },
      { name: "phone", label: "fields.phone" },
    ] as Field[],
    rowActions: (r: Row) => <AvailabilityButton teacher={{ id: r.id, firstName: r.firstName, lastName: r.lastName }} />,
  },
  subjects: {
    ns: "subjects",
    endpoint: "/subjects",
    fields: [{ name: "name", label: "fields.name", required: true }] as Field[],
  },
  branches: {
    ns: "branches",
    endpoint: "/branches",
    headerExtra: <TravelTimesButton />,
    fields: [
      { name: "name", label: "fields.name", required: true },
      { name: "address", label: "fields.address" },
    ] as Field[],
  },
  classrooms: {
    ns: "classrooms",
    endpoint: "/classrooms",
    fields: [
      { name: "name", label: "fields.name", required: true },
      { name: "branchId", label: "fields.branch", type: "select", required: true, optionsFrom: "/branches", show: (r) => r.branch?.name },
      { name: "capacity", label: "fields.capacity", type: "number", min: 1 },
    ] as Field[],
  },
  groups: {
    ns: "groups",
    endpoint: "/groups",
    fields: [
      { name: "name", label: "fields.name", required: true },
      { name: "grade", label: "fields.grade", type: "number", required: true, min: 1, max: 12 },
      { name: "studentCount", label: "fields.studentCount", type: "number", min: 1 },
    ] as Field[],
  },
};

export type SectionKey = keyof typeof sections;

// Used by the Auto-generation page: how many lessons per week each group needs for each subject.
export const requirementsSection = {
  ns: "requirements",
  endpoint: "/requirements",
  fields: [
    { name: "groupId", label: "fields.group", type: "select", required: true, optionsFrom: "/groups", show: (r) => r.group?.name },
    { name: "subjectId", label: "fields.subject", type: "select", required: true, optionsFrom: "/subjects", show: (r) => r.subject?.name },
    {
      name: "teacherId", label: "fields.teacher", type: "select", required: true, optionsFrom: "/teachers",
      optionLabel: (x) => `${x.lastName} ${x.firstName}`, show: (r) => `${r.teacher?.lastName} ${r.teacher?.firstName}`,
    },
    { name: "perWeek", label: "fields.perWeek", type: "number", required: true, min: 1, max: 10 },
  ] as Field[],
};
