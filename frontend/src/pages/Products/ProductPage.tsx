import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Photo, Shell } from "../../components/Shop";
import { inr, useProducts, useStored } from "../../services/store";

export default function ProductPage() {
  const { id = "" } = useParams();
  const { products, error } = useProducts();
  const [wishlist, setWishlist] = useStored<string[]>("zaina-wishlist", []);
  const [cart, setCart] = useStored<Record<string, number>>("zaina-cart", {});
  const [image, setImage] = useState<string>();
  const product = products?.find((p) => p.id === id);

  if (!product) return <Shell><p>{error || (products ? "This saree was not found." : "Loading…")}</p></Shell>;
  const saved = wishlist.includes(id);
  const inCart = cart[id] ?? 0;

  return (
    <Shell>
      <div className="grid gap-10 md:grid-cols-2">
        <div>
          <div className="group overflow-hidden border border-gold"><Photo product={product} src={image} /></div>
          <div className="mt-3 flex gap-2">
            {product.images.length > 1 && product.images.map((src) => (
              <button key={src} onClick={() => setImage(src)}><img src={src} alt="" className="h-20 w-16 object-cover" /></button>
            ))}
          </div>
        </div>
        <div>
          <p>{product.category.name}</p>
          <h1 className="font-head text-4xl text-navy">{product.name}</h1>
          <p className="mt-4 text-3xl">{inr(Number(product.price))}</p>
          <p className="mt-2 text-rose">{product.stock === 0 ? "OUT OF STOCK" : product.stock <= 3 ? `Only ${product.stock} left` : "In stock"}</p>
          <p className="mt-6 whitespace-pre-line leading-relaxed">{product.description}</p>
          <div className="mt-8 flex flex-wrap gap-4">
            {product.stock > 0 && <Link to={`/order?product=${id}`} className="bg-gold px-8 py-4 text-navy">Order Now</Link>}
            <button disabled={inCart >= product.stock} onClick={() => setCart({ ...cart, [id]: inCart + 1 })} className="bg-navy px-8 py-4 text-ivory disabled:opacity-50">
              Add to cart{inCart > 0 && ` (${inCart} added)`}
            </button>
            <button aria-pressed={saved} onClick={() => setWishlist(saved ? wishlist.filter((w) => w !== id) : [...wishlist, id])} className="border border-gold px-8 py-4">
              {saved ? "Remove from wishlist" : "Add to wishlist"}
            </button>
          </div>
        </div>
      </div>
    </Shell>
  );
}
