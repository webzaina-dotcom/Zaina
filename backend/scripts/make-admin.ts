import "dotenv/config";
import { PrismaClient } from "@prisma/client";

const db = new PrismaClient();
const email = process.argv[2]?.toLowerCase();
if (!email) throw new Error("Usage: npx tsx scripts/make-admin.ts you@example.com");
await db.user.update({ where: { email }, data: { role: "ADMIN" } });
console.log(`${email} is now an admin`);
await db.$disconnect();
