import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Shell } from "../../components/Shop";
import { api } from "../../services/api";
import { inr } from "../../services/store";

type Order = {
  id: string; number: number; status: string; total: string; createdAt: string;
  customer: { name: string; mobile: string; address: string; city: string; pincode: string };
  items: { id: string; quantity: number; product: { name: string } }[];
};
const statuses = ["PENDING", "CONFIRMED", "PROCESSING", "SHIPPED", "DELIVERED", "CANCELLED"];

const tone: Record<string, string> = { PENDING: "bg-amber-100 text-amber-800", CONFIRMED: "bg-blue-100 text-blue-800", PROCESSING: "bg-violet-100 text-violet-800", SHIPPED: "bg-cyan-100 text-cyan-800", DELIVERED: "bg-emerald-100 text-emerald-800", CANCELLED: "bg-red-100 text-red-800" };

export default function OrdersPage({ admin = false }: { admin?: boolean }) {
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");

  const load = () => api<Order[]>(admin ? "/admin/orders" : "/my-orders").then(setOrders).catch((e: Error) => setError(e.message));
  useEffect(() => { load(); }, []);

  const update = async (id: string, next: string) => {
    if (next === "CANCELLED" && !window.confirm("Cancel this order and restore stock?")) return;
    setError("");
    try { await api(`/admin/orders/${id}`, { status: next }, "PUT"); await load(); }
    catch (e) { setError((e as Error).message); }
  };

  const shown = (orders ?? []).filter((o) =>
    (!status || o.status === status) && `${o.number} ${o.customer.name} ${o.customer.mobile}`.toLowerCase().includes(search.toLowerCase()));

  return (
    <Shell>
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl bg-linear-to-r from-[#06172e] to-[#7c1f3d] p-8 text-white">
        <div><h1 className="text-4xl">{admin ? "Manage orders" : "My orders"}</h1><p className="text-sm text-white/70">{orders?.length ?? 0} orders</p></div>
        {admin && <Link to="/admin" className="rounded-full bg-white/15 px-5 py-2 text-sm">← Dashboard</Link>}
      </div>
      {error && <p role="alert" className="mt-4 text-rose">{error} <Link to="/login" className="underline">Login</Link></p>}
      {admin && (
        <div className="mt-6 space-y-3">
          <input aria-label="Search orders" placeholder="Search order number, name or mobile" value={search} onChange={(e) => setSearch(e.target.value)} className="w-full rounded-full bg-white px-6 py-3 shadow-md" />
          <div className="flex flex-wrap gap-2">{["", ...statuses].map((s) => (
            <button key={s} onClick={() => setStatus(s)} className={`rounded-full px-4 py-2 text-xs font-semibold ${status === s ? "bg-[#7c1f3d] text-white" : "bg-white shadow"}`}>
              {s || "ALL"} · {(orders ?? []).filter((o) => !s || o.status === s).length}</button>))}</div>
        </div>
      )}
      {orders && !shown.length && <p className="mt-6">No orders found.</p>}
      <div className="mt-6 grid gap-5 lg:grid-cols-2">{shown.map((o) => (
        <article key={o.id} className="rounded-3xl bg-white p-6 shadow-xl shadow-[#6d1830]/10">
          <div className="flex items-start justify-between gap-3">
            <div><p className="font-semibold text-navy">#ZAINA-{String(o.number).padStart(5, "0")}</p><p className="text-xs text-navy/60">{new Date(o.createdAt).toLocaleDateString("en-IN")}</p></div>
            <span className={`rounded-full px-3 py-1 text-[11px] font-semibold ${tone[o.status]}`}>{o.status}</span>
          </div>
          <ul className="my-4 border-y border-champagne py-3 text-sm">{o.items.map((i) => <li key={i.id}>{i.product.name} × {i.quantity}</li>)}</ul>
          {admin && <p className="text-sm"><b>{o.customer.name}</b> · {o.customer.mobile}<br /><span className="text-navy/60">{o.customer.address}, {o.customer.city} {o.customer.pincode}</span></p>}
          <div className="mt-4 flex items-center justify-between gap-3">
            <p className="text-2xl font-semibold text-[#7c1f3d]">{inr(Number(o.total))}</p>
            {admin && <select aria-label="Order status" value={o.status} disabled={o.status === "CANCELLED" || o.status === "DELIVERED"} onChange={(e) => update(o.id, e.target.value)} className="rounded-full bg-ivory px-4 py-2 text-sm font-semibold">
              {statuses.map((s) => <option key={s}>{s}</option>)}
            </select>}
          </div>
        </article>
      ))}</div>
    </Shell>
  );
}
