import { useEffect, useState, type FormEvent } from "react";
import { createPortal } from "react-dom";
import { Pencil, Trash2 } from "lucide-react";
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
const box = "w-full rounded border border-champagne p-2";

// Add a saree (no product) or edit, stock-out and delete one
export function AdminTools({ product }: { product?: Product }) {
  const admin = useAdmin();
  const [categories, setCategories] = useState<Category[]>();
  if (!admin) return null;
  const open = () => api<Category[]>("/categories").then(setCategories).catch((e: Error) => window.alert(e.message));
  const body = (p: Product & { categoryId?: string }) => ({ name: p.name, description: p.description, price: p.price, stock: p.stock, images: p.images, categoryId: p.categoryId });
  const save = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const { image, ...data } = Object.fromEntries(new FormData(e.currentTarget));
    const images = [String(image).trim(), ...(product?.images.slice(1) ?? [])].filter(Boolean);
    run(() => api(product ? `/products/${product.id}` : "/products", { ...data, images }, product ? "PUT" : "POST"));
  };
  return (
    <div className="flex items-center justify-center gap-3 p-2 text-xs text-navy">
      {!product && <button onClick={open} className="btn">+ Add saree</button>}
      {product && <>
        <button aria-label="Edit" title="Edit" onClick={open} className="icon-btn"><Pencil size={16} /></button>
        <button className="rounded-full border border-gold bg-white px-4 py-2 font-semibold" onClick={() => {
          const stock = product.stock > 0 ? 0 : Number(window.prompt("How many are in stock now?", "5"));
          if (product.stock > 0 || stock > 0) run(() => api(`/products/${product.id}`, { ...body(product), stock }, "PUT"));
        }}>{product.stock > 0 ? "Out of stock" : "Restock"}</button>
        <button aria-label="Delete" title="Delete" onClick={() => window.confirm(`Delete ${product.name}?`) && run(() => api(`/products/${product.id}`, undefined, "DELETE"))} className="icon-btn text-rose"><Trash2 size={16} /></button>
      </>}
      {categories && createPortal(
        <div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-black/50 p-4">
          <form onSubmit={save} className="w-full max-w-md space-y-2 rounded-2xl bg-ivory p-5 text-left text-sm">
            <input name="name" aria-label="Name" placeholder="Saree name" required minLength={2} defaultValue={product?.name} className={box} />
            <textarea name="description" aria-label="Description" placeholder="Description" required minLength={5} defaultValue={product?.description} className={box} />
            <input name="price" aria-label="Price" placeholder="Price" type="number" min="1" step="0.01" required defaultValue={product?.price} className={box} />
            <input name="stock" aria-label="Stock" placeholder="Stock" type="number" min="0" required defaultValue={product?.stock} className={box} />
            <select name="categoryId" aria-label="Collection" required defaultValue={categories.find((c) => c.name === product?.category.name)?.id} className={box}>
              {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            <input name="image" aria-label="Image link" placeholder="Image link" defaultValue={product?.images[0]} className={box} />
            <label className="block">Or upload a photo<input type="file" accept="image/*" className={box} onChange={(e) => { const f = e.target.files?.[0]; const form = e.target.form; if (f && form) shrink(f).then((d) => ((form.elements.namedItem("image") as HTMLInputElement).value = d)); }} /></label>
            <button className="btn">Save</button> <button type="button" onClick={() => setCategories(undefined)} className="px-4 underline">Cancel</button>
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
  return <button onClick={name ? remove : add} className="mx-auto mt-2 block rounded-full border border-gold bg-white px-4 py-1 text-xs text-navy">{name ? "Delete collection" : "+ Add collection"}</button>;
}
