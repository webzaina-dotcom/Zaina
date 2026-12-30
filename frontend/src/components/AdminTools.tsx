import { useEffect, useRef, useState, type FormEvent } from "react";
import { createPortal } from "react-dom";
import { ImagePlus, Pencil, Trash2 } from "lucide-react";
import { shrink } from "../services/track";
import { api } from "../services/api";
import type { Product } from "../services/store";

let known = false; // remembered so admin links do not flicker between pages
export function useAdmin() {
  const [admin, setAdmin] = useState(known);
  useEffect(() => { api<{ role: string } | null>("/auth/me").then((me) => setAdmin((known = !!me && me.role !== "CUSTOMER"))).catch(() => {}); }, []);
  return admin;
}
type Category = { id: string; name: string };
const run = (action: () => Promise<unknown>) => action().then(() => window.location.reload()).catch((e: Error) => window.alert(e.message));
const box = "w-full rounded-xl border border-champagne bg-white p-3";

// Add a saree (no product) or edit, stock-out and delete one
export function AdminTools({ product }: { product?: Product }) {
  const admin = useAdmin();
  const [categories, setCategories] = useState<Category[]>();
  const busy = useRef(false); // stops a second click saving the saree twice
  const [saving, setSaving] = useState(false);
  const [photo, setPhoto] = useState("");
  const [stock, setStock] = useState(1);
  if (!admin) return null;
  const open = () => (setPhoto(product?.images[0] ?? ""), setStock(product?.stock ?? 1), setSaving(false), busy.current = false),
    load = () => api<Category[]>("/categories").then(setCategories).catch((e: Error) => window.alert(e.message));
  const show = () => { open(); load(); };
  const body = (p: Product & { categoryId?: string }) => ({ name: p.name, description: p.description, price: p.price, stock: p.stock, images: p.images, categoryId: p.categoryId });
  const save = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (busy.current) return;
    if (!photo) { window.alert("Upload a saree photo"); return; }
    const data = Object.fromEntries(new FormData(e.currentTarget));
    busy.current = true; setSaving(true);
    api(product ? `/products/${product.id}` : "/products", { ...data, images: [photo, ...(product?.images.slice(1) ?? [])] }, product ? "PUT" : "POST")
      .then(() => window.location.reload()).catch((x: Error) => { busy.current = false; setSaving(false); window.alert(x.message); });
  };
  return (
    <div className="flex items-center justify-center gap-3 p-2 text-xs text-navy">
      {!product && <button onClick={show} className="btn">+ Add saree</button>}
      {product && <>
        <button aria-label="Edit" title="Edit" onClick={show} className="icon-btn !border-0 !bg-blue-600 text-white"><Pencil size={16} /></button>
        <button className="rounded-full bg-orange-600 px-4 py-2 font-semibold text-white" onClick={() => {
          const stock = product.stock > 0 ? 0 : Number(window.prompt("How many are in stock now?", "5"));
          if (product.stock > 0 || stock > 0) run(() => api(`/products/${product.id}`, { ...body(product), stock }, "PUT"));
        }}>{product.stock > 0 ? "Out of stock" : "Restock"}</button>
        <button aria-label="Delete" title="Delete" onClick={() => window.confirm(`Delete ${product.name}?`) && run(() => api(`/products/${product.id}`, undefined, "DELETE"))} className="icon-btn !border-0 !bg-red-600 text-white"><Trash2 size={16} /></button>
      </>}
      {categories && createPortal(
        <div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-black/50 p-4">
          <form onSubmit={save} className="w-full max-w-md space-y-2 my-auto rounded-3xl border-t-8 border-[#7c1f3d] bg-ivory p-6 text-left text-sm shadow-2xl">
            <h2 className="pb-2 text-2xl text-navy">{product ? "Edit saree" : "New saree"}</h2>
            <input name="name" aria-label="Name" placeholder="Saree name" required minLength={2} defaultValue={product?.name} className={box} />
            <textarea name="description" aria-label="Description" placeholder="Description" required minLength={5} defaultValue={product?.description} className={box} />
            <input name="price" aria-label="Price" placeholder="Price" type="number" min="1" step="0.01" required defaultValue={product?.price} className={box} />
            <div className="flex items-center justify-between rounded-xl border border-champagne bg-white p-2"><span className="pl-2">Stock</span>
              <div className="flex items-center gap-2">
                <button type="button" aria-label="Decrease stock" className="icon-btn" onClick={() => setStock(Math.max(0, stock - 1))}>−</button>
                <input name="stock" aria-label="Stock" inputMode="numeric" value={stock} onChange={(e) => setStock(Number(e.target.value.replace(/\D/g, "")))} className="w-16 text-center font-semibold" />
                <button type="button" aria-label="Increase stock" className="icon-btn" onClick={() => setStock(stock + 1)}>+</button>
              </div></div>
            <select name="categoryId" aria-label="Collection" required defaultValue={categories.find((c) => c.name === product?.category.name)?.id} className={box}>
              {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            <label className="block cursor-pointer rounded-2xl border-2 border-dashed border-gold bg-white p-4 text-center">
              {photo ? <img src={photo} alt="Preview" className="mx-auto h-40 rounded-xl object-cover" /> : <ImagePlus className="mx-auto" />}
              <span className="mt-2 block text-xs">Upload photo · best 900 × 1200</span>
              <input type="file" accept="image/*" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) shrink(f, 1100).then(setPhoto); }} />
            </label>
            <button disabled={saving} className="btn disabled:opacity-60">{saving ? "Saving…" : "Save saree"}</button> <button type="button" onClick={() => setCategories(undefined)} className="px-4 underline">Cancel</button>
          </form>
        </div>,
        document.body,
      )}
    </div>
  );
}

export function CollectionTools({ name }: { name?: string }) {
  const admin = useAdmin();
  if (!admin) return null;
  const add = () => { const n = window.prompt("New collection name"); if (n) run(() => api("/categories", { name: n })); };
  const remove = () => window.confirm(`Delete ${name}?`) && run(async () => {
    const found = (await api<Category[]>("/categories")).find((c) => c.name === name);
    if (!found) throw new Error("This is a sample card. Add your own collection first.");
    await api(`/categories/${found.id}`, undefined, "DELETE");
  });
  return <button onClick={name ? remove : add} className={`mx-auto mt-3 block rounded-full px-7 py-3 text-sm font-semibold text-white shadow-lg ${name ? "bg-[#9f1d45]" : "bg-teal-700"}`}>{name ? "Delete collection" : "+ Add collection"}</button>;
}
