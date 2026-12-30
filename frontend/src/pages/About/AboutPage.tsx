import { useSiteImage } from "../../components/SiteImage";
import { Link } from "react-router-dom";
import { Gem, HandHeart, Sparkles } from "lucide-react";
import { motion } from "motion/react";
import { Shell } from "../../components/Shop";
import { img } from "../../config/site";

const items = [[Sparkles, "Our story", "ZAINA by Sara is a saree boutique celebrating Indian fashion and craftsmanship."], [Gem, "Our vision", "To make the saree feel personal, for daily wear and for life's big days."], [HandHeart, "Our promise", "Honest product details and careful personal service."]] as const;

export default function AboutPage() {
  const [story, storyButton] = useSiteImage("story");
  return (
    <Shell full>
      <section className="relative grid h-[420px] place-items-center text-center text-white">
        {storyButton}<img src={story} alt="" className="absolute inset-0 size-full object-cover" /><div className="absolute inset-0 bg-navy/60" />
        <div className="relative px-5"><p className="font-script text-4xl">Weaving Dreams</p><h1 className="text-5xl md:text-7xl">About ZAINA</h1></div>
      </section>
      <div className="mx-auto max-w-4xl space-y-8 px-5 py-16">
        {items.map(([Icon, title, text], i) => (
          <motion.div key={title} initial={{ opacity: 0, x: i % 2 ? 60 : -60 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} transition={{ duration: 0.7 }}
            className={`flex items-center gap-6 rounded-[2rem] bg-white p-8 shadow-xl ${i % 2 ? "flex-row-reverse text-right" : ""}`}>
            <span className="grid size-20 shrink-0 place-items-center rounded-full bg-linear-to-br from-[#7c1f3d] to-navy text-white"><Icon size={34} /></span>
            <div><h2 className="text-3xl text-navy">{title}</h2><p className="mt-2 leading-7">{text}</p></div>
          </motion.div>
        ))}
        <p className="text-center"><Link to="/collections" className="btn">Explore collections</Link></p>
      </div>
    </Shell>
  );
}
