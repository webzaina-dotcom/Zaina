import { Link } from "react-router-dom";
import { Shell } from "../../components/Shop";
import { inr, useProducts, useStored } from "../../services/store";

export default function SavedPage({ type }: { type: "cart" | "wishlist" }) {
  const { products, error } = useProducts();
  const [wishlist, setWishlist] = useStored<string[]>("zaina-wishlist", []);
  const [cart, setCart] = useStored<Record<string, number>>("zaina-cart", {});
  const isCart = type === "cart";
  const items = (products ?? []).filter((p) => (isCart ? p.id in cart : wishlist.includes(p.id)));
  const qty = (id: string, stock: number) => Math.min(cart[id] ?? 0, stock);
  const total = items.reduce((sum, p) => sum + Number(p.price) * qty(p.id, p.stock), 0);

  const remove = (id: string) => {
    if (!isCart) return setWishlist(wishlist.filter((w) => w !== id));
    const { [id]: _removed, ...rest } = cart;
    setCart(rest);
  };

  return (
    <Shell>
      <h1 className="font-head text-4xl text-navy">{isCart ? "Your cart" : "Your wishlist"}</h1>
      {error && <p role="alert" className="mt-6 text-rose">{error}</p>}
      {products && !items.length && <p className="mt-6">Nothing here yet. <Link to="/products" className="underline">Browse sarees</Link></p>}
      {items.map((p) => (
        <div key={p.id} className="mt-4 flex flex-wrap items-center justify-between gap-4 border-t border-gold pt-4">
          <Link to={`/products/${p.id}`} className="font-head text-xl">{p.name}</Link>
          {isCart && (p.stock === 0 ? <span className="text-rose">Out of stock</span> : (
            <input aria-label={`Quantity of ${p.name}`} type="number" min="1" max={p.stock} value={qty(p.id, p.stock)}
              onChange={(e) => setCart({ ...cart, [p.id]: Math.max(1, Math.min(p.stock, Math.floor(Number(e.target.value)))) })} className="w-20 border border-champagne bg-white p-2" />
          ))}
          <span>{inr(Number(p.price))}</span>
          <button onClick={() => remove(p.id)} className="underline">Remove</button>
        </div>
      ))}
      {isCart && items.length > 0 && <p className="mt-8 text-right font-head text-2xl">Total: {inr(total)}</p>}
      {isCart && total > 0 && <Link to="/order" className="mt-4 ml-auto block w-fit bg-navy px-8 py-4 text-ivory">Checkout</Link>}
    </Shell>
  );
}
