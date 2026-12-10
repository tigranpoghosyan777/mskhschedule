import { PrismaClient } from "@prisma/client";

// one client for the whole server process (also survives hot reloads in development)
const g = globalThis as unknown as { prisma?: PrismaClient };
export const prisma = g.prisma ?? new PrismaClient();
if (process.env.NODE_ENV !== "production") g.prisma = prisma;
