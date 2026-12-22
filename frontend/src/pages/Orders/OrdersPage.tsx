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
      <h1 className="font-head text-4xl text-navy">{admin ? "Manage orders" : "My orders"}</h1>
      {admin && <Link to="/admin" className="underline">Back to dashboard</Link>}
      {error && <p role="alert" className="mt-4 text-rose">{error} <Link to={admin ? "/admin/login" : "/login"} className="underline">Login</Link></p>}
      {admin && (
        <div className="mt-6 flex flex-wrap gap-3">
          <input aria-label="Search orders" placeholder="Order number, name or mobile" value={search} onChange={(e) => setSearch(e.target.value)} className="border border-champagne bg-white p-3" />
          <select aria-label="Filter by status" value={status} onChange={(e) => setStatus(e.target.value)} className="border border-champagne bg-white p-3">
            <option value="">All statuses</option>
            {statuses.map((s) => <option key={s}>{s}</option>)}
          </select>
        </div>
      )}
      {orders && !shown.length && <p className="mt-6">No orders found.</p>}
      {shown.map((o) => (
        <article key={o.id} className="mt-6 border-t border-gold pt-4">
          <h2 className="font-head text-xl">#ZAINA-{String(o.number).padStart(5, "0")}: {inr(Number(o.total))}</h2>
          <p className="text-sm">{new Date(o.createdAt).toLocaleDateString("en-IN")}</p>
          <p>{o.items.map((i) => `${i.product.name} × ${i.quantity}`).join(", ")}</p>
          {admin ? (
            <>
              <p className="text-sm">{o.customer.name}, {o.customer.mobile}, {o.customer.address}, {o.customer.city} {o.customer.pincode}</p>
              <select aria-label="Order status" value={o.status} disabled={o.status === "CANCELLED" || o.status === "DELIVERED"} onChange={(e) => update(o.id, e.target.value)} className="mt-2 border border-champagne bg-white p-2">
                {statuses.map((s) => <option key={s}>{s}</option>)}
              </select>
            </>
          ) : <p className="text-navy">Status: {o.status}</p>}
        </article>
      ))}
    </Shell>
  );
}
