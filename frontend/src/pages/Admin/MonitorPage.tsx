import { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import { Shell } from "../../components/Shop";
import { api } from "../../services/api";

type Rows = [string, number][];
type Day = { date: string; visitors: number; views: number; logins: number; orders: number };
type Person = { id: string; name: string; email: string; mobile: string | null; address: string | null; createdAt: string; lastSeen: string | null; logins: number; views: number; carts: number; orders: number; spent: number; viewed: string[] };
type Stats = { people: Person[]; daily: Day[]; visitors: number; loggedIn: number; orderCount: number; views: Rows; carts: Rows; sold: Rows; logins: [string, string][]; orders: { number: number; total: string; paid: boolean; status: string }[] };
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

function People({ people }: { people: Person[] }) {
  const [q, setQ] = useState("");
  const shown = people.filter((p) => `${p.name} ${p.email} ${p.mobile}`.toLowerCase().includes(q.toLowerCase()));
  const when = (d: string | null) => (d ? new Date(d).toLocaleString("en-IN") : "—");
  const download = () => {
    const cell = (v: unknown) => `"${String(v ?? "").replace(/^[=+\-@]/, "'$&").replace(/"/g, '""')}"`;
    const rows = [["Name", "Email", "Phone", "Address", "Joined", "Last seen", "Logins", "Views", "Cart adds", "Orders", "Spent"],
      ...shown.map((p) => [p.name, p.email, p.mobile, p.address, when(p.createdAt), when(p.lastSeen), p.logins, p.views, p.carts, p.orders, p.spent])];
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([rows.map((r) => r.map(cell).join(",")).join("\n")], { type: "text/csv" }));
    a.download = "zaina-customers.csv"; a.click(); URL.revokeObjectURL(a.href);
  };
  const today = new Date().toDateString();
  return (
    <section className={`${card} mb-6`}>
      <div className="flex flex-wrap items-center gap-3">
        <h2 className="mr-auto text-xl">Customers ({people.length}) · active today {people.filter((p) => p.lastSeen && new Date(p.lastSeen).toDateString() === today).length}</h2>
        <input aria-label="Search customers" placeholder="Name, email or phone" value={q} onChange={(e) => setQ(e.target.value)} className="rounded-full bg-ivory px-4 py-2 text-sm" />
        <button onClick={download} className="rounded-full bg-navy px-4 py-2 text-xs font-semibold text-white">Download CSV</button>
      </div>
      {!shown.length && <p className="mt-4 text-sm">No customers found.</p>}
      {shown.map((p) => (
        <details key={p.id} className="mt-3 rounded-2xl border border-champagne p-3 text-sm">
          <summary className="flex cursor-pointer items-center gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-full bg-champagne font-semibold">{p.name[0]?.toUpperCase()}</span>
            <span className="min-w-0 flex-1"><b className="block truncate">{p.name}</b><span className="block truncate text-xs text-navy/60">{p.email}</span></span>
            <span className="text-right text-xs">{p.views} views<br />{p.orders} orders</span>
          </summary>
          <div className="mt-3 grid gap-1 border-t border-champagne pt-3 break-words sm:grid-cols-2">
            <p>Phone: {p.mobile || "—"}</p><p>Address: {p.address || "—"}</p><p>Joined: {when(p.createdAt)}</p><p>Last seen: {when(p.lastSeen)}</p>
            <p>Logins: {p.logins} · Cart adds: {p.carts}</p><p>Total spent: ₹{p.spent.toLocaleString("en-IN")}</p>
            <p className="sm:col-span-2">Viewed: {p.viewed.join(", ") || "—"}</p>
          </div>
        </details>
      ))}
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
      <div className="mb-6"><button className="btn" onClick={() => { setAi("Thinking…"); api<{ text: string }>("/admin/summary", { ...data, people: undefined }).then((r) => setAi(r.text)).catch((e: Error) => setAi(e.message)); }}>AI summary</button>{ai && <p className={`${card} mt-3 whitespace-pre-line`}>{ai}</p>}</div>
      <People people={data.people ?? []} />
      <div className="grid gap-4 md:grid-cols-2">
        {list("Most viewed", data.views)}{list("Most added to cart", data.carts)}{list("Most ordered", data.sold)}
        {list("Recent orders", data.orders.map((o) => [`#${o.number} · ₹${o.total} · ${o.status}`, o.paid ? "Paid" : "Unpaid"]))}
        {list("Recent logins", data.logins.map(([who, at]) => [who, new Date(at).toLocaleString("en-IN")]))}
      </div>
    </Shell>
  );
}
