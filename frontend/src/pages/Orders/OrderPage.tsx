import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Shell } from "../../components/Shop";
import { Banknote, Check, CreditCard, Landmark, Wallet } from "lucide-react";
import { api } from "../../services/api";
import { inr, useProducts, useStored } from "../../services/store";

type Result = { orderId: string; id: string; emailed: boolean; whatsappLink: string | null };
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

  const [step, setStep] = useState(1);
  const [customer, setCustomer] = useState<Record<string, string>>({});
  const [method, setMethod] = useState("gpay");
  const [code, setCode] = useState("");
  const [off, setOff] = useState(0);
  const final = Math.round(total * (100 - off)) / 100;
  const apply = () => api<{ code: string; percent: number }[]>("/coupons").then((all) => {
    const c = all.find((x) => x.code === code.trim().toUpperCase());
    setOff(c?.percent ?? 0); setError(c ? "" : "Coupon not found");
  }).catch((e: Error) => setError(e.message));
  const [placed, setPlaced] = useState<Result>();
  const [status, setStatus] = useState<"paid" | "failed" | "cod">("cod");

  const pay = async (orderId: string) => {
    setError("");
    try {
      const options = await api<{ key: string; order_id: string; amount: number }>("/pay/create", { orderId });
      if (!(window as any).Razorpay) await new Promise((resolve, reject) => {
        const script = document.createElement("script");
        script.src = "https://checkout.razorpay.com/v1/checkout.js";
        script.onload = resolve;
        script.onerror = () => reject(new Error("Could not load the payment window"));
        document.body.appendChild(script);
      });
      const apps: Record<string, string> = { gpay: "google_pay", phonepe: "phonepe", paytm: "paytm" };
      // On a phone this asks Razorpay to open the chosen UPI app
      const config = apps[method] && /Android|iPhone|iPad/i.test(navigator.userAgent)
        ? { display: { blocks: { app: { name: "Pay with your app", instruments: [{ method: "upi", flows: ["intent"], apps: [apps[method]] }] } }, sequence: ["block.app"], preferences: { show_default_blocks: false } } } : undefined;
      const kind = ["gpay", "phonepe", "paytm"].includes(method) ? "upi" : method;
      await new Promise<void>((resolve, reject) => {
        const window_ = new (window as any).Razorpay({ ...options, currency: "INR", name: "ZAINA by Sara", config,
          prefill: { name: customer.name, email: customer.email, contact: customer.mobile, method: kind },
          handler: (r: object) => api("/pay/verify", { orderId, ...r }).then(() => resolve(), reject),
          modal: { ondismiss: () => reject(new Error("Payment was not completed")) },
        });
        window_.open();
      });
      setStatus("paid");
      return true;
    } catch (e) { setStatus("failed"); setError(`Payment failed: ${(e as Error).message}`); return false; }
  };

  const createOrder = async () => {
    if (placed) return placed;
    const made = await api<Result>("/orders", { customer, items: lines.map((l) => ({ productId: l.product.id, quantity: l.quantity })), coupon: off ? code.trim().toUpperCase() : undefined });
    setPlaced(made);
    if (!single) setCart({});
    return made;
  };
  const proceed = async () => {
    setError("");
    if (method === "cod") { setStatus("cod"); return setStep(3); }
    setBusy(true);
    try { if (await pay((await createOrder()).orderId)) setStep(3); }
    catch (e) { setError((e as Error).message); }
    finally { setBusy(false); }
  };
  const place = async () => {
    setError(""); setBusy(true);
    try { setResult(await createOrder()); }
    catch (e) { setError((e as Error).message); }
    finally { setBusy(false); }
  };

  if (!allowed) return <Shell><p role="status">{error || "Checking your login…"}</p></Shell>;

  const card = "page-in mx-auto max-w-2xl rounded-3xl border border-champagne bg-white p-6 shadow-xl md:p-8";
  if (result) return (
    <Shell>
      <div className={`${card} text-center`}>
        <div className={`pop mx-auto grid size-20 place-items-center rounded-full text-3xl text-white ${status === "failed" ? "bg-rose" : "bg-[#7c1f3d]"}`}>{status === "failed" ? "!" : <Check size={40} />}</div>
        <h1 className="mt-4 text-3xl text-navy">{status === "failed" ? "Payment failed" : status === "paid" ? "Payment successful" : "Your order is placed successfully!"}</h1>
        <p className="mt-2">Order #{result.id}</p>
        {status === "failed" ? <><p role="alert" className="my-3 text-rose">{error}</p><button className="btn" onClick={() => pay(result.orderId)}>Try payment again</button></>
          : <><p className="mt-4">Six yards of your story are now being folded with care.</p><p className="mt-3 font-script text-5xl text-navy">Thank You ♡</p></>}
        <p className="mt-6"><Link to="/collections" className="btn">Continue shopping</Link></p>
      </div>
    </Shell>
  );

  const field = (name: string, label: string, type = "text", pattern?: string, min = 2) => (
    <input name={name} type={type} pattern={pattern} minLength={min} required placeholder={label} aria-label={label} defaultValue={customer[name]} className={`${box} rounded-xl`} />
  );
  const option = (id: string, label: string, Icon?: typeof Wallet) => (
    <button key={id} type="button" aria-pressed={method === id} onClick={() => setMethod(id)}
      className={`flex items-center justify-center gap-3 rounded-2xl border-2 p-4 font-semibold ${method === id ? "border-[#7c1f3d] bg-champagne/40" : "border-champagne"}`}>
      {Icon ? <Icon size={22} /> : <img src={`/assets/pay/${id}.svg`} alt="" className="h-6" onError={(e) => e.currentTarget.remove()} />}{label}
    </button>
  );
  const next = "btn mt-5 w-full justify-center disabled:opacity-60";
  const back = <button type="button" className="mt-3 block w-full text-sm underline" onClick={() => setStep(step - 1)}>Back</button>;

  return (
    <Shell>
      <h1 className="text-center text-4xl text-navy">Secure Checkout</h1>
      <ol className="my-6 flex justify-center gap-3 text-sm md:gap-10">
        {["Shipping", "Payment", "Confirmation"].map((label, i) => (
          <li key={label} className="flex items-center gap-2"><span className={`grid size-9 place-items-center rounded-full text-white ${step > i ? "bg-[#7c1f3d]" : "bg-[#bfae93]"}`}>{i + 1}</span>{label}</li>
        ))}
      </ol>
      {loadError && <p role="alert" className="text-rose">{loadError}</p>}
      {products && !lines.length && !placed ? <p className="text-center">No available items. <Link to="/products" className="underline">Browse sarees</Link></p> : step === 1 ? (
        <form key="1" className={`${card} grid gap-3 md:grid-cols-2`} onSubmit={(e) => { e.preventDefault(); setCustomer(Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>); setStep(2); }}>
          {field("name", "Full name")}{field("mobile", "Mobile number", "tel", "[6-9][0-9]{9}", 10)}
          {field("email", "Email", "email")}{field("address", "Full delivery address", "text", undefined, 8)}
          {field("city", "City")}{field("state", "State")}{field("pincode", "Pincode", "text", "[0-9]{6}", 6)}
          <input name="notes" maxLength={300} placeholder="Instructions (optional)" aria-label="Instructions" defaultValue={customer.notes} className={`${box} rounded-xl`} />
          <button className={`${next} md:col-span-2`}>Continue to Payment</button>
        </form>
      ) : step === 2 ? (
        <div key="2" className={card}>
          <h2 className="mb-3 text-xl">UPI</h2>
          <div className="grid grid-cols-3 gap-3">{option("gpay", "GPay")}{option("phonepe", "PhonePe")}{option("paytm", "Paytm")}</div>
          <h2 className="mt-5 mb-3 text-xl">Other methods</h2>
          <div className="grid grid-cols-2 gap-3">{option("netbanking", "Net Banking", Landmark)}{option("wallet", "Wallets", Wallet)}{option("card", "Cards", CreditCard)}{option("cod", "Cash on Delivery", Banknote)}</div>
          {single && lines[0] && !placed && <label className="mt-4 block">Quantity <input type="number" min="1" max={lines[0].product.stock} value={qty} onChange={(e) => setQty(Math.max(1, Math.floor(Number(e.target.value))))} className="w-20 rounded border border-champagne p-2" /></label>}
          {!placed && <div className="mt-4 flex gap-2"><input value={code} onChange={(e) => { setCode(e.target.value); setOff(0); }} placeholder="Coupon code" aria-label="Coupon code" className={`${box} rounded-xl`} /><button type="button" onClick={apply} className="rounded-full border border-gold px-6">Apply</button></div>}
          {off > 0 && <p className="text-green-800">{off}% off applied</p>}
          <p className="mt-4 text-right text-2xl font-bold text-navy">{placed ? "" : `Total ${inr(final)}`}</p>
          {error && <p role="alert" className="text-rose">{error}</p>}
          <button type="button" disabled={busy} className={next} onClick={proceed}>{busy ? "Please wait…" : method === "cod" ? "Continue to Review" : "Pay & Continue"}</button>{!placed && back}
        </div>
      ) : (
        <div key="3" className={card}>
          <h2 className="text-xl">Deliver to</h2>
          <p className="mb-4 text-sm leading-7">{customer.name}, {customer.mobile}<br />{customer.email}<br />{customer.address}, {customer.city}, {customer.state} - {customer.pincode}</p>
          {lines.map(({ product, quantity }) => (
            <div key={product.id} className="mb-3 flex items-center gap-3 border-t border-champagne pt-3">
              {product.images[0] && <img src={product.images[0]} alt="" className="h-20 w-16 rounded-lg object-cover" />}
              <p className="flex-1">{product.name} × {quantity}</p><b>{inr(Number(product.price) * quantity)}</b>
            </div>
          ))}
          <p className="mt-4 text-right text-2xl font-bold text-navy">{status === "paid" ? "✓ Payment successful" : `Total ${inr(final)}`}</p>
          {error && <p role="alert" className="text-rose">{error}</p>}
          <button type="button" disabled={busy || (!lines.length && !placed)} className={next} onClick={place}>{busy ? "Please wait…" : "Order Now"}</button>{!placed && back}
        </div>
      )}
    </Shell>
  );
}
