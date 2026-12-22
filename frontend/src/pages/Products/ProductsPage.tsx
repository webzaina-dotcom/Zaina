import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Heart, LayoutGrid, List, ShoppingCart, SlidersHorizontal } from "lucide-react";
import { Photo, Shell } from "../../components/Shop";
import { inr, useProducts, useStored } from "../../services/store";
import { img } from "../../config/site";

const ranges = [["All prices", 0, Infinity], ["Under ₹2,000", 0, 1999], ["₹2,000 – ₹4,000", 2000, 4000], ["₹4,000 – ₹6,000", 4001, 6000], ["Above ₹6,000", 6001, Infinity]] as const;

export default function ProductsPage() {
  const { products, error } = useProducts();
  const [params, setParams] = useSearchParams();
  const category = params.get("category") ?? "";
  const q = (params.get("q") ?? "").toLowerCase();
  const [range, setRange] = useState(0);
  const [sort, setSort] = useState("new");
  const [list, setList] = useState(false);
  const [page, setPage] = useState(1);
  const [cart, setCart] = useStored<Record<string, number>>("zaina-cart", {});
  const [wish, setWish] = useStored<string[]>("zaina-wishlist", []);

  const [, min, max] = ranges[range];
  const items = (products ?? []).filter((p) => (!category || p.category.name === category) && p.name.toLowerCase().includes(q) && Number(p.price) >= min && Number(p.price) <= max);
  if (sort !== "new") items.sort((a, b) => (Number(a.price) - Number(b.price)) * (sort === "low" ? 1 : -1));
  const pages = Math.max(1, Math.ceil(items.length / 12));
  const current = Math.min(page, pages);

  return (
    <Shell full>
      <section className="bg-[#f6d3d0] bg-cover bg-right px-6 py-14 md:px-32" style={{ backgroundImage: `url(${img.banner})` }}>
        <p className="text-xs font-semibold tracking-widest">PREMIUM INDIAN SAREES</p>
        <h1 className="py-2 font-head text-6xl text-[#06172e]">Our Collections</h1>
        <p className="font-script text-3xl text-[#a8691c]">Discover Timeless Elegance</p>
      </section>
      <div className="bg-linear-to-b from-[#f7dcd8] to-[#efd3b5]"><div className="mx-auto grid max-w-6xl gap-8 px-4 py-12 md:grid-cols-[230px_1fr]">
        <aside className="h-fit overflow-hidden rounded-2xl border border-gold bg-white text-sm shadow-xl shadow-[#6d1830]/10">
          <h2 className="flex items-center gap-2 bg-linear-to-r from-[#7c1f3d] to-[#06172e] p-4 text-xl text-white"><SlidersHorizontal size={20} />Refine</h2>
          <div className="space-y-2 p-3">
            {[...new Set(products?.map((p) => p.category.name))].map((n) => (
              <button key={n} onClick={() => { setParams({ category: n }); setPage(1); }}
                className={`flex w-full items-center gap-3 rounded-full border p-1 pr-3 text-left transition hover:translate-x-1 ${n === category ? "border-[#7c1f3d] bg-[#7c1f3d] text-white" : "border-champagne bg-ivory"}`}>
                <img src={products?.find((p) => p.category.name === n)?.images[0] ?? "/assets/img/p1.jpg"} alt="" className="size-10 rounded-full border border-gold object-cover" />{n}
              </button>
            ))}
            <h3 className="border-t border-champagne pt-4 font-head text-lg">Price range</h3>
            {ranges.map(([label], i) => (
              <label key={label} className={`flex gap-2 rounded-lg px-3 py-2 ${range === i ? "bg-champagne/60 font-semibold" : ""}`}>
                <input type="radio" className="accent-[#7c1f3d]" checked={range === i} onChange={() => { setRange(i); setPage(1); }} />{label}</label>
            ))}
            <button onClick={() => { setParams({}); setRange(0); setPage(1); }} className="btn w-full justify-center">Clear filters</button>
          </div>
        </aside>
        <div>
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <p className="mr-auto">Showing {items.length} sarees</p>
            <select aria-label="Sort by" value={sort} onChange={(e) => setSort(e.target.value)} className="rounded-lg border border-champagne bg-white p-2">
              <option value="new">Newest</option><option value="low">Price: low to high</option><option value="high">Price: high to low</option>
            </select>
            <button aria-label="Grid view" aria-pressed={!list} onClick={() => setList(false)}><LayoutGrid /></button>
            <button aria-label="List view" aria-pressed={list} onClick={() => setList(true)}><List /></button>
          </div>
          {error && <p role="alert" className="mt-4 text-rose">{error}</p>}
          <div className={`mt-6 grid gap-7 ${list ? "max-w-sm" : "grid-cols-2 lg:grid-cols-4"}`}>
            {items.slice((current - 1) * 12, current * 12).map((p) => (
              <article key={p.id} className="relative card flex flex-col overflow-hidden rounded-2xl border-2 border-gold bg-[#06172e] text-white shadow-lg">
                <Link to={`/products/${p.id}`} className="group block overflow-hidden border-b-4 border-gold"><Photo product={p} /></Link>
                <button aria-label="Wishlist" onClick={() => setWish(wish.includes(p.id) ? wish.filter((w) => w !== p.id) : [...wish, p.id])} className="absolute top-3 right-3 rounded-full bg-white p-2">
                  <Heart size={18} className={wish.includes(p.id) ? "fill-rose text-rose" : ""} /></button>
                <div className="flex flex-1 flex-col p-4 text-center">
                  <h3 className="font-head text-lg">{p.name}</h3>
                  <p className="my-2 flex-1 text-lg font-semibold text-[#f0c36a]">{inr(Number(p.price))}</p>
                  <button disabled={(cart[p.id] ?? 0) >= p.stock} onClick={() => setCart({ ...cart, [p.id]: (cart[p.id] ?? 0) + 1 })}
                    className="flex w-full justify-center gap-2 rounded-full bg-[#f0c36a] py-2.5 text-xs font-semibold text-[#06172e] transition hover:bg-white disabled:opacity-50">
                    <ShoppingCart size={15} />{p.stock === 0 ? "Out of stock" : "Add to Cart"}</button>
                </div>
              </article>
            ))}
          </div>
          <div className="mt-6 flex justify-center gap-2">
            {Array.from({ length: pages }, (_, i) => <button key={i} onClick={() => setPage(i + 1)} className={`size-9 rounded-full border ${current === i + 1 ? "bg-[#06172e] text-white" : ""}`}>{i + 1}</button>)}
          </div>
        </div>
      </div>
      </div>
    </Shell>
  );
}
