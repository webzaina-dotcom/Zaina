import "dotenv/config";
import express, { type Response } from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import rateLimit from "express-rate-limit";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { z } from "zod";
import { PrismaClient } from "@prisma/client";
import { catalog } from "./catalog.js";
import { extra } from "./extra.js";
import { more } from "./more.js";
import { orders } from "./orders.js";

const secret = process.env.JWT_SECRET;
if (!secret || secret.length < 32) throw new Error("JWT_SECRET needs 32+ characters in .env");

const db = new PrismaClient();
const app = express();
app.set("trust proxy", 1); // Vercel runs the app behind a proxy
app.use(helmet(), cors({ origin: process.env.CLIENT_URL, credentials: true }), express.json({ limit: "1mb", verify: (req, _res, buf) => { (req as { raw?: Buffer }).raw = buf; } }), cookieParser());
const limiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 20 });

const credentials = z.object({ email: z.string().email().toLowerCase(), password: z.string().min(8).max(72) });
const registration = credentials.extend({ name: z.string().trim().min(2), mobile: z.string().regex(/^[6-9]\d{9}$/) });

function signIn(res: Response, id: string) {
  res.cookie("token", jwt.sign({ id }, secret!, { expiresIn: "7d" }), {
    httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", maxAge: 7 * 864e5,
  });
}

app.use("/api", catalog(db, secret));
app.use("/api", orders(db, secret));
app.use("/api", extra(db, secret));
app.use("/api", more(db, secret));
app.get("/api/health", (_req, res) => { res.json({ ok: true }); });

app.post("/api/auth/register", limiter, async (req, res) => {
  const body = registration.safeParse(req.body);
  if (!body.success) { res.status(400).json({ error: "Check the form details" }); return; }
  const { password, ...data } = body.data;
  try {
    const user = await db.user.create({ data: { ...data, passwordHash: await bcrypt.hash(password, 12) } });
    signIn(res, user.id);
    res.status(201).json({ id: user.id, name: user.name });
  } catch {
    res.status(409).json({ error: "Could not register. The email may already be in use." });
  }
});

app.post("/api/auth/login", limiter, async (req, res) => {
  const body = credentials.safeParse(req.body);
  if (!body.success) { res.status(400).json({ error: "Enter a valid email and password" }); return; }
  try {
    const user = await db.user.findUnique({ where: { email: body.data.email } });
    if (!user?.passwordHash || !(await bcrypt.compare(body.data.password, user.passwordHash))) {
      res.status(401).json({ error: "Wrong email or password" }); return;
    }
    signIn(res, user.id);
    if (user.role === "CUSTOMER") await db.event.create({ data: { type: "LOGIN", visitor: user.id, userId: user.id } }).catch(console.error);
    res.json({ id: user.id, name: user.name });
  } catch {
    res.status(500).json({ error: "Login failed. Try again." });
  }
});

app.get("/api/auth/me", async (req, res) => {
  try {
    const { id } = jwt.verify(req.cookies.token, secret!) as { id: string };
    const user = await db.user.findUnique({ where: { id }, select: { id: true, name: true, email: true, role: true } });
    res.json(user);
  } catch {
    res.json(null);
  }
});

app.post("/api/auth/logout", (_req, res) => { res.clearCookie("token").status(204).end(); });

const port = Number(process.env.PORT ?? 4000);
app.listen(port, () => console.log(`API on http://localhost:${port}`));
