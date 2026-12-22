import "dotenv/config";
import { PrismaClient } from "@prisma/client";

const db = new PrismaClient();
const samples = [
  ["Kanchipuram Silk", "Meenakshi Temple Border Silk", 7999],
  ["Banarasi Sarees", "Kashi Zari Brocade", 5999],
  ["Soft Silk Sarees", "Mayil Emerald Soft Silk", 4499],
  ["Designer Sarees", "Gulabi Bloom Designer Drape", 6499],
  ["Bridal Sarees", "Kalyani Heirloom Bridal Silk", 8999],
] as const;

for (const [category, name, price] of samples) {
  const slug = category.toLowerCase().replace(/ /g, "-");
  const c = await db.category.upsert({ where: { name: category }, update: {}, create: { name: category, slug } });
  if (!(await db.product.findFirst({ where: { name } })))
    await db.product.create({ data: { name, price, stock: 5, images: [], categoryId: c.id, description: `Sample listing for ${name}. Edit the details in admin.` } });
}
const all = await db.product.findMany({ orderBy: { createdAt: "asc" } });
for (const [i, p] of all.entries())
  if (!p.images.length) await db.product.update({ where: { id: p.id }, data: { images: [`/assets/img/p${(i % 8) + 1}.jpg`] } });
await db.$disconnect();
