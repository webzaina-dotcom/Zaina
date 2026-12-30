import { useSiteImage } from "../../components/SiteImage";
import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Heart, LayoutGrid, List, ShoppingCart, SlidersHorizontal } from "lucide-react";
import { Photo, Shell } from "../../components/Shop";
import { AdminTools } from "../../components/AdminTools";
import { inr, useProducts, useStored } from "../../services/store";
import { img } from "../../config/site";

const ranges = [["All prices", 0, Infinity], ["Under ₹2,000", 0, 1999], ["₹2,000 – ₹4,000", 2000, 4000], ["₹4,000 – ₹6,000", 4001, 6000], ["Above ₹6,000", 6001, Infinity]] as const;

export default function ProductsPage() {
  const [banner, bannerButton] = useSiteImage("banner");
  const { products, error } = useProducts();
  const [params, setParams] = useSearchParams();
  const category = params.get("category") ?? "";
  const q = (params.get("q") ?? "").toLowerCase();
  const [range, setRange] = useState(0);
  const [sort, setSort] = useState("new");
  const [list, setList] = useState(false);
  const [filters, setFilters] = useState(false);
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
      <section className="relative bg-[#f6d3d0] bg-cover bg-right px-6 py-20 md:px-32 md:py-28" style={{ backgroundImage: `url(${banner})` }}>
        {bannerButton}
                <p className="text-xs font-semibold tracking-widest">PREMIUM INDIAN SAREES</p>
        <h1 className="py-2 font-head text-6xl text-[#06172e]">Our Collections</h1>
        <p className="font-script text-3xl text-[#7c1f3d]">Discover Timeless Elegance</p>
      </section>
      <div className="zari shadow-lg" />
      <div className="bg-linear-to-b from-[#f7dcd8] to-[#efd3b5]"><div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 md:grid-cols-[280px_1fr]">
        <button aria-expanded={filters} onClick={() => setFilters(!filters)} className="flex items-center gap-2 justify-self-start rounded-full bg-white px-5 py-2 text-sm font-semibold text-[#7c1f3d] shadow-lg md:hidden"><SlidersHorizontal size={16} />Filters</button>
        <aside className={`${filters ? "block" : "hidden"} md:block h-fit overflow-hidden rounded-3xl bg-white/80 text-[13px] font-medium shadow-xl backdrop-blur`}>
          <h2 className="flex items-center gap-2 border-b border-champagne p-5 !font-sans text-sm font-semibold uppercase tracking-[0.25em] text-[#7c1f3d]"><SlidersHorizontal size={20} />Refine</h2>
          <div className="space-y-2 p-3">
            {[...new Set(products?.map((p) => p.category.name))].map((n) => (
              <button key={n} onClick={() => { setParams({ category: n }); setPage(1); }}
                className={`flex w-full items-center gap-3 rounded-full border p-1 pr-3 text-left transition hover:translate-x-1 ${n === category ? "border-[#7c1f3d] bg-[#7c1f3d] text-white" : "border-champagne bg-ivory"}`}>
                <img src={products?.find((p) => p.category.name === n)?.images[0] ?? "/assets/img/p1.jpg"} alt="" className="size-10 rounded-full border border-gold object-cover" />{n}
              </button>
            ))}
            <h3 className="border-t border-champagne pt-4 text-xs font-semibold uppercase tracking-[0.2em] text-navy/60">Price range</h3>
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
            <label className="flex items-center gap-2 rounded-full bg-white py-2 pr-3 pl-5 shadow-lg"><span className="text-[10px] font-semibold uppercase tracking-widest text-navy/50">Sort</span>
              <select aria-label="Sort by" value={sort} onChange={(e) => setSort(e.target.value)} className="cursor-pointer bg-transparent font-semibold text-navy">
                <option value="new">Newest</option><option value="low">Price: low to high</option><option value="high">Price: high to low</option>
              </select></label>
            <div className="flex gap-1 rounded-full bg-white p-1 shadow-lg">
              {([["Grid view", false, LayoutGrid], ["List view", true, List]] as const).map(([name, value, Icon]) => (
                <button key={name} aria-label={name} aria-pressed={list === value} onClick={() => setList(value)} className={`grid size-9 place-items-center rounded-full ${list === value ? "bg-[#7c1f3d] text-white" : "text-navy"}`}><Icon size={18} /></button>))}
            </div>
          </div>
          {error && <p role="alert" className="mt-4 text-rose">{error}</p>}
          <div className={`mt-6 grid ${list ? "gap-3" : "grid-cols-2 gap-3 sm:gap-7 lg:grid-cols-3"}`}>
            {items.slice((current - 1) * 12, current * 12).map((p) => list ? (
              <article key={p.id} className="rounded-2xl bg-white p-3 shadow-md">
                <div className="flex items-center gap-3">
                  <Link to={`/products/${p.id}`} className="flex min-w-0 flex-1 items-center gap-3">
                    <img src={p.images[0]} alt="" loading="lazy" className="size-14 shrink-0 rounded-full border border-champagne object-cover object-top" />
                    <span className="min-w-0"><span className="block text-[11px] text-navy/50">{p.stock ? `${p.stock} in stock` : "Out of stock"}</span><span className="block truncate text-sm font-semibold text-teal-700">{p.name}</span><span className="block truncate text-xs text-navy/60">{p.category.name}</span></span>
                  </Link>
                  <b className="text-sm text-navy">{inr(Number(p.price))}</b>
                  <button aria-label={`Add ${p.name} to cart`} disabled={(cart[p.id] ?? 0) >= p.stock} onClick={() => setCart({ ...cart, [p.id]: (cart[p.id] ?? 0) + 1 })} className="grid size-9 shrink-0 place-items-center rounded-full bg-emerald-600 text-white disabled:opacity-40"><ShoppingCart size={15} /></button>
                </div>
                <AdminTools product={p} />
              </article>
            ) : (
              <article key={p.id} className="card group relative aspect-[3/4] overflow-hidden rounded-3xl sm:rounded-[2.5rem] text-white shadow-2xl">
                <Link to={`/products/${p.id}`} aria-label={p.name}><img src={p.images[0]} alt={p.name} loading="lazy" className="size-full object-cover transition-transform duration-700 group-hover:scale-110" /></Link>
                <button aria-label="Wishlist" aria-pressed={wish.includes(p.id)} onClick={() => setWish(wish.includes(p.id) ? wish.filter((w) => w !== p.id) : [...wish, p.id])} className="absolute top-2 right-2 z-10 grid size-9 sm:top-4 sm:right-4 sm:size-12 place-items-center rounded-full bg-black/30 backdrop-blur">
                  <Heart size={20} className={wish.includes(p.id) ? "fill-rose text-rose" : ""} /></button>
                <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-linear-to-t from-black via-black/70 to-transparent p-2.5 pt-10 sm:p-5 sm:pt-20 [&_button]:pointer-events-auto">
                  <h3 className="line-clamp-2 text-xs font-medium leading-snug sm:text-lg sm:tracking-wide">{p.name}</h3>
                  <p className="text-[11px] sm:text-sm"><span className="hidden sm:inline">{p.category.name} · </span>{inr(Number(p.price))}</p>
                  <button disabled={(cart[p.id] ?? 0) >= p.stock} onClick={() => setCart({ ...cart, [p.id]: (cart[p.id] ?? 0) + 1 })} className="mt-2 flex items-center gap-1.5 whitespace-nowrap rounded-full bg-emerald-600 px-3 py-1.5 text-[11px] sm:mt-3 sm:gap-2 sm:px-5 sm:py-2 sm:text-xs font-semibold text-white disabled:opacity-60">
                    <ShoppingCart size={15} />{p.stock === 0 ? "Out of stock" : "Add to cart"}</button>
                  <AdminTools product={p} />
                </div>
              </article>
            ))}
          </div>
          <AdminTools />
          <div className="mt-6 flex justify-center gap-2">
            {Array.from({ length: pages }, (_, i) => <button key={i} onClick={() => setPage(i + 1)} className={`size-9 rounded-full border ${current === i + 1 ? "bg-[#06172e] text-white" : ""}`}>{i + 1}</button>)}
          </div>
        </div>
      </div>
      </div>
    </Shell>
  );
}
