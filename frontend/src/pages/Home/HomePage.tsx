import { useSiteImage } from "../../components/SiteImage";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Gem, Gift, ShieldCheck, ShoppingBag, Truck } from "lucide-react";
import { motion } from "motion/react";
import { Shell, Photo } from "../../components/Shop";
import { AdminTools, CollectionTools } from "../../components/AdminTools";
import { useProducts, inr } from "../../services/store";
import { api } from "../../services/api";
import { categories, img } from "../../config/site";

const perks = [[Gem, "Premium Quality"], [Gift, "Elegant Designs"], [ShieldCheck, "Secure Shopping"], [Truck, "Careful Delivery"]] as const;
const reveal = { initial: { opacity: 0, y: 40 }, whileInView: { opacity: 1, y: 0 }, viewport: { once: true, amount: 0.1 }, transition: { duration: 0.8 } };
const Title = ({ text, sub }: { text: string; sub: string }) => (
  <div className="mb-10 text-center">
    <h2 className="flex items-center justify-center gap-4 text-3xl text-navy md:text-4xl"><span className="h-px w-10 bg-gold md:w-24" />{text}<span className="h-px w-10 bg-gold md:w-24" /></h2>
    <p className="mt-2 text-sm">{sub}</p>
  </div>
);

export default function HomePage() {
  const [hero, heroButton] = useSiteImage("hero");
  const { products } = useProducts();
  const [names, setNames] = useState<string[]>([]);
  useEffect(() => { api<{ name: string }[]>("/categories").then((c) => setNames(c.map((x) => x.name))).catch(() => {}); }, []);
  // Admin categories, newest product photo as cover. Defaults show while there are none.
  const cards = (names.length ? names : categories.map((c) => c.name)).map((name, i) => ({
    name, image: products?.find((p) => p.category.name === name)?.images[0] ?? categories[i % categories.length].image,
  }));

  return (
    <Shell full>
      <section className="relative grid bg-linear-to-r from-[#fbf1df] to-[#efd9b4] md:min-h-[560px] md:grid-cols-2">
        <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.9 }} className="flex flex-col items-start justify-center gap-5 px-6 py-14 md:pl-[max(2rem,calc((100vw-80rem)/2+2rem))]">
          <p className="text-xs font-semibold tracking-[0.3em] text-[#7c1f3d]">WELCOME TO ZAINA BY SARA</p>
          <h1 className="text-5xl leading-tight text-navy lg:text-7xl">Elegance Woven<br />in <em className="text-[#7c1f3d]">Every</em> Thread</h1>
          <p className="max-w-md">Discover timeless beauty with sarees chosen for every occasion.</p>
          <div className="flex flex-wrap gap-3">
            <Link to="/collections" className="btn">Explore Collections <ArrowRight size={18} /></Link>
            <Link to="/products" className="inline-flex items-center gap-2 rounded-full border border-[#7c1f3d] px-8 py-4 text-sm transition hover:bg-white">Shop Now <ShoppingBag size={18} /></Link>
          </div>
        </motion.div>
        <div className="relative">{heroButton}<div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-linear-to-b from-[#f5e5ca] to-transparent md:inset-y-0 md:right-auto md:h-auto md:w-2/5 md:bg-linear-to-r md:via-[#f5e5ca]/60" /><img src={hero} alt="Model wearing a silk saree" className="h-full max-h-[640px] w-full object-cover" /></div>
        <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-linear-to-t from-ivory to-transparent" />
      </section>

      <motion.section {...reveal} className="mx-auto max-w-7xl px-4 py-16 md:px-8">
        <Title text="Our Collections" sub="Explore our exquisite collections" />
        <div className="grid grid-cols-2 gap-4 md:gap-6 lg:grid-cols-4">
          {cards.map((c) => (
            <div key={c.name}><Link to={`/collections?category=${encodeURIComponent(c.name)}`} className="card group relative block aspect-[4/5] overflow-hidden rounded-2xl text-white shadow-lg">
              <img src={c.image} alt={c.name} loading="lazy" className="size-full object-cover transition-transform duration-700 group-hover:scale-110" />
              <div className="absolute inset-0 bg-linear-to-t from-black/75 via-transparent to-transparent" />
              <div className="absolute inset-x-4 bottom-4 flex items-end justify-between gap-2"><h3 className="font-head text-lg md:text-2xl">{c.name}</h3><ArrowRight className="shrink-0 rounded-full border border-white p-1" size={30} /></div>
            </Link><CollectionTools name={c.name} /></div>
          ))}
        </div>
        <CollectionTools />
      </motion.section>

      <motion.section {...reveal} className="mx-auto max-w-7xl px-4 pb-16 md:px-8">
        <Title text="New Arrivals" sub="Be the first to own our latest designs" />
        {!products?.length ? <p className="text-center">New sarees are coming soon.</p> : (
          <div className="grid grid-cols-2 gap-4 md:gap-6 lg:grid-cols-4">
            {products.slice(0, 4).map((p) => (
              <div key={p.id} className="card overflow-hidden rounded-t-[10rem] rounded-b-2xl border border-gold bg-white p-2 shadow-lg"><Link to={`/products/${p.id}`} className="group block text-center">
                <div className="overflow-hidden rounded-t-[10rem] rounded-b-xl"><Photo product={p} /></div>
                <h3 className="mt-3 text-sm font-medium">{p.name}</h3>
                <p className="mb-2 font-semibold text-[#7c1f3d]">{inr(Number(p.price))}</p>
              </Link><AdminTools product={p} /></div>
            ))}
          </div>
        )}
        <div className="mt-6"><AdminTools /></div>
      </motion.section>

      <section className="bg-navy text-white"><div className="mx-auto grid max-w-7xl grid-cols-2 gap-6 px-4 py-8 md:grid-cols-4">
        {perks.map(([Icon, label]) => <p key={label} className="flex items-center justify-center gap-3 text-sm"><Icon className="text-[#f0c36a]" />{label}</p>)}
      </div></section>
    </Shell>
  );
}
