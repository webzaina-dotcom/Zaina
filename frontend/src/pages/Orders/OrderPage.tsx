import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Shell } from "../../components/Shop";
import { api } from "../../services/api";
import { inr, useProducts, useStored } from "../../services/store";

type Result = { id: string; emailed: boolean; whatsappLink: string | null };
const box = "w-full border border-champagne bg-white p-3";

export default function OrderPage() {
  const [params] = useSearchParams();
  const single = params.get("product");
  const navigate = useNavigate();
  const [allowed, setAllowed] = useState(false);
  useEffect(() => {
    api<{ id: string } | null>("/auth/me")
      .then((me) => {
        if (me) return setAllowed(true);
        const next = single ? `/order?product=${single}` : "/order";
        navigate(`/login?next=${encodeURIComponent(next)}`, { replace: true });
      })
      .catch((e: Error) => setError(e.message));
  }, [single]);
  const { products, error: loadError } = useProducts();
  const [cart, setCart] = useStored<Record<string, number>>("zaina-cart", {});
  const [qty, setQty] = useState(1);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<Result>();

  const lines = (products ?? [])
    .filter((p) => (single ? p.id === single : p.id in cart) && p.stock > 0)
    .map((p) => ({ product: p, quantity: Math.min(single ? qty : cart[p.id], p.stock) }));
  const total = lines.reduce((s, l) => s + Number(l.product.price) * l.quantity, 0);

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const customer = Object.fromEntries(new FormData(e.currentTarget));
      setResult(await api<Result>("/orders", { customer, items: lines.map((l) => ({ productId: l.product.id, quantity: l.quantity })) }));
      if (!single) setCart({});
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  if (!allowed) return <Shell><p role="status">{error || "Checking your login…"}</p></Shell>;

  if (result) return (
    <Shell>
      <h1 className="font-head text-4xl text-navy">Order received</h1>
      <p className="mt-4">Your order ID is #{result.id}.</p>
      {result.emailed && <p>A confirmation email has been sent.</p>}
      {result.whatsappLink && <a href={result.whatsappLink} target="_blank" rel="noreferrer" className="mt-6 inline-block bg-navy px-6 py-3 text-ivory">Send order details on WhatsApp</a>}
      <p className="mt-6"><Link to="/products" className="underline">Continue shopping</Link></p>
    </Shell>
  );

  const input = (name: string, label: string, type = "text", pattern?: string, min = 2) => (
    <input name={name} type={type} pattern={pattern} minLength={min} required placeholder={label} aria-label={label} className={box} />
  );

  return (
    <Shell>
      <h1 className="font-head text-4xl text-navy">Delivery details</h1>
      {loadError && <p role="alert" className="text-rose">{loadError}</p>}
      {products && !lines.length && <p className="mt-6">No available items to order. <Link to="/products" className="underline">Browse sarees</Link></p>}
      {lines.length > 0 && (
        <div className="mt-8 grid gap-10 md:grid-cols-[1.4fr_1fr]">
          <form onSubmit={submit} className="space-y-3">
            {input("name", "Full name")}
            {input("mobile", "Mobile number", "tel", "[6-9][0-9]{9}", 10)}
            {input("email", "Email", "email")}
            {input("address", "Full delivery address", "text", undefined, 8)}
            {input("city", "City")}
            {input("state", "State")}
            {input("pincode", "Pincode", "text", "[0-9]{6}", 6)}
            <textarea name="notes" maxLength={300} placeholder="Additional instructions" aria-label="Additional instructions" className={box} />
            {error && <p role="alert" className="text-rose">{error}</p>}
            <button disabled={busy} className="w-full bg-navy py-4 text-ivory disabled:opacity-60">{busy ? "Placing order…" : "Place order"}</button>
          </form>
          <aside className="h-fit border border-gold p-6">
            {lines.map(({ product, quantity }) => (
              <div key={product.id} className="mb-4 flex gap-3">
                {product.images[0] && <img src={product.images[0]} alt="" className="h-20 w-16 object-cover" />}
                <div><p className="font-head">{product.name}</p><p>{inr(Number(product.price))} × {quantity}</p></div>
              </div>
            ))}
            {single && <label className="block">Quantity <input type="number" min="1" max={lines[0].product.stock} value={qty} onChange={(e) => setQty(Math.max(1, Math.floor(Number(e.target.value))))} className="w-20 border border-champagne p-2" /></label>}
            <p className="mt-4 font-head text-2xl">Total: {inr(total)}</p>
          </aside>
        </div>
      )}
    </Shell>
  );
}
