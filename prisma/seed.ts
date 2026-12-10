// Demo data so the app is not empty: npm run seed   (this REPLACES everything in the database)
import { PrismaClient } from "@prisma/client";
const prisma = new PrismaClient();

const SUBJECTS = ["Mathematics", "Armenian language", "English", "Physics", "Chemistry", "Biology", "History", "Geography", "Physical education", "Art", "Music"];
const PER_WEEK = [4, 3, 3, 2, 2, 2, 2, 1, 2, 1, 1];
const TEACHERS = [["Petrosyan", "Gor"], ["Barseghyan", "Lilit"], ["Harutyunyan", "Narek"], ["Grigoryan", "Maria"], ["Mkrtchyan", "Tigran"], ["Sargsyan", "Anna"],
  ["Danielyan", "Satenik"], ["Avagyan", "Karen"], ["Hovhannisyan", "Armen"], ["Manukyan", "Lusine"], ["Hakobyan", "Vahe"]];
const GROUPS: [string, number, number][] = [["10-1", 10, 25], ["10-2", 10, 26], ["11-1", 11, 24], ["11-2", 11, 26], ["12-1", 12, 22]];

async function main() {
  await prisma.lesson.deleteMany(); await prisma.requirement.deleteMany(); await prisma.teacherAvailability.deleteMany();
  await prisma.branchTravel.deleteMany(); await prisma.classroom.deleteMany(); await prisma.teacher.deleteMany();
  await prisma.studentGroup.deleteMany(); await prisma.subject.deleteMany(); await prisma.branch.deleteMany();

  const a = await prisma.branch.create({ data: { name: "Main building (A)" } });
  const b = await prisma.branch.create({ data: { name: "Branch B" } });
  await prisma.branchTravel.createMany({ data: [{ fromId: a.id, toId: b.id, minutes: 15 }, { fromId: b.id, toId: a.id, minutes: 15 }] });
  await prisma.classroom.createMany({
    data: [
      ...["A101", "A102", "A103", "A201", "A202", "A203"].map((name) => ({ name, capacity: 30, branchId: a.id })),
      { name: "Gym", capacity: 60, branchId: a.id },
      ...["B101", "B202", "B203", "B204", "B205"].map((name) => ({ name, capacity: 28, branchId: b.id })),
    ],
  });

  const subjects = await Promise.all(SUBJECTS.map((name) => prisma.subject.create({ data: { name } })));
  const teachers = await Promise.all(TEACHERS.map(([lastName, firstName], i) =>
    prisma.teacher.create({ data: { firstName, lastName, subjects: { connect: [{ id: subjects[i].id }] } } })));
  const groups = await Promise.all(GROUPS.map(([name, grade, studentCount]) => prisma.studentGroup.create({ data: { name, grade, studentCount } })));

  await prisma.requirement.createMany({
    data: groups.flatMap((g) => subjects.map((s, i) => ({ groupId: g.id, subjectId: s.id, teacherId: teachers[i].id, perWeek: PER_WEEK[i] }))),
  });
  // the music teacher only works Monday to Wednesday, 08:30-14:00
  await prisma.teacherAvailability.createMany({ data: [1, 2, 3].map((weekday) => ({ teacherId: teachers[10].id, weekday, startMin: 510, endMin: 840 })) });
  console.log("Demo data created. Open Auto-generation and press Generate.");
}

main().finally(() => prisma.$disconnect());
