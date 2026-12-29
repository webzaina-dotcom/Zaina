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
  const box = "w-full rounded-xl border border-champagne bg-ivory p-3";
  return (
    <Shell>
      <div className="grid items-start gap-8 lg:grid-cols-[320px_1fr]">
        <form onSubmit={save} className="space-y-3 rounded-[2rem] bg-white p-6 text-center shadow-xl">
          <label className="relative mx-auto block size-32 cursor-pointer overflow-hidden rounded-full border-4 border-gold bg-champagne">
            {me.photo ? <img src={me.photo} alt="Profile" className="size-full object-cover" /> : <Camera className="m-auto mt-11" />}
            <input type="file" accept="image/*" aria-label="Profile photo" className="hidden" onChange={(e) => e.target.files?.[0] && shrink(e.target.files[0], 300).then((photo) => setMe({ ...me, photo }))} />
          </label>
          <input name="name" required minLength={2} defaultValue={me.name} aria-label="Name" className={box} />
          <input value={me.email} readOnly aria-label="Email" className={box} />
          <input name="mobile" pattern="[6-9][0-9]{9}" defaultValue={me.mobile ?? ""} placeholder="Phone number" aria-label="Phone" className={box} />
          <textarea name="address" maxLength={300} defaultValue={me.address ?? ""} placeholder="Address" aria-label="Address" className={box} />
          <button className="btn w-full justify-center">Save profile</button>
          {note && <p role="status" className="text-sm">{note}</p>}
          <button type="button" className="text-sm underline" onClick={() => api("/auth/logout", undefined, "POST").then(() => window.location.assign("/login"))}>Logout</button>
        </form>
        <div className="space-y-5">
          <h1 className="text-4xl text-navy">My Orders</h1>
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
