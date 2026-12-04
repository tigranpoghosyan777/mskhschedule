# MSKHSchedule — Steps 1 to 4

Web platform for school schedule management. Interface language: Armenian (default), English, Russian.

## Included
Step 1 — foundation
- PostgreSQL schema (Prisma): branches, travel times, classrooms, subjects, teachers, teacher availability, groups, lessons
- Express API and React + TypeScript + Ant Design app
- Language system (hy / en / ru) with a switcher in the header; the choice is remembered

Step 2 — core data management
- Pages for Teachers, Subjects, Branches, Classrooms and Groups (add, edit, delete)
- Menu bar for switching between pages
- One reusable page component (frontend/src/pages/CrudPage.tsx) configured in frontend/src/pages.ts
- Clear messages for duplicate entries and for deleting records that are in use

Step 3 — teachers in detail
- Each teacher has a list of subjects they teach
- "Availability" button per teacher: days and hours when the teacher can teach (empty = available any time)

Step 4 — weekly schedule
- Schedule page (default): add, edit and delete lessons (group, subject, teacher, classroom, day, time)
- Weekly board viewed by group, by teacher or by classroom; the "+" in a day column adds a lesson to that day
- Conflict checking is NOT included yet (planned next): the same teacher, group or room can currently be double-booked

## Run
1. Create a PostgreSQL database named `mskhschedule`.
2. Backend:
   cd backend
   cp .env.example .env        (set DATABASE_URL)
   npm install
   npx prisma migrate dev --name init
   npm run dev                 -> http://localhost:4000
3. Frontend (new terminal):
   cd frontend
   npm install                 (new package in step 3: dayjs)
   npm run dev                 -> http://localhost:5173

## Translations
All interface text is in frontend/src/locales/hy.json, en.json, ru.json (same keys in each).

Database: no new migration is needed after step 2 (the schema already had lessons and availability).

## Next steps
Conflict detection (teachers, groups, classrooms, availability, travel between branches), then automatic suggestions.
