import { Link } from "react-router-dom";
import { Heart, Minus, Plus, ShoppingBag, Trash2 } from "lucide-react";
import { Shell } from "../../components/Shop";
import { inr, useProducts, useStored } from "../../services/store";

export default function SavedPage({ type }: { type: "cart" | "wishlist" }) {
  const { products } = useProducts();
  const [cart, setCart] = useStored<Record<string, number>>("zaina-cart", {});
  const [wish, setWish] = useStored<string[]>("zaina-wishlist", []);
  const isCart = type === "cart";
  const items = (products ?? []).filter((p) => (isCart ? p.id in cart : wish.includes(p.id)));
  const total = items.reduce((s, p) => s + Number(p.price) * (cart[p.id] ?? 0), 0);
  const remove = (id: string) => { if (!isCart) return setWish(wish.filter((w) => w !== id)); const next = { ...cart }; delete next[id]; setCart(next); };
  return (
    <Shell>
      <h1 className="mb-8 flex items-center gap-3 text-4xl text-navy">{isCart ? <ShoppingBag /> : <Heart />}{isCart ? "Your Bag" : "Your Wishlist"}</h1>
      {!items.length ? <div className="rounded-[2rem] border-2 border-dashed border-gold p-16 text-center"><p>Nothing here yet.</p><Link to="/collections" className="btn mt-5">Browse sarees</Link></div> : (
        <div className={isCart ? "grid items-start gap-8 lg:grid-cols-[2fr_1fr]" : ""}>
          <div className="space-y-4">
            {items.map((p) => (
              <div key={p.id} className="page-in flex gap-4 rounded-3xl bg-white p-4 shadow-lg">
                <Link to={`/products/${p.id}`}><img src={p.images[0]} alt={p.name} className="h-32 w-24 rounded-2xl object-cover" /></Link>
                <div className="flex-1"><h2 className="text-xl">{p.name}</h2><p className="font-semibold text-[#7c1f3d]">{inr(Number(p.price))}</p>
                  <div className="mt-3 flex items-center gap-3">
                    {isCart ? <>
                      <button aria-label="Less" className="icon-btn" onClick={() => cart[p.id] > 1 ? setCart({ ...cart, [p.id]: cart[p.id] - 1 }) : remove(p.id)}><Minus size={14} /></button>
                      <b>{cart[p.id]}</b>
                      <button aria-label="More" className="icon-btn" disabled={cart[p.id] >= p.stock} onClick={() => setCart({ ...cart, [p.id]: cart[p.id] + 1 })}><Plus size={14} /></button>
                    </> : <button className="btn" disabled={(cart[p.id] ?? 0) >= p.stock} onClick={() => setCart({ ...cart, [p.id]: (cart[p.id] ?? 0) + 1 })}>{p.stock ? "Add to cart" : "Out of stock"}</button>}
                    <button aria-label="Remove" className="icon-btn ml-auto" onClick={() => remove(p.id)}><Trash2 size={15} /></button>
                  </div>
                </div>
              </div>
            ))}
          </div>
          {isCart && <aside className="sticky top-28 rounded-3xl bg-navy p-6 text-white"><p>Order total</p><p className="my-3 text-4xl font-bold">{inr(total)}</p><Link to="/order" className="btn w-full justify-center">Checkout</Link></aside>}
        </div>
      )}
    </Shell>
  );
}
