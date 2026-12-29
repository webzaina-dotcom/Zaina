import { useEffect, useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { Shell } from "../../components/Shop";
import { AdminTools, CollectionTools } from "../../components/AdminTools";
import { Coupons } from "../../components/Coupons";
import { useProducts, inr } from "../../services/store";
import { api } from "../../services/api";

export default function AdminPage() {
  const { products } = useProducts();
  const [names, setNames] = useState<string[]>([]);
  const [allowed, setAllowed] = useState<boolean>();
  useEffect(() => {
    api<{ role: string } | null>("/auth/me").then((m) => setAllowed(!!m && m.role !== "CUSTOMER")).catch(() => setAllowed(false));
    api<{ name: string }[]>("/categories").then((c) => setNames(c.map((x) => x.name))).catch(() => {});
  }, []);
  if (allowed === false) return <Navigate to="/login" replace />;
  const list = products ?? [];
  const tiles = [["Sarees", list.length], ["Collections", names.length], ["Low stock", list.filter((p) => p.stock > 0 && p.stock <= 3).length], ["Out of stock", list.filter((p) => !p.stock).length]];
  return (
    <Shell>
      <div className="rounded-3xl bg-linear-to-r from-navy to-[#4a1745] p-8 text-white shadow-xl">
        <h1 className="text-4xl">Manage Store</h1>
        <div className="mt-5 grid grid-cols-2 gap-3 md:grid-cols-4">{tiles.map(([l, n]) => <div key={l} className="rounded-2xl bg-white/10 p-4"><p className="text-3xl font-bold">{n}</p><p className="text-sm">{l}</p></div>)}</div>
        <Link to="/admin/orders" className="btn mt-5">View orders</Link>
      </div>
      <Coupons />
      <h2 className="mt-10 mb-3 text-2xl text-navy">Collections</h2>
      <div className="flex flex-wrap items-start gap-3">{names.map((n) => <div key={n} className="rounded-2xl border border-champagne bg-white p-3 text-center text-sm shadow"><b>{n}</b><CollectionTools name={n} /></div>)}<CollectionTools /></div>
      <div className="mt-10 flex items-center justify-between"><h2 className="text-2xl text-navy">Sarees</h2><AdminTools /></div>
      <div className="mt-3 space-y-3">
        {list.map((p) => (
          <div key={p.id} className="flex flex-wrap items-center gap-4 rounded-2xl border border-champagne bg-white p-3 shadow transition hover:shadow-xl">
            <img src={p.images[0]} alt="" className="h-20 w-16 rounded-xl object-cover" />
            <div className="min-w-40 flex-1"><p className="font-semibold">{p.name}</p><p className="text-sm">{p.category.name} · {inr(Number(p.price))}</p></div>
            <span className={`rounded-full px-3 py-1 text-xs ${!p.stock ? "bg-rose text-white" : p.stock <= 3 ? "bg-champagne" : "bg-green-100 text-green-900"}`}>{p.stock} in stock</span>
            <AdminTools product={p} />
          </div>
        ))}
      </div>
    </Shell>
  );
}
