import { Router } from "express";
import type { PrismaClient } from "@prisma/client";
import jwt from "jsonwebtoken";
import { z } from "zod";

export function more(db: PrismaClient, secret: string) {
  const router = Router();
  async function who(token?: string) {
    try { return await db.user.findUnique({ where: { id: (jwt.verify(token ?? "", secret) as { id: string }).id } }); }
    catch { return null; }
  }
  const isAdmin = async (token?: string) => { const u = await who(token); return !!u && u.role !== "CUSTOMER"; };

  router.get("/coupons", async (_req, res) => { res.json(await db.coupon.findMany({ where: { active: true } })); });
  router.post("/coupons", async (req, res) => {
    const body = z.object({ code: z.string().trim().min(3).max(20).toUpperCase(), percent: z.coerce.number().int().min(1).max(90) }).safeParse(req.body);
    if (!(await isAdmin(req.cookies.token))) { res.status(403).json({ error: "Admins only" }); return; }
    if (!body.success) { res.status(400).json({ error: "Code (3+ letters) and percent 1-90" }); return; }
    await db.coupon.upsert({ where: { code: body.data.code }, update: { percent: body.data.percent, active: true }, create: body.data });
    res.json({ ok: true });
  });
  router.delete("/coupons/:code", async (req, res) => {
    if (!(await isAdmin(req.cookies.token))) { res.status(403).json({ error: "Admins only" }); return; }
    await db.coupon.updateMany({ where: { code: String(req.params.code) }, data: { active: false } });
    res.json({ ok: true });
  });

  router.get("/reviews/:productId", async (req, res) => {
    res.json(await db.review.findMany({ where: { productId: String(req.params.productId) }, orderBy: { createdAt: "desc" }, take: 30 }));
  });
  // Only customers who ordered the saree can review it
  router.post("/reviews", async (req, res) => {
    const user = await who(req.cookies.token);
    if (!user) { res.status(401).json({ error: "Please log in to review" }); return; }
    const body = z.object({ productId: z.string(), rating: z.coerce.number().int().min(1).max(5), text: z.string().trim().min(3).max(500) }).safeParse(req.body);
    if (!body.success) { res.status(400).json({ error: "Write at least 3 characters" }); return; }
    const { productId, rating, text } = body.data;
    const bought = await db.orderItem.findFirst({ where: { productId, order: { userId: user.id, status: { not: "CANCELLED" } } } });
    if (!bought) { res.status(403).json({ error: "You can review after ordering this saree" }); return; }
    await db.review.upsert({ where: { userId_productId: { userId: user.id, productId } }, update: { rating, text }, create: { userId: user.id, name: user.name, productId, rating, text } });
    res.json({ ok: true });
  });

  router.post("/admin/summary", async (req, res) => {
    if (!(await isAdmin(req.cookies.token))) { res.status(403).json({ error: "Admins only" }); return; }
    const key = process.env.GEMINI_API_KEY;
    if (!key) { res.status(503).json({ error: "Add GEMINI_API_KEY in backend/.env for AI summary" }); return; }
    try {
      // Product totals only: no customer names or emails are sent
      const { views, carts, sold, visitors, orderCount } = req.body ?? {};
      const model = process.env.GEMINI_MODEL || "gemini-3.8-flash";
      const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
        method: "POST",
        headers: { "x-goog-api-key": key, "content-type": "application/json" },
        body: JSON.stringify({ contents: [{ parts: [{ text: `Summarise this saree shop data in 4 short lines with 2 suggestions. Use only these numbers: ${JSON.stringify({ visitors, orderCount, views, carts, sold })}` }] }] }),
      });
      if (!r.ok) throw new Error(await r.text());
      const data = (await r.json()) as { candidates?: { content?: { parts?: { text?: string }[] } }[] };
      const text = data.candidates?.[0]?.content?.parts?.map((p) => p.text ?? "").join("");
      if (!text) throw new Error("Empty reply from Gemini");
      res.json({ text });
    } catch (e) { console.error(e); res.status(502).json({ error: "AI summary failed" }); }
  });
  return router;
}
