import { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import { Shell } from "../../components/Shop";
import { api } from "../../services/api";

type Rows = [string, number][];
type Stats = { visitors: number; loggedIn: number; orderCount: number; views: Rows; carts: Rows; sold: Rows; logins: [string, string][]; orders: { number: number; total: string; paid: boolean; status: string }[] };
const card = "rounded-2xl border border-champagne bg-white p-5 shadow";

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
      <h1 className="mb-6 text-3xl text-navy">Admin Monitor</h1>
      <div className="mb-6 grid grid-cols-3 gap-4 text-center">
        {([["Visitors", data.visitors], ["Customers logged in", data.loggedIn], ["Orders", data.orderCount]] as const).map(([label, n]) => <div key={label} className={card}><p className="text-3xl font-bold text-navy">{n}</p><p className="text-sm">{label}</p></div>)}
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
