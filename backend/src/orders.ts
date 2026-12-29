import { Router } from "express";
import type { PrismaClient } from "@prisma/client";
import jwt from "jsonwebtoken";
import nodemailer from "nodemailer";
import rateLimit from "express-rate-limit";
import { z } from "zod";

const text = (min: number, max: number) => z.string().trim().min(min).max(max);
const order = z.object({
  coupon: z.string().max(20).optional(),
  customer: z.object({
    name: text(2, 80), mobile: z.string().regex(/^[6-9]\d{9}$/), email: z.string().email(),
    address: text(8, 300), city: text(2, 60), state: text(2, 60),
    pincode: z.string().regex(/^\d{6}$/), notes: z.string().max(300).optional(),
  }),
  items: z.array(z.object({ productId: z.string(), quantity: z.number().int().min(1).max(20) })).min(1).max(20),
});

const escape = (s: string) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);

export async function sendEmail(to: string, subject: string, body: string) {
  const { SMTP_USER, SMTP_PASS } = process.env;
  if (!SMTP_USER || !SMTP_PASS) return false;
  const mail = nodemailer.createTransport({ service: "gmail", auth: { user: SMTP_USER, pass: SMTP_PASS } });
  await mail.sendMail({ from: `ZAINA by Sara <${SMTP_USER}>`, to, subject, html: `<pre style="font:15px sans-serif">${escape(body)}</pre>` });
  return true;
}

// Uses an approved template with 4 body variables: order ID, customer, items, total
async function sendWhatsApp(values: string[]) {
  const { WHATSAPP_TOKEN, WHATSAPP_PHONE_ID, WHATSAPP_API_VERSION, ADMIN_WHATSAPP } = process.env;
  if (!WHATSAPP_TOKEN || !WHATSAPP_PHONE_ID || !WHATSAPP_API_VERSION || !ADMIN_WHATSAPP) return false;
  const res = await fetch(`https://graph.facebook.com/${WHATSAPP_API_VERSION}/${WHATSAPP_PHONE_ID}/messages`, {
    method: "POST",
    headers: { Authorization: `Bearer ${WHATSAPP_TOKEN}`, "Content-Type": "application/json" },
    signal: AbortSignal.timeout(10000),
    body: JSON.stringify({
      messaging_product: "whatsapp", to: ADMIN_WHATSAPP, type: "template",
      template: { name: "new_order", language: { code: "en" }, components: [{ type: "body", parameters: values.map((v) => ({ type: "text", text: v })) }] },
    }),
  });
  if (!res.ok) throw new Error(await res.text());
  return true; // accepted by WhatsApp, not yet confirmed as delivered
}

