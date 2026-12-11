// Demo data so the app is not empty: npx tsx prisma/seed.ts   (this REPLACES everything in the database)
import { db } from "../src/prisma/db.js";

const SUBJECTS = [
  "Mathematics",
  "Armenian language",
  "English",
  "Physics",
  "Chemistry",
  "Biology",
  "History",
  "Geography",
  "Physical education",
  "Art",
  "Music",
];
const PER_WEEK = [4, 3, 3, 2, 2, 2, 2, 1, 2, 1, 1];
const TEACHERS = [
  ["Petrosyan", "Gor"],
  ["Barseghyan", "Lilit"],
  ["Harutyunyan", "Narek"],
  ["Grigoryan", "Maria"],
  ["Mkrtchyan", "Tigran"],
  ["Sargsyan", "Anna"],
  ["Danielyan", "Satenik"],
  ["Avagyan", "Karen"],
  ["Hovhannisyan", "Armen"],
  ["Manukyan", "Lusine"],
  ["Hakobyan", "Vahe"],
];
const GROUPS: [string, number, number][] = [
  ["10-1", 10, 25],
  ["10-2", 10, 26],
  ["11-1", 11, 24],
  ["11-2", 11, 26],
  ["12-1", 12, 22],
];

async function main() {
await db.orm.public.Lesson.where((m) => m.id.gte(0)).deleteAll();
  await db.orm.public.Requirement.where((m) => m.id.gte(0)).deleteAll();
  await db.orm.public.TeacherAvailability.where((m) => m.id.gte(0)).deleteAll();
  await db.orm.public.BranchTravel.where((m) => m.minutes.gte(0)).deleteAll();
  await db.orm.public.Classroom.where((m) => m.id.gte(0)).deleteAll();
  await db.orm.public.Teacher.where((m) => m.id.gte(0)).deleteAll();
  await db.orm.public.StudentGroup.where((m) => m.id.gte(0)).deleteAll();
  await db.orm.public.Subject.where((m) => m.id.gte(0)).deleteAll();
  await db.orm.public.Branch.where((m) => m.id.gte(0)).deleteAll();

  const a = await db.orm.public.Branch.create({ name: "Main building (A)" });
  const b = await db.orm.public.Branch.create({ name: "Branch B" });

  await Promise.all([
    db.orm.public.BranchTravel.create({ fromId: a.id, toId: b.id, minutes: 15 }),
    db.orm.public.BranchTravel.create({ fromId: b.id, toId: a.id, minutes: 15 }),
  ]);

  const classroomRows = [
    ...["A101", "A102", "A103", "A201", "A202", "A203"].map((name) => ({
      name,
      capacity: 30,
      branchId: a.id,
    })),
    { name: "Gym", capacity: 60, branchId: a.id },
    ...["B101", "B202", "B203", "B204", "B205"].map((name) => ({
      name,
      capacity: 28,
      branchId: b.id,
    })),
  ];
  await Promise.all(
    classroomRows.map((row) => db.orm.public.Classroom.create(row)),
  );

  const subjects = await Promise.all(
    SUBJECTS.map((name) => db.orm.public.Subject.create({ name })),
  );

  const teachers = await Promise.all(
    TEACHERS.map(([lastName, firstName]) =>
      db.orm.public.Teacher.create({ firstName, lastName }),
    ),
  );

  const groups = await Promise.all(
    GROUPS.map(([name, grade, studentCount]) =>
      db.orm.public.StudentGroup.create({ name, grade, studentCount }),
    ),
  );

  const requirementRows = groups.flatMap((g) =>
    subjects.map((s, i) => ({
      groupId: g.id,
      subjectId: s.id,
      teacherId: teachers[i].id,
      perWeek: PER_WEEK[i],
    })),
  );
  await Promise.all(
    requirementRows.map((row) => db.orm.public.Requirement.create(row)),
  );

  // the music teacher only works Monday to Wednesday, 08:30-14:00
  const availabilityRows = [1, 2, 3].map((weekday) => ({
    teacherId: teachers[10].id,
    weekday,
    startMin: 510,
    endMin: 840,
  }));
  await Promise.all(
    availabilityRows.map((row) =>
      db.orm.public.TeacherAvailability.create(row),
    ),
  );

  console.log("Demo data created. Open Auto-generation and press Generate.");
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await db.close();
  });