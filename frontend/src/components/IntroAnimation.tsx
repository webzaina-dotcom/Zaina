import { useEffect } from "react";
import { motion } from "motion/react";

const GOLD = "#c69a42";
const NAVY = "#102b55";
const ROSE = "#c85a78";
const ease = [0.22, 1, 0.36, 1] as const;

const upper = "M250 170C232 122 190 70 130 72C112 90 140 160 250 170Z";
const lower = "M250 174C205 174 160 190 166 222C180 232 196 228 204 248L214 266C236 240 248 210 250 174Z";

const flowers = [
  { x: 72, y: 372, s: 1.15, d: 1.0 },
  { x: 112, y: 412, s: 1, d: 1.25 },
  { x: 58, y: 328, s: 0.6, d: 1.45 },
  { x: 160, y: 436, s: 0.55, d: 1.65 },
];
const sparkles = [[120, 150], [392, 118], [432, 262], [86, 250], [340, 410]];

function Wing({ flip }: { flip?: boolean }) {
  return (
    <g transform={flip ? "matrix(-1 0 0 1 500 0)" : undefined}>
      <motion.g
        style={{ originX: 1, originY: 0.5 }}
        initial={{ opacity: 0, scaleX: 0.1 }}
        animate={{ opacity: 1, scaleX: [0.1, 1, 0.5, 1, 0.65, 1] }}
        transition={{ delay: 1.3, duration: 2.6, ease: "easeInOut" }}
      >
        <path d={upper} fill="#b9cdec" stroke={GOLD} strokeWidth="3" />
        <path d={lower} fill="#f3c3cb" stroke={GOLD} strokeWidth="3" />
        <path d="M250 170L135 80M250 170L128 105M250 170L150 135M250 170L180 75" stroke={NAVY} fill="none" />
        <path d="M250 174L175 215M250 174L200 235M250 174L218 255" stroke={ROSE} fill="none" />
      </motion.g>
    </g>
  );
}

export default function IntroAnimation({ onDone }: { onDone: () => void }) {
  useEffect(() => {
    const t = window.setTimeout(onDone, 5600);
    return () => window.clearTimeout(t);
  }, [onDone]);

  return (
    <motion.div
      className="fixed inset-0 z-50 grid place-items-center bg-ivory"
      exit={{ opacity: 0 }}
      transition={{ duration: 0.6 }}
    >
      <svg viewBox="0 0 500 500" className="w-[min(92vw,82dvh)]" role="img" aria-label="ZAINA by Sara, Weaving Dreams">
        <defs>
          <clipPath id="sign">
            <motion.rect x="120" y="300" height="100" initial={{ width: 0 }} animate={{ width: 280 }}
              transition={{ delay: 3, duration: 1.1, ease: "easeInOut" }} />
          </clipPath>
          <clipPath id="word">
            <text x="250" y="348" textAnchor="middle" className="font-display" fontSize="104" fontWeight="600">ZAINA</text>
          </clipPath>
        </defs>

        {[238, 230].map((r, i) => (
          <motion.circle key={r} cx="250" cy="250" r={r} fill="none" stroke={GOLD} strokeWidth={i ? 1 : 3}
            transform="rotate(-90 250 250)" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }}
            transition={{ delay: i * 0.2, duration: 1.4, ease }} />
        ))}

        <motion.path d="M190 452C120 440 55 390 42 300C34 245 55 190 75 150" fill="none" stroke="#7d7a3a" strokeWidth="2.5"
          initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ delay: 0.6, duration: 1.4 }} />

        {flowers.map((f) => (
          <g key={f.d} transform={`translate(${f.x} ${f.y}) scale(${f.s})`}>
            <motion.g initial={{ scale: 0, rotate: -40 }} animate={{ scale: 1, rotate: 0 }}
              transition={{ delay: f.d, duration: 0.9, ease }}>
              {[0, 60, 120, 180, 240, 300].map((a) => (
                <ellipse key={a} cy="-17" rx="9" ry="18" transform={`rotate(${a})`} fill="#fffdf4" stroke="#e3d3a8" />
              ))}
              <circle r="6" fill="#e8b93e" />
            </motion.g>
          </g>
        ))}

        <Wing />
        <Wing flip />
        <motion.g initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.1 }}>
          <ellipse cx="250" cy="180" rx="6" ry="44" fill={NAVY} stroke={GOLD} />
          <circle cx="250" cy="130" r="9" fill={NAVY} stroke={GOLD} />
          <path d="M246 122C236 95 220 90 212 92M254 122C264 95 280 90 288 92" fill="none" stroke={GOLD} strokeWidth="2" />
        </motion.g>

        <motion.text x="250" y="348" textAnchor="middle" className="font-display" fontSize="104" fontWeight="600" fill={GOLD}
          initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 2.2, duration: 0.9 }}>
          ZAINA
        </motion.text>
        <g clipPath="url(#word)">
          <motion.rect y="260" width="40" height="100" fill="#fff6d0" opacity="0.8"
            initial={{ x: 40 }} animate={{ x: 440 }} transition={{ delay: 3, duration: 1 }} />
        </g>

        <text x="250" y="385" textAnchor="middle" className="font-script" fontSize="54" fill={NAVY} clipPath="url(#sign)">by Sara</text>

        <motion.text x="250" y="422" textAnchor="middle" className="font-sans" fontSize="15" letterSpacing="4" fill={NAVY}
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 4.1, duration: 0.7 }}>
          WEAVING DREAMS
        </motion.text>

        {sparkles.map(([x, y], i) => (
          <g key={x} transform={`translate(${x} ${y})`}>
            <motion.path d="M0-9L2-2L9 0L2 2L0 9L-2 2L-9 0L-2-2Z" fill={GOLD}
              initial={{ scale: 0 }} animate={{ scale: [0, 1, 0] }} transition={{ delay: 3.8 + i * 0.18, duration: 0.9 }} />
          </g>
        ))}
      </svg>

      <button onClick={onDone} className="absolute right-4 bottom-4 border border-gold px-5 py-3 text-sm text-navy hover:bg-champagne">
        Skip intro
      </button>
    </motion.div>
  );
}
