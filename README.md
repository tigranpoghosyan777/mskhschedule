# MSKHSchedule (Next.js)

School timetable management: data pages, weekly timetable, conflict detection, time suggestions and automatic generation.
Interface in Armenian (default), English and Russian. One Next.js app: the pages and the API live in the same project,
so there is only one thing to run and to deploy.

## Run on your computer
1. Install Node.js (LTS, version 18.18 or newer) from nodejs.org.
2. You need a PostgreSQL database. Easiest: create a free one at neon.tech (nothing to install) and copy its connection string.
   Or use a local PostgreSQL: `postgresql://postgres:PASSWORD@localhost:5432/mskhschedule`.
3. In this folder:
   ```
   copy .env.example .env        (Mac/Linux: cp .env.example .env)
   notepad .env                  put your connection string into DATABASE_URL
   npm install
   npx prisma db push            creates the tables
   npm run seed                  optional: demo data (REPLACES everything in the database)
   npm run dev
   ```
4. Open http://localhost:3000

If you used the older two-folder version with the same database, you can keep using that database: `npx prisma db push` only adds what is missing.

## Put it online (Vercel + Neon, free)
1. Create a Neon database (neon.tech). Copy the normal connection string (not the "pooled" one). It ends with `?sslmode=require`.
2. On your computer put that string into `.env` and run once: `npx prisma db push` (and `npm run seed` for demo data).
   This creates the tables in the online database.
3. Upload this folder to a GitHub repository.
4. On vercel.com: Add New, Project, import the repository. Under Environment Variables add `DATABASE_URL` with the same string. Deploy.
5. Vercel gives you a link. Open it.

## Any other server (VPS, school server)
Needs Node.js 18.18+ and the database string:
```
npm install
npx prisma db push
npm run build
DATABASE_URL="postgresql://..." npm start        (port 3000, change with PORT=8080)
```
Keep it running with pm2 or a systemd service, and put nginx or Caddy in front for https.

## Important before it is public
There is no login yet: anyone who has the link can change the data. Keep the link private or add login first.

## Using it
The (i) button at the top right opens the guide. Short version: add branches, classrooms, subjects, teachers and groups; open
Auto-generation, add the curriculum requirements (lessons per week per group and subject), press Generate, then Apply.

## Commands
- `npm run dev` development server
- `npm run build` / `npm start` production
- `npx prisma db push` create or update the tables
- `npm run seed` demo data

## Where things are
- `src/app` pages and API routes (`src/app/api`)
- `src/components` screens and windows
- `src/server` database access and the scheduling rules (conflicts, suggestions, generation)
- `src/lib` shared helpers, translations loader, menu sections
- `src/locales` hy.json, en.json, ru.json
- `prisma/schema.prisma` database tables, `prisma/seed.ts` demo data
- The bell schedule (periods) is `PERIODS` in `src/server/generate-rules.ts` and `src/lib/time.ts`
- Hero photo: `public/hero.jpg` (replace with your own)
