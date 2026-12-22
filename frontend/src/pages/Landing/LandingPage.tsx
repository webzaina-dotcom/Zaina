import { Link } from "react-router-dom";
import { ArrowRight, Gem, User } from "lucide-react";
import { motion, useMotionValue, useSpring, useTransform, type MotionValue } from "motion/react";

// [image, position, depth]
const frames = [
  ["p1", "left-[4%] top-[8%] w-52 -rotate-6", 30], ["p3", "left-[14%] bottom-[14%] w-44 rotate-3", 60],
  ["p6", "right-[5%] top-[10%] w-52 rotate-6", 45], ["p8", "right-[15%] bottom-[13%] w-44 -rotate-3", 25],
] as const;

function Frame({ src, place, depth, x, i }: { src: string; place: string; depth: number; x: MotionValue<number>; i: number }) {
  const move = useTransform(x, [-1, 1], [-depth, depth]);
  return (
    <motion.div style={{ x: move }} className={`absolute hidden lg:block ${place}`}>
      <motion.div initial={{ opacity: 0, y: 80 }} animate={{ opacity: 1, y: [0, -14, 0] }}
        transition={{ opacity: { delay: 0.3 * i, duration: 1 }, y: { duration: 6 + i, repeat: Infinity, ease: "easeInOut" } }}
        className="rounded-t-full border border-[#f0c36a] p-2 shadow-2xl">
        <img src={`/assets/img/${src}.jpg`} alt="" className="aspect-[3/4] w-full rounded-t-full object-cover" />
      </motion.div>
    </motion.div>
  );
}

export default function LandingPage() {
  const mouse = useMotionValue(0);
  const x = useSpring(mouse, { stiffness: 50, damping: 20 });
  const words = ["Kanchipuram", "Banarasi", "Soft Silk", "Bridal", "Designer", "Festive"];

  return (
    <main onPointerMove={(e) => mouse.set((e.clientX / window.innerWidth) * 2 - 1)}
      className="relative flex min-h-dvh flex-col overflow-hidden bg-[radial-gradient(circle_at_center,#8e2446,#3b0a1c_70%)] text-white">
      <motion.div aria-hidden="true" animate={{ rotate: 360 }} transition={{ duration: 80, repeat: Infinity, ease: "linear" }}
        className="absolute top-1/2 left-1/2 -mt-[340px] -ml-[340px] size-[680px] rounded-full border border-dashed border-[#f0c36a]/40" />
      {frames.map(([src, place, depth], i) => <Frame key={src} src={src} place={place} depth={depth} x={x} i={i} />)}

      <div className="relative z-10 m-auto flex max-w-xl flex-col items-center gap-7 px-6 py-14 text-center">
        <img src="/assets/img/logo-light.png" alt="ZAINA by Sara" className="w-64" />
        <motion.h1 initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3, duration: 1 }} className="text-5xl leading-tight md:text-7xl">
          Where every saree tells a story
        </motion.h1>
        <p className="leading-8 text-champagne">Silks and drapes chosen for celebrations, weddings and every graceful day.</p>
        <Link to="/home" className="btn">Enter the boutique <ArrowRight size={18} /></Link>
        <Link to="/login" className="flex items-center gap-2 border-b border-gold pb-1"><User size={18} />Login or register</Link>
      </div>

      <div className="relative z-10 overflow-hidden border-y border-[#f0c36a] bg-[#06172e] py-4">
        <div className="marquee">
          {[...words, ...words].map((w, i) => <span key={i} className="flex items-center gap-10 px-5 font-head text-2xl whitespace-nowrap text-[#f0c36a]">{w}<Gem size={16} /></span>)}
        </div>
      </div>
    </main>
  );
}
