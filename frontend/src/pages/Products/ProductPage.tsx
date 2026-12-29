import { useEffect, useState, type FormEvent } from "react";
import { Link, useParams } from "react-router-dom";
import { Heart, ShoppingBag, Star } from "lucide-react";
import { Shell } from "../../components/Shop";
import { AdminTools } from "../../components/AdminTools";
import { track } from "../../services/track";
import { api } from "../../services/api";
import { inr, useProducts, useStored } from "../../services/store";

type Review = { id: string; name: string; rating: number; text: string };

export default function ProductPage() {
  const { id = "" } = useParams();
  const { products, error } = useProducts();
  const [wishlist, setWishlist] = useStored<string[]>("zaina-wishlist", []);
  const [cart, setCart] = useStored<Record<string, number>>("zaina-cart", {});
  const [image, setImage] = useState<string>();
  const [reviews, setReviews] = useState<Review[]>([]);
  const [note, setNote] = useState("");
  const product = products?.find((p) => p.id === id);
  const load = () => api<Review[]>(`/reviews/${id}`).then(setReviews).catch(() => {});
  useEffect(() => { setImage(undefined); setNote(""); load(); }, [id]);
  useEffect(() => { if (product) track("VIEW", product.id); }, [product?.id]);

  if (!product) return <Shell><p>{error || (products ? "This saree was not found." : "Loading…")}</p></Shell>;
  const saved = wishlist.includes(id);
  const inCart = cart[id] ?? 0;
  const review = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault(); const form = e.currentTarget;
    try { await api("/reviews", { productId: id, ...Object.fromEntries(new FormData(form)) }); form.reset(); setNote("Thank you for your review"); load(); }
    catch (err) { setNote((err as Error).message); }
  };

  return (
    <Shell>
      <div className="grid gap-10 rounded-[2.5rem] bg-white p-5 shadow-2xl md:grid-cols-[360px_1fr] md:p-8">
        <div>
          <img src={image ?? product.images[0]} alt={product.name} className="aspect-[3/4] w-full rounded-t-[11rem] rounded-b-3xl object-cover" />
          <div className="mt-3 flex gap-2">{product.images.length > 1 && product.images.map((src) => <button key={src} onClick={() => setImage(src)}><img src={src} alt="" className="h-20 w-16 rounded-xl object-cover" /></button>)}</div>
        </div>
        <div className="self-center">
          <p className="text-xs tracking-[0.3em] text-[#7c1f3d] uppercase">{product.category.name}</p>
          <h1 className="mt-2 text-4xl text-navy">{product.name}</h1>
          <p className="mt-4 text-3xl font-bold">{inr(Number(product.price))}</p>
          <p className="mt-3 inline-block rounded-full bg-champagne px-4 py-1 text-sm">{product.stock === 0 ? "Out of stock" : product.stock <= 3 ? `Only ${product.stock} left` : "In stock"}</p>
          <p className="mt-6 leading-8 whitespace-pre-line">{product.description}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            {product.stock > 0 && <Link to={`/order?product=${id}`} className="btn">Order Now</Link>}
            <button disabled={inCart >= product.stock} onClick={() => setCart({ ...cart, [id]: inCart + 1 })} className="flex items-center gap-2 rounded-full bg-navy px-7 py-4 text-sm text-white disabled:opacity-50"><ShoppingBag size={18} />Add to cart{inCart > 0 && ` (${inCart})`}</button>
            <button aria-label="Wishlist" aria-pressed={saved} onClick={() => setWishlist(saved ? wishlist.filter((w) => w !== id) : [...wishlist, id])} className="icon-btn size-14!"><Heart className={saved ? "fill-rose text-rose" : ""} /></button>
          </div>
          <AdminTools product={product} />
        </div>
      </div>
      <section className="mt-12 grid gap-6 md:grid-cols-2">
        <div><h2 className="mb-3 text-2xl text-navy">Reviews</h2>
          {!reviews.length && <p>No reviews yet.</p>}
          {reviews.map((r) => <blockquote key={r.id} className="mb-3 rounded-3xl bg-white p-5 shadow"><p className="text-gold">{"★".repeat(r.rating)}</p><p>{r.text}</p><footer className="text-sm opacity-70">{r.name}</footer></blockquote>)}
        </div>
        <form onSubmit={review} className="h-fit space-y-3 rounded-3xl bg-white p-6 shadow">
          <h3 className="flex items-center gap-2 text-xl"><Star size={18} />Write a review</h3>
          <select name="rating" aria-label="Rating" className="w-full rounded-xl border border-champagne p-3">{[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} stars</option>)}</select>
          <textarea name="text" required minLength={3} maxLength={500} aria-label="Review" placeholder="How was the saree?" className="w-full rounded-xl border border-champagne p-3" />
          <button className="btn">Submit</button>
          {note && <p role="status" className="text-sm">{note}</p>}
        </form>
      </section>
    </Shell>
  );
}
