import { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import { Shell } from "../../components/Shop";
import { api } from "../../services/api";

type Rows = [string, number][];
type Day = { date: string; visitors: number; views: number; logins: number; orders: number };
type Stats = { daily: Day[]; visitors: number; loggedIn: number; orderCount: number; views: Rows; carts: Rows; sold: Rows; logins: [string, string][]; orders: { number: number; total: string; paid: boolean; status: string }[] };
const card = "rounded-3xl bg-white p-6 shadow-xl shadow-[#6d1830]/10";

function Graph({ title, days, value, color }: { title: string; days: Day[]; value: Exclude<keyof Day, "date">; color: string }) {
  const nums = days.map((d) => d[value]), max = Math.max(1, ...nums);
  const sum = (a: number[]) => a.reduce((x, y) => x + y, 0), now = sum(nums.slice(7)), before = sum(nums.slice(0, 7));
  const points = nums.map((n, i) => `${(i / Math.max(1, nums.length - 1)) * 300},${100 - (n / max) * 90}`).join(" ");
  return (
    <section className={card}>
      <p className="text-xs font-semibold uppercase tracking-widest text-navy/60">{title} · last 7 days</p>
      <p className="mt-1 flex items-baseline gap-3 text-3xl font-semibold text-navy">{now}
        <span className={`text-xs ${now >= before ? "text-emerald-700" : "text-red-700"}`}>{now >= before ? "▲" : "▼"} {Math.abs(now - before)} vs week before</span></p>
      <svg viewBox="0 0 300 104" preserveAspectRatio="none" role="img" aria-label={`${title} by day, last 14 days`} className="mt-4 h-32 w-full">
        <polygon points={`0,104 ${points} 300,104`} fill={color} opacity="0.14" />
        <polyline points={points} fill="none" stroke={color} strokeWidth="2.5" vectorEffect="non-scaling-stroke" />
        {nums.map((n, i) => <rect key={i} x={(i / 13) * 300 - 11} width="22" height="104" fill="transparent"><title>{`${days[i].date}: ${n}`}</title></rect>)}
      </svg>
      <p className="flex justify-between text-[11px] text-navy/50"><span>{days[0]?.date.slice(5)}</span><span>peak {Math.max(0, ...nums)}</span><span>{days.at(-1)?.date.slice(5)}</span></p>
    </section>
  );
}

export default function MonitorPage() {
  const [data, setData] = useState<Stats>();
  const [error, setError] = useState("");
  const [ai, setAi] = useState("");
  useEffect(() => { api<Stats>("/admin/stats").then(setData).catch((e: Error) => setError(e.message)); }, []);
  if (error === "Admins only") return <Navigate to="/login" replace />;
  if (!data) return <Shell><p>{error || "Loading…"}</p></Shell>;
  const list = (title: string, rows: [string, string | number][]) => (
    <section className={card}><h2 className="mb-3 text-xl">{title}</h2>
      {!rows.length && <p className="text-sm">No data yet</p>}
      {rows.map(([a, b], i) => <div key={i} className="py-2 text-sm"><p className="flex justify-between gap-3"><span>{a}</span><b>{b}</b></p>
        {typeof b === "number" && <div className="mt-1 h-2 rounded-full bg-linear-to-r from-[#7c1f3d] to-gold" style={{ width: `${(b / Math.max(...rows.map((r) => Number(r[1])))) * 100}%` }} />}</div>)}
    </section>
  );
  return (
    <Shell>
      <div className="mb-6 rounded-3xl bg-linear-to-r from-[#06172e] via-[#3b1640] to-[#7c1f3d] p-8 text-white"><h1 className="text-4xl">Admin Monitor</h1><p className="text-sm text-white/70">Visitors, views, logins and orders at a glance</p></div>
      <div className="mb-6 grid grid-cols-3 gap-4 text-center">
        {([["Visitors", data.visitors], ["Customers logged in", data.loggedIn], ["Orders", data.orderCount]] as const).map(([label, n]) => <div key={label} className={card}><p className="text-3xl font-bold text-navy">{n}</p><p className="text-sm">{label}</p></div>)}
      </div>
      <div className="mb-6 grid gap-4 md:grid-cols-2">
        <Graph title="Visitors" days={data.daily ?? []} value="visitors" color="#7c1f3d" />
        <Graph title="Product views" days={data.daily ?? []} value="views" color="#c69a42" />
        <Graph title="Customer logins" days={data.daily ?? []} value="logins" color="#0f766e" />
        <Graph title="Orders" days={data.daily ?? []} value="orders" color="#1d4ed8" />
      </div>
      <p className={`${card} mb-6`}>Summary: {data.views[0] ? `${data.views[0][0]} is the most viewed saree. ` : "No product views yet. "}{data.sold[0] ? `${data.sold[0][0]} is ordered the most.` : "No orders yet."}</p>
      <div className="mb-6"><button className="btn" onClick={() => { setAi("Thinking…"); api<{ text: string }>("/admin/summary", data).then((r) => setAi(r.text)).catch((e: Error) => setAi(e.message)); }}>AI summary</button>{ai && <p className={`${card} mt-3 whitespace-pre-line`}>{ai}</p>}</div>
      <div className="grid gap-4 md:grid-cols-2">
        {list("Most viewed", data.views)}{list("Most added to cart", data.carts)}{list("Most ordered", data.sold)}
        {list("Recent orders", data.orders.map((o) => [`#${o.number} · ₹${o.total} · ${o.status}`, o.paid ? "Paid" : "Unpaid"]))}
        {list("Recent logins", data.logins.map(([who, at]) => [who, new Date(at).toLocaleString("en-IN")]))}
      </div>
    </Shell>
  );
}
