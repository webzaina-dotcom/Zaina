import { Router } from "express";
import type { PrismaClient } from "@prisma/client";
import { createHmac, timingSafeEqual } from "node:crypto";
import jwt from "jsonwebtoken";
import rateLimit from "express-rate-limit";
import { z } from "zod";
import { sendEmail } from "./orders.js";

export function extra(db: PrismaClient, secret: string) {
  const router = Router();
  async function who(token?: string) {
    try {
      const { id } = jwt.verify(token ?? "", secret) as { id: string };
      return await db.user.findUnique({ where: { id }, select: { id: true, role: true } });
    } catch { return null; }
  }
  const track = z.object({ type: z.enum(["VISIT", "VIEW", "CART"]), visitor: z.string().min(8).max(64), productId: z.string().max(40).optional() });
  router.post("/track", rateLimit({ windowMs: 60_000, limit: 60 }), async (req, res) => {
    try {
      const body = track.parse(req.body);
      const user = await who(req.cookies.token);
      if (!user || user.role === "CUSTOMER") await db.event.create({ data: { ...body, userId: user?.id } });
    } catch (e) { console.error(e); }
    res.status(204).end();
  });

  router.get("/admin/stats", async (req, res) => {
    const user = await who(req.cookies.token);
    if (!user || user.role === "CUSTOMER") { res.status(403).json({ error: "Admins only" }); return; }
    try {
      const top = (type: string) => db.event.groupBy({ by: ["productId"], where: { type, productId: { not: null } }, _count: { productId: true }, orderBy: { _count: { productId: "desc" } }, take: 5 });
      const [visitors, loggedIn, views, carts, sold, logins, orders, names] = await Promise.all([
        db.event.findMany({ where: { type: "VISIT" }, distinct: ["visitor"], select: { visitor: true } }),
        db.event.findMany({ where: { type: "LOGIN" }, distinct: ["userId"], select: { userId: true } }),
        top("VIEW"), top("CART"),
        db.orderItem.groupBy({ by: ["productId"], where: { order: { status: { not: "CANCELLED" } } }, _sum: { quantity: true }, orderBy: { _sum: { quantity: "desc" } }, take: 5 }),
        db.event.findMany({ where: { type: "LOGIN" }, orderBy: { createdAt: "desc" }, take: 10 }),
        db.order.findMany({ orderBy: { createdAt: "desc" }, take: 10, select: { number: true, total: true, paid: true, status: true } }),
        db.product.findMany({ select: { id: true, name: true } }),
      ]);
      const users = await db.user.findMany({ where: { id: { in: logins.map((l) => l.userId!) } }, select: { id: true, name: true, email: true } });
      const name = (id: string | null) => names.find((p) => p.id === id)?.name ?? "Removed product";
      const day = (d: Date) => new Date(d.getTime() + 19800000).toISOString().slice(0, 10);
      const since = new Date(Date.now() - 14 * 864e5);
      const [events, placed] = await Promise.all([
        db.event.findMany({ where: { createdAt: { gte: since } }, select: { type: true, visitor: true, createdAt: true } }),
        db.order.findMany({ where: { createdAt: { gte: since }, status: { not: "CANCELLED" } }, select: { createdAt: true } }),
      ]);
      const daily = Array.from({ length: 14 }, (_, i) => {
        const date = day(new Date(Date.now() - (13 - i) * 864e5));
        const today = events.filter((e) => day(e.createdAt) === date);
        return { date, visitors: new Set(today.filter((e) => e.type === "VISIT").map((e) => e.visitor)).size,
          views: today.filter((e) => e.type === "VIEW").length, logins: today.filter((e) => e.type === "LOGIN").length,
          orders: placed.filter((o) => day(o.createdAt) === date).length };
      });
      const [customers, activity] = await Promise.all([
        db.user.findMany({ where: { role: "CUSTOMER" }, orderBy: { createdAt: "desc" }, take: 200, select: { id: true, name: true, email: true, mobile: true, address: true, createdAt: true, orders: { select: { total: true, status: true } } } }),
        db.event.findMany({ where: { userId: { not: null } }, orderBy: { createdAt: "desc" }, take: 5000, select: { userId: true, type: true, productId: true, createdAt: true } }),
      ]);
      const people = customers.map(({ id, orders: bought, ...u }) => {
        const mine = activity.filter((e) => e.userId === id);
        const count = (type: string) => mine.filter((e) => e.type === type).length;
        const live = bought.filter((o) => o.status !== "CANCELLED");
        return { ...u, id, lastSeen: mine[0]?.createdAt ?? null, logins: count("LOGIN"), views: count("VIEW"), carts: count("CART"),
          orders: live.length, spent: live.reduce((sum, o) => sum + Number(o.total), 0),
          viewed: [...new Set(mine.filter((e) => e.type === "VIEW").map((e) => name(e.productId)))].slice(0, 5) };
      });
      res.json({
        people,
        daily,
        visitors: visitors.length, loggedIn: loggedIn.length, orderCount: await db.order.count(),
        views: views.map((v) => [name(v.productId), v._count.productId]),
        carts: carts.map((v) => [name(v.productId), v._count.productId]),
        sold: sold.map((v) => [name(v.productId), v._sum.quantity]),
        logins: logins.map((l) => { const u = users.find((x) => x.id === l.userId); return [`${u?.name} (${u?.email})`, l.createdAt]; }),
        orders,
      });
    } catch (e) { console.error(e); res.status(500).json({ error: "Could not load stats" }); }
  });

  router.post("/contact", rateLimit({ windowMs: 15 * 60_000, limit: 5 }), async (req, res) => {
    const body = z.object({ name: z.string().min(2).max(80), email: z.string().email(), subject: z.string().min(3).max(120), message: z.string().min(10).max(2000) }).safeParse(req.body);
    if (!body.success) { res.status(400).json({ error: "Check the form details" }); return; }
    const { name, email, subject, message } = body.data;
    try {
      const sent = process.env.ADMIN_EMAIL && (await sendEmail(process.env.ADMIN_EMAIL, `Website enquiry: ${subject}`, `${name} <${email}>\n\n${message}`));
      if (sent) res.json({ ok: true }); else res.status(503).json({ error: "Email is not set up yet" });
    } catch (e) { console.error(e); res.status(502).json({ error: "Could not send. Try again." }); }
  });

  const fields = { name: true, email: true, mobile: true, address: true, photo: true } as const;
  router.get("/profile", async (req, res) => {
    const user = await who(req.cookies.token);
    res.json(user ? await db.user.findUnique({ where: { id: user.id }, select: fields }) : null);
  });
  router.put("/profile", async (req, res) => {
    const user = await who(req.cookies.token);
    const body = z.object({ name: z.string().trim().min(2).max(80), mobile: z.string().max(10), address: z.string().max(300), photo: z.string().max(300000) }).safeParse(req.body);
    if (!user || !body.success) { res.status(400).json({ error: "Check the form details" }); return; }
    await db.user.update({ where: { id: user.id }, data: body.data });
    res.json({ ok: true });
  });

  // Razorpay calls this even if the customer closes the browser
  router.post("/pay/webhook", async (req, res) => {
    const secretKey = process.env.RAZORPAY_WEBHOOK_SECRET;
    const given = Buffer.from(String(req.headers["x-razorpay-signature"] ?? ""));
    const expected = Buffer.from(createHmac("sha256", secretKey ?? "").update((req as { raw?: Buffer }).raw ?? "").digest("hex"));
    if (!secretKey || given.length !== expected.length || !timingSafeEqual(given, expected)) { res.status(400).end(); return; }
    const payment = req.body?.payload?.payment?.entity;
    if (req.body?.event === "payment.captured" && payment?.order_id)
      await db.order.updateMany({ where: { paymentOrderId: payment.order_id, paid: false }, data: { paid: true, paymentId: payment.id, status: "CONFIRMED" } });
    res.json({ ok: true });
  });

  // Returns the signed-in customer's own unpaid order, or nothing
  async function ownOrder(token: string, id: unknown) {
    const user = await who(token);
    return user ? db.order.findFirst({ where: { id: String(id), userId: user.id, paid: false, status: { not: "CANCELLED" } } }) : null;
  }
  router.post("/pay/create", async (req, res) => {
    const { RAZORPAY_KEY_ID: key, RAZORPAY_KEY_SECRET: keySecret } = process.env;
    if (!key || !keySecret) { res.status(503).json({ error: "Online payment is not set up yet" }); return; }
    try {
      const order = await ownOrder(req.cookies.token, req.body?.orderId);
      if (!order) { res.status(404).json({ error: "Order not found" }); return; }
      const r = await fetch("https://api.razorpay.com/v1/orders", {
        method: "POST",
        headers: { Authorization: `Basic ${Buffer.from(`${key}:${keySecret}`).toString("base64")}`, "Content-Type": "application/json" },
        body: JSON.stringify({ amount: Math.round(Number(order.total) * 100), currency: "INR", receipt: order.id }),
      });
      if (!r.ok) throw new Error(await r.text());
      const rz = (await r.json()) as { id: string; amount: number };
      await db.order.update({ where: { id: order.id }, data: { paymentOrderId: rz.id } });
      res.json({ key, order_id: rz.id, amount: rz.amount });
    } catch (e) { console.error(e); res.status(502).json({ error: "Could not start the payment" }); }
  });
  router.post("/pay/verify", async (req, res) => {
    try {
      const order = await ownOrder(req.cookies.token, req.body?.orderId);
      const paymentId = String(req.body?.razorpay_payment_id);
      const expected = Buffer.from(createHmac("sha256", process.env.RAZORPAY_KEY_SECRET!).update(`${order?.paymentOrderId}|${paymentId}`).digest("hex"));
      const given = Buffer.from(String(req.body?.razorpay_signature));
      if (!order?.paymentOrderId || given.length !== expected.length || !timingSafeEqual(given, expected)) { res.status(400).json({ error: "Payment could not be verified" }); return; }
      await db.order.update({ where: { id: order.id }, data: { paid: true, paymentId, status: "CONFIRMED" } });
      if (process.env.ADMIN_EMAIL) sendEmail(process.env.ADMIN_EMAIL, `Payment received: order #${order.number}`, `Amount: Rs.${order.total}\nPayment ID: ${paymentId}`).catch(console.error);
      res.json({ ok: true });
    } catch (e) { console.error(e); res.status(500).json({ error: "Payment could not be verified" }); }
  });
  return router;
}
