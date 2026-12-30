import { useEffect, useState, type FormEvent } from "react";
import { Link, Navigate } from "react-router-dom";
import { Camera } from "lucide-react";
import { Shell } from "../../components/Shop";
import { api } from "../../services/api";
import { inr } from "../../services/store";
import { shrink } from "../../services/track";

type Profile = { name: string; email: string; mobile: string | null; address: string | null; photo: string | null };
type Order = { id: string; number: number; total: string; status: string; createdAt: string; items: { productId: string; quantity: number; product: { name: string; images: string[] } }[] };
const steps = ["PENDING", "CONFIRMED", "PROCESSING", "SHIPPED", "DELIVERED"];

export default function AccountPage() {
  const [me, setMe] = useState<Profile | null>();
  const [orders, setOrders] = useState<Order[]>([]);
  const [note, setNote] = useState("");
  useEffect(() => {
    api<Profile | null>("/profile").then((p) => { setMe(p); if (p) api<Order[]>("/my-orders").then(setOrders); }).catch((e: Error) => setNote(e.message));
  }, []);
  if (me === null) return <Navigate to="/login?next=/account" replace />;
  if (!me) return <Shell><p>{note || "Loading…"}</p></Shell>;
  const save = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    try { await api("/profile", { ...Object.fromEntries(new FormData(e.currentTarget)), photo: me.photo ?? "" }, "PUT"); setNote("Profile saved"); }
    catch (err) { setNote((err as Error).message); }
  };
  const box = "mt-2 block w-full rounded-xl bg-gray-50 p-3 text-sm font-normal normal-case tracking-normal text-ink";
  return (
    <Shell>
      <div className="mx-auto max-w-5xl space-y-8">
        <form onSubmit={save} className="overflow-hidden rounded-3xl bg-white shadow-xl">
          <div className="h-32 bg-linear-to-r from-[#4a1745] via-[#b4607a] to-champagne" />
          <div className="flex flex-wrap items-center gap-5 px-8">
            <label className="relative -mt-12 grid size-28 cursor-pointer place-items-center overflow-hidden rounded-full border-4 border-white bg-champagne shadow-lg">
              {me.photo ? <img src={me.photo} alt="Profile" className="size-full object-cover" /> : <Camera />}
              <input type="file" accept="image/*" aria-label="Profile photo" className="hidden" onChange={(e) => e.target.files?.[0] && shrink(e.target.files[0], 300).then((photo) => setMe({ ...me, photo }))} />
            </label>
            <div className="mr-auto py-3"><p className="text-xl font-semibold text-navy">{me.name}</p><p className="text-sm text-navy/60">{me.email}</p></div>
            <button type="button" className="rounded-full border border-red-300 px-5 py-2 text-sm text-red-700" onClick={() => api("/auth/logout", undefined, "POST").then(() => window.location.assign("/login"))}>Logout</button>
          </div>
          <div className="grid gap-5 p-8 md:grid-cols-2">
            <label className="text-xs font-semibold uppercase tracking-widest text-navy/60">Full name<input name="name" required minLength={2} defaultValue={me.name} className={box} /></label>
            <label className="text-xs font-semibold uppercase tracking-widest text-navy/60">Email<input value={me.email} readOnly className={box} /></label>
            <label className="text-xs font-semibold uppercase tracking-widest text-navy/60">Phone<input name="mobile" pattern="[6-9][0-9]{9}" defaultValue={me.mobile ?? ""} className={box} /></label>
            <label className="text-xs font-semibold uppercase tracking-widest text-navy/60">Address<textarea name="address" rows={1} maxLength={300} defaultValue={me.address ?? ""} className={box} /></label>
            <button className="btn justify-center md:col-span-2 md:justify-self-end">Save profile</button>
            {note && <p role="status" className="text-sm">{note}</p>}
          </div>
        </form>
        <div className="space-y-5">
          <h1 className="!font-sans text-2xl font-semibold text-navy">My Orders</h1>
          {!orders.length && <p>No orders yet. <Link to="/collections" className="underline">Start shopping</Link></p>}
          {orders.map((o) => {
            const at = steps.indexOf(o.status);
            const due = new Date(new Date(o.createdAt).getTime() + 7 * 864e5).toLocaleDateString("en-IN");
            return (
              <article key={o.id} className="rounded-3xl bg-white p-5 shadow-lg">
                <p className="flex justify-between font-semibold"><span>#ZAINA-{String(o.number).padStart(5, "0")}</span><span>{inr(Number(o.total))}</span></p>
                <p className="text-sm">{at < 0 ? "Cancelled" : at === 4 ? "Delivered" : `Estimated delivery: ${due}`}</p>
                <Link to={`/invoice/${o.id}`} className="text-sm underline">Invoice</Link>
                <div className="my-3 flex flex-wrap gap-3">{o.items.map((i) => (
                  <Link key={i.productId} to={`/products/${i.productId}`} className="card flex items-center gap-3 rounded-2xl border border-champagne p-2 text-sm">
                    <img src={i.product.images[0]} alt="" className="h-16 w-14 rounded-xl object-cover" />{i.product.name} × {i.quantity}
                  </Link>))}</div>
                {at >= 0 && <ol className="grid grid-cols-5 text-center text-[10px]">{steps.map((s, i) => (
                  <li key={s}><div className={`mb-1 h-1.5 ${i <= at ? "bg-[#7c1f3d]" : "bg-champagne"}`} />{s === "PENDING" ? "PLACED" : s}</li>))}</ol>}
              </article>
            );
          })}
        </div>
      </div>
    </Shell>
  );
}
