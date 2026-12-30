import { Router, type Request, type Response, type NextFunction } from "express";
import type { PrismaClient } from "@prisma/client";
import jwt from "jsonwebtoken";
import { z } from "zod";

const category = z.object({ name: z.string().trim().min(2).max(60) });
const product = z.object({
  name: z.string().trim().min(2).max(120),
  description: z.string().trim().min(5).max(2000),
  price: z.coerce.number().positive().max(9999999),
  stock: z.coerce.number().int().min(0),
  categoryId: z.string().min(1),
  images: z.array(z.string().max(600000)).max(8),
});

export function catalog(db: PrismaClient, secret: string) {
  const router = Router();

  // role is read from the database on every admin request
  async function admin(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = jwt.verify(req.cookies.token, secret) as { id: string };
      const user = await db.user.findUnique({ where: { id } });
      if (!user || user.role === "CUSTOMER") { res.status(403).json({ error: "Admins only" }); return; }
      next();
    } catch {
      res.status(401).json({ error: "Please log in" });
    }
  }

  const handle = (fn: (req: Request, res: Response) => Promise<unknown>) => async (req: Request, res: Response) => {
    try {
      await fn(req, res);
    } catch (e) {
      if (e instanceof z.ZodError) { res.status(400).json({ error: "Check the form details" }); return; }
      console.error(e);
      res.status(409).json({ error: "Could not save. The item may be a duplicate or still in use." });
    }
  };

  router.get("/categories", handle(async (_req, res) => res.json(await db.category.findMany({ orderBy: { name: "asc" } }))));
  router.get("/products", handle(async (_req, res) =>
    res.json(await db.product.findMany({ include: { category: true }, orderBy: { createdAt: "desc" } }))));

  router.post("/categories", admin, handle(async (req, res) => {
    const { name } = category.parse(req.body);
    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    res.status(201).json(await db.category.create({ data: { name, slug } }));
  }));
  router.delete("/categories/:id", admin, handle(async (req, res) => {
    await db.category.delete({ where: { id: req.params.id } });
    res.status(204).end();
  }));
  router.post("/products", admin, handle(async (req, res) =>
    res.status(201).json(await db.product.create({ data: product.parse(req.body) }))));
  router.put("/products/:id", admin, handle(async (req, res) =>
    res.json(await db.product.update({ where: { id: req.params.id }, data: product.parse(req.body) }))));
  router.delete("/products/:id", admin, handle(async (req, res) => {
    await db.product.delete({ where: { id: req.params.id } });
    res.status(204).end();
  }));
  router.get("/site-images/:key", handle(async (req, res) => res.json(await db.siteImage.findUnique({ where: { key: req.params.key } }))));
  router.put("/site-images/:key", admin, handle(async (req, res) => {
    const key = z.enum(["hero", "banner", "story"]).parse(req.params.key);
    const { data } = z.object({ data: z.string().startsWith("data:image/").max(900000) }).parse(req.body);
    res.json(await db.siteImage.upsert({ where: { key }, update: { data }, create: { key, data } }));
  }));
  return router;
}
