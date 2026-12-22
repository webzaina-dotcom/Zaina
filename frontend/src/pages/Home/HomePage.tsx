import { useRef, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Crown, Gem, Gift, Headphones, Quote, ShieldCheck, Sparkles, Truck } from "lucide-react";
import { motion, useScroll, useTransform } from "motion/react";
import { Shell } from "../../components/Shop";
import { categories, contact, img } from "../../config/site";

const perks = [[Truck, "Free Shipping", "Above ₹999"], [ShieldCheck, "Secure Payments", "100% Safe"], [Gift, "Easy Returns", "Within 7 Days"], [Headphones, "Support", "Always here"]] as const;
const words = ["Kanchipuram Silk", "Banarasi Zari", "Bridal Edit", "Soft Silk", "Festive Drapes", "Handpicked Weaves"];

function Section({ title, sub, tone = "", dark, children }: { title: string; sub: string; tone?: string; dark?: boolean; children: ReactNode }) {
  return (
    <section className={tone}>
      <div className="zari" />
      <motion.div initial={{ opacity: 0, y: 50 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.15 }} transition={{ duration: 0.9 }} className="mx-auto max-w-6xl px-5 py-20 md:py-28">
        <h2 className={`text-center text-4xl md:text-5xl ${dark ? "text-[#f0c36a]" : "text-[#06172e]"}`}>{title}</h2>
        <div className="my-4 flex items-center justify-center gap-3 text-[#c69a42]"><span className="h-px w-20 bg-current" /><Gem size={18} /><span className="h-px w-20 bg-current" /></div>
        <p className={`mb-12 text-center ${dark ? "text-white" : ""}`}>{sub}</p>
        {children}
      </motion.div>
    </section>
  );
}

function Cards({ items }: { items: { name: string; image: string; note: string }[] }) {
  return (
    <div className="grid grid-cols-2 gap-6 md:grid-cols-4">
      {items.map((c) => (
        <Link key={c.name} to={`/collections?category=${encodeURIComponent(c.name)}`} className="card group relative aspect-[4/5] overflow-hidden rounded-lg border-4 border-white text-center text-white shadow-xl">
          <img src={c.image} alt={c.name} loading="lazy" className="size-full object-cover transition-transform duration-700 group-hover:scale-110" />
          <div className="absolute inset-0 bg-linear-to-t from-[#3b0a1c] via-transparent to-transparent" />
          <div className="absolute inset-2 border border-[#f0c36a]/70 transition-all duration-500 group-hover:inset-4" />
          <div className="absolute inset-x-3 bottom-5">
            <h3 className="font-head text-xl md:text-2xl">{c.name}</h3>
            <span className="mt-2 inline-flex items-center gap-1 rounded-full bg-[#f0c36a] px-4 py-1 text-xs font-semibold text-[#06172e]">{c.note}<ArrowRight size={14} /></span>
          </div>
        </Link>
      ))}
    </div>
  );
}

export default function HomePage() {
  const parallax = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: parallax, offset: ["start end", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], ["-12%", "12%"]);

  return (
    <Shell full>
      <section className="grid items-stretch bg-[#f4d6c8] md:min-h-[600px] md:grid-cols-2">
        <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 1 }} className="flex flex-col items-start justify-center gap-6 px-6 py-16 md:pl-20">
          <p className="flex items-center gap-2 text-sm"><Sparkles size={16} />Tradition, elegance and you</p>
          <h1 className="text-5xl leading-tight text-[#06172e] md:text-7xl">Draped in<br />timeless grace</h1>
          <p className="max-w-md text-lg leading-8">Step into timeless beauty with exquisite sarees crafted for every you.</p>
          <Link to="/collections" className="btn">Explore Collections <ArrowRight size={18} /></Link>
        </motion.div>
        <img src={img.hero} alt="Model in a silk saree" className="h-full max-h-[700px] w-full object-cover" />
      </section>

      <div className="overflow-hidden bg-[#06172e] py-5 text-[#f0c36a]">
        <div className="marquee">
          {[...words, ...words].map((w, i) => <span key={i} className="flex items-center gap-10 px-5 font-head text-2xl whitespace-nowrap">{w}<Gem size={18} /></span>)}
        </div>
      </div>

      <div className="bg-[#7c1f3d]"><div className="mx-auto grid max-w-6xl grid-cols-2 gap-6 px-5 py-16 md:grid-cols-4">
        {perks.map(([Icon, head, sub]) => (
          <div key={head} className="card flex flex-col items-center gap-3 rounded-t-3xl border-b-4 border-[#c69a42] bg-ivory p-7 text-center text-sm shadow-xl"><span className="grid size-16 place-items-center rounded-full bg-[#06172e] text-[#f0c36a]"><Icon size={30} /></span><b>{head}</b><p>{sub}</p></div>
        ))}
      </div></div>

      <Section title="Our Collections" sub="Discover the art of elegance in every weave" tone="bg-[#f3e3c6]">
        <Cards items={categories.slice(0, 4).map((c) => ({ ...c, note: "Shop now" }))} />
      </Section>

      <div ref={parallax} className="relative grid h-[420px] place-items-center overflow-hidden text-center text-white">
        <motion.img style={{ y }} src={img.story} alt="" className="absolute inset-0 h-[130%] w-full -translate-y-10 object-cover" />
        <div className="absolute inset-0 bg-black/55" />
        <div className="relative px-5"><h2 className="text-4xl md:text-6xl">Weaving Dreams, one saree at a time</h2><Link to="/about" className="btn mt-8"><Crown size={18} />Our story</Link></div>
      </div>

      <Section title="New Arrivals" sub="Fresh drapes for the season" tone="bg-[#06172e]" dark>
        <Cards items={categories.slice(1).map((c, i) => ({ ...c, image: `/assets/img/p${i + 5}.jpg`, note: "New in" }))} />
      </Section>

      <Section title="Customer Words" sub="Sample reviews, to be replaced with real ones" tone="bg-[#f7d9d6]">
        <div className="grid gap-8 md:grid-cols-3">
          {["The drape feels rich and light.", "Colours looked just as shown.", "Lovely packing and quick delivery."].map((t) => (
            <blockquote key={t} className="card rounded-2xl border border-champagne bg-white p-8 leading-8"><Quote className="mb-3 text-[#a8691c]" />{t}<footer className="mt-4 text-sm">Sample customer</footer></blockquote>
          ))}
        </div>
      </Section>

      <section className="bg-linear-to-r from-[#7c1f3d] to-[#06172e] px-5 py-16 text-center text-white">
        <h2 className="text-4xl">Stay in Style</h2>
        <p className="mt-3 mb-7">New arrivals, offers and styling notes.</p>
        <a href={`mailto:${contact.email}?subject=Subscribe`} className="btn">Subscribe by email</a>
      </section>
    </Shell>
  );
}