export function orders(db: PrismaClient, secret: string) {
  const router = Router();

  router.post("/orders", rateLimit({ windowMs: 15 * 60 * 1000, limit: 10 }), async (req, res) => {
    const body = order.safeParse(req.body);
    if (!body.success) { res.status(400).json({ error: "Check your delivery details" }); return; }
    const { customer, items, coupon } = body.data;

    let userId: string | undefined;
    try { userId = (jwt.verify(req.cookies.token, secret) as { id: string }).id; } catch { /* not logged in */ }
    if (!userId) { res.status(401).json({ error: "Please log in to place your order" }); return; }

    try {
      const saved = await db.$transaction(async (tx) => {
        let total = 0;
        const lines: { productId: string; quantity: number; price: number; name: string; category: string }[] = [];
        for (const item of items) {
          const updated = await tx.product.updateMany({
            where: { id: item.productId, stock: { gte: item.quantity } },
            data: { stock: { decrement: item.quantity } },
          });
          if (!updated.count) throw new Error("STOCK");
          const p = await tx.product.findUniqueOrThrow({ where: { id: item.productId }, include: { category: true } });
          total += Number(p.price) * item.quantity;
          lines.push({ ...item, price: Number(p.price), name: p.name, category: p.category.name });
        }
        if (coupon) {
          const c = await tx.coupon.findFirst({ where: { code: coupon, active: true } });
          if (!c) throw new Error("COUPON");
          total = Math.round(total * (100 - c.percent)) / 100;
        }
        const created = await tx.order.create({
          data: { userId, customer, total, coupon, items: { create: lines.map(({ productId, quantity, price }) => ({ productId, quantity, price })) } },
        });
        return { created, lines, total };
      });

      const id = `ZAINA-${String(saved.created.number).padStart(5, "0")}`;
      const list = saved.lines.map((l) => `${l.name} (${l.category}) x ${l.quantity} @ Rs.${l.price}`);
      const summary = [
        "ZAINA BY SARA - NEW ORDER", `Order ID: #${id}`, "",
        `Customer Name: ${customer.name}`, `Mobile Number: ${customer.mobile}`, `Email: ${customer.email}`,
        `Delivery Address: ${customer.address}, ${customer.city}, ${customer.state} - ${customer.pincode}`, "",
        ...list, `Total Amount: Rs.${saved.total}`,
        `Order Date: ${saved.created.createdAt.toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })}`,
        `Additional Instructions: ${customer.notes || "None"}`,
      ].join("\n");

      const results = await Promise.allSettled([
        process.env.ADMIN_EMAIL ? sendEmail(process.env.ADMIN_EMAIL, `New order #${id}`, summary) : Promise.resolve(false),
        sendEmail(customer.email, `Your ZAINA order #${id}`, summary.replace("NEW ORDER", "ORDER RECEIVED")),
        sendWhatsApp([id, `${customer.name}, ${customer.mobile}`, list.join("; "), `Rs.${saved.total}`].map((v) => v.replace(/\s+/g, " "))),
      ]);
      results.forEach((r) => r.status === "rejected" && console.error(r.reason));
      const sent = results.map((r) => r.status === "fulfilled" && r.value);

      const number = process.env.ADMIN_WHATSAPP;
      res.status(201).json({
        id, orderId: saved.created.id, emailed: sent[1],
        whatsappLink: !sent[2] && number ? `https://wa.me/${number}?text=${encodeURIComponent(summary)}` : null,
      });
    } catch (e) {
      if ((e as Error).message === "COUPON") { res.status(409).json({ error: "That coupon is no longer valid" }); return; }
      if ((e as Error).message === "STOCK") { res.status(409).json({ error: "An item no longer has enough stock. Check your cart." }); return; }
      console.error(e);
      res.status(500).json({ error: "Could not place the order. Try again." });
    }
  });
  async function currentUser(token: string) {
    try {
      const { id } = jwt.verify(token, secret) as { id: string };
      return await db.user.findUnique({ where: { id } });
    } catch { return null; }
  }
  const include = { items: { include: { product: { select: { name: true, images: true } } } } };
  const orderBy = { createdAt: "desc" } as const;

  router.get("/my-orders", async (req, res) => {
    const user = await currentUser(req.cookies.token);
    if (!user) { res.status(401).json({ error: "Please log in to see your orders" }); return; }
    res.json(await db.order.findMany({ where: { userId: user.id }, include, orderBy }));
  });

  router.get("/admin/orders", async (req, res) => {
    const user = await currentUser(req.cookies.token);
    if (!user || user.role === "CUSTOMER") { res.status(403).json({ error: "Admins only" }); return; }
    res.json(await db.order.findMany({ include, orderBy }));
  });

  router.put("/admin/orders/:id", async (req, res) => {
    const user = await currentUser(req.cookies.token);
    if (!user || user.role === "CUSTOMER") { res.status(403).json({ error: "Admins only" }); return; }
    const body = z.object({ status: z.enum(["PENDING", "CONFIRMED", "PROCESSING", "SHIPPED", "DELIVERED", "CANCELLED"]) }).safeParse(req.body);
    if (!body.success) { res.status(400).json({ error: "Invalid status" }); return; }
    try {
      await db.$transaction(async (tx) => {
        const changed = await tx.order.updateMany({
          where: { id: req.params.id, status: { notIn: ["CANCELLED", "DELIVERED"] } },
          data: { status: body.data.status },
        });
        if (!changed.count || body.data.status !== "CANCELLED") return;
        const items = await tx.orderItem.findMany({ where: { orderId: req.params.id } });
        for (const i of items) await tx.product.update({ where: { id: i.productId }, data: { stock: { increment: i.quantity } } });
      });
      db.order.findUnique({ where: { id: req.params.id } }).then((o) => o && sendEmail((o.customer as { email: string }).email, `ZAINA order #${o.number}: ${o.status}`, `Your order is now ${o.status}.\nTotal: Rs.${o.total}`)).catch(console.error);
      res.status(204).end();
    } catch (e) {
      console.error(e);
      res.status(500).json({ error: "Could not update the order" });
    }
  });
  return router;
}
