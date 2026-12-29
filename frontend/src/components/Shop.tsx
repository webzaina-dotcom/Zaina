import { useEffect, useState, type ReactNode } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { Activity, ArrowUp, Settings, Facebook, Instagram, MessageCircle, Heart, House, Info, LayoutGrid, LogOut, Mail, Menu, Package, Phone, Search, ShoppingCart, Tag, User, X } from "lucide-react";
import { useStored, type Product } from "../services/store";
import { useAdmin } from "./AdminTools";
import { api } from "../services/api";
import { contact, social } from "../config/site";

const links = [["/home", "Home", House], ["/collections", "Collections", LayoutGrid], ["/about", "About", Info],
 ["/offers", "Offers", Tag], ["/contact", "Contact", Phone]] as const;
const bottom = [links[0], links[1], ["/wishlist", "Wishlist", Heart], ["/cart", "Cart", ShoppingCart], ["/account", "Account", User]] as const;
const pill = ({ isActive }: { isActive: boolean }) => `flex items-center gap-2 rounded-full px-3 py-2 ${isActive ? "bg-[#7c1f3d] text-white" : "hover:bg-champagne/50"}`;
const Logo = ({ light }: { light?: boolean }) => (
  <Link to="/home" className="inline-block shrink-0">
    <img src={`/assets/img/logo-${light ? "light" : "dark"}.png`} alt="ZAINA by Sara" className={light ? "w-52" : "w-32 sm:w-44"} />
  </Link>
);

export function Shell({ children, full }: { children: ReactNode; full?: boolean }) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 300);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  const [cart] = useStored<Record<string, number>>("zaina-cart", {});
  const navigate = useNavigate();
  const admin = useAdmin();
  const menu = admin ? [...links, ["/admin/monitor", "Monitor", Activity] as const, ["/admin", "Manage", Settings] as const] : links;
  const count = Object.values(cart).reduce((a, b) => a + b, 0);

  return (
    <div className="min-h-dvh pb-20 lg:pb-0">
      <header className="sticky top-0 z-30 flex items-center gap-3 border-b border-champagne bg-ivory/95 px-4 py-3 backdrop-blur md:gap-5 md:px-8 text-ink">
        <button className="lg:hidden" aria-label="Open menu" onClick={() => setOpen(true)}><Menu /></button>
        <Logo />
        <nav className="mx-auto hidden gap-1 text-[13px] font-medium whitespace-nowrap lg:flex">
          {menu.map(([to, label, Icon]) => <NavLink key={to} to={to} end className={pill}><Icon size={16} />{label}</NavLink>)}
        </nav>
        <form onSubmit={(e) => { e.preventDefault(); navigate(`/collections?q=${encodeURIComponent(search)}`); }}
          className="ml-auto flex min-w-0 items-center rounded-full border border-champagne bg-white px-3 py-2 lg:hidden 2xl:ml-0 2xl:flex">
          <input aria-label="Search sarees" placeholder="Search sarees..." value={search} onChange={(e) => setSearch(e.target.value)} className="w-24 min-w-0 text-sm outline-none sm:w-40" />
          <button aria-label="Search"><Search size={18} /></button>
        </form>
        <Link to="/wishlist" aria-label="Wishlist" className="lg:ml-auto 2xl:ml-0 hidden sm:block"><Heart /></Link>
        <Link to="/cart" aria-label="Cart" className="relative hidden sm:block"><ShoppingCart />
          <span className="absolute -top-2 -right-2 rounded-full bg-[#7c1f3d] px-1.5 text-[10px] text-white">{count}</span></Link>
        <Link to="/account" aria-label="Account" className="hidden sm:block"><User /></Link>
      </header>

      {open && (
        <div className="fixed inset-0 z-40 bg-black/40" onClick={() => setOpen(false)}>
          <aside className="h-full w-72 overflow-y-auto bg-[#fdf1ec] p-5" onClick={(e) => e.stopPropagation()}>
            <button aria-label="Close menu" onClick={() => setOpen(false)}><X /></button>
            <nav className="mt-4 space-y-1" onClick={() => setOpen(false)}>
              {[...menu, ["/wishlist", "Wishlist", Heart] as const, ["/cart", "Cart", ShoppingCart] as const, ["/my-orders", "My orders", Package] as const, ["/login", "Login", User] as const]
                .map(([to, label, Icon]) => <NavLink key={to} to={to} end className={pill}><Icon size={18} />{label}</NavLink>)}
              <button className="flex gap-2 px-4 py-2" onClick={() => api("/auth/logout", undefined, "POST").then(() => navigate("/login")).catch(() => window.location.reload())}><LogOut size={18} />Logout</button>
            </nav>
          </aside>
        </div>
      )}

      <main className={`page-in ${full ? "" : "mx-auto max-w-6xl px-4 py-12"}`}>{children}</main>

      <footer className="bg-[#06172e] text-sm text-white">
        <div className="mx-auto grid max-w-7xl gap-10 px-6 py-12 text-center md:grid-cols-3 md:text-left">
          <div className="flex flex-col items-center gap-3 md:items-start"><Logo light /><p>Weaving Dreams</p></div>
          <div className="space-y-2"><h3 className="font-semibold text-[#f0c36a]">Quick Links</h3>
            {[["/home", "Home"], ["/collections", "Collections"], ["/about", "About"], ["/contact", "Contact"], ["/policies", "Policies"]].map(([to, label]) => <Link key={to} to={to} className="block hover:text-[#f0c36a]">{label}</Link>)}</div>
          <div className="flex flex-col items-center gap-3 md:items-start"><h3 className="font-semibold text-[#f0c36a]">Follow Us</h3>
            <p className="flex items-center gap-2"><Mail size={16} />{contact.email}</p>
            <p className="flex items-center gap-2"><Phone size={16} />{contact.phone}</p>
            <div className="flex gap-3">{([["Instagram", social.instagram, Instagram], ["Facebook", social.facebook, Facebook], ["WhatsApp", social.whatsapp, MessageCircle]] as const).map(([label, href, Icon]) =>
              <a key={label} href={href} target="_blank" rel="noreferrer" aria-label={label} className="grid size-10 place-items-center rounded-full border border-[#f0c36a] transition hover:-translate-y-1 hover:bg-[#f0c36a] hover:text-navy"><Icon size={18} /></a>)}</div></div>
        </div>
        <p className="border-t border-white/15 py-4 text-center text-xs">© 2026 ZAINA by Sara. All Rights Reserved.</p>
      </footer>

      {scrolled && <button aria-label="Back to top" onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
        className="fixed right-4 bottom-24 z-20 grid size-12 place-items-center rounded-full bg-[#d9a247] text-white shadow-xl transition hover:-translate-y-1 lg:bottom-6"><ArrowUp /></button>}

      <nav className="fixed inset-x-0 bottom-0 z-30 flex justify-around border-t border-champagne bg-ivory pt-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))] text-[11px] shadow lg:hidden">
        {bottom.map(([to, label, Icon]) => <NavLink key={to} to={to} className={({ isActive }) => `flex flex-col items-center ${isActive ? "text-[#7c1f3d]" : ""}`}><Icon size={22} />{label}</NavLink>)}
      </nav>
    </div>
  );
}

export function Photo({ product, src }: { product: Product; src?: string }) {
  const url = src ?? product.images[0];
  return url ? <img src={url} alt={product.name} loading="lazy" className="aspect-[3/4] w-full object-cover transition-transform duration-700 group-hover:scale-105" />
    : <div className="grid aspect-[3/4] place-content-center bg-champagne font-script text-4xl text-navy">ZAINA</div>;
}
