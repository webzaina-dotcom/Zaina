import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api } from "../../services/api";

type Category = { id: string; name: string };
type Product = { id: string; name: string; description: string; price: string; stock: number; categoryId: string; images: string[]; category: Category };
const box = "w-full border border-champagne bg-white p-3";

export default function AdminPage() {
  const navigate = useNavigate();
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [editing, setEditing] = useState<Product | null>(null);
  const [error, setError] = useState("");

  const load = async () => {
    setCategories(await api<Category[]>("/categories"));
    setProducts(await api<Product[]>("/products"));
  };

  useEffect(() => {
    api<{ role: string } | null>("/auth/me")
      .then((me) => (!me || me.role === "CUSTOMER" ? navigate("/admin/login") : load()))
      .catch((e: Error) => setError(e.message));
  }, []);

  const run = async (action: () => Promise<unknown>) => {
    setError("");
    try { await action(); await load(); return true; }
    catch (e) { setError((e as Error).message); return false; }
  };

  const addCategory = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    if (await run(() => api("/categories", Object.fromEntries(new FormData(form))))) form.reset();
  };

  const save = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const { image, ...data } = Object.fromEntries(new FormData(form));
    const first = String(image).trim();
    const body = { ...data, images: [...(first ? [first] : []), ...(editing?.images.slice(1) ?? [])] };
    const ok = await run(() => editing ? api(`/products/${editing.id}`, body, "PUT") : api("/products", body));
    if (ok) { form.reset(); setEditing(null); }
  };

  const status = (n: number) => (n === 0 ? "Out of stock" : n <= 3 ? "Low stock" : "In stock");

  return (
    <div className="grid min-h-dvh md:grid-cols-[220px_1fr]">
      <aside className="bg-navy p-6 text-ivory">
        <p className="font-script text-4xl text-gold">ZAINA</p>
        <p>Admin</p>
        <Link to="/admin/orders" className="underline">Orders</Link>
        <p className="mt-6 text-sm">Products: {products.length}</p>
        <p className="text-sm">Out of stock: {products.filter((p) => p.stock === 0).length}</p>
        <button className="mt-6 underline" onClick={async () => { await run(() => api("/auth/logout", undefined, "POST")); navigate("/admin/login"); }}>Logout</button>
      </aside>

      <main className="min-w-0 space-y-10 p-6">
        {error && <p role="alert" className="text-rose">{error}</p>}
        <section>
          <h2 className="font-head text-3xl text-navy">Categories</h2>
          <form onSubmit={addCategory} className="mt-4 flex gap-3">
            <input name="name" required placeholder="Category name" aria-label="Category name" className={box} />
            <button className="bg-navy px-6 text-ivory">Add</button>
          </form>
          <ul className="mt-3 flex flex-wrap gap-2">
            {categories.map((c) => (
              <li key={c.id} className="border border-gold px-3 py-1">
                {c.name}{" "}
                <button aria-label={`Delete ${c.name}`} onClick={() => window.confirm(`Delete ${c.name}?`) && run(() => api(`/categories/${c.id}`, undefined, "DELETE"))}>×</button>
              </li>
            ))}
          </ul>
        </section>

        <section>
          <h2 className="font-head text-3xl text-navy">{editing ? "Edit product" : "Add product"}</h2>
          <form key={editing?.id ?? "new"} onSubmit={save} className="mt-4 grid gap-3 md:grid-cols-2">
            <input name="name" required placeholder="Name" aria-label="Name" defaultValue={editing?.name} className={box} />
            <select name="categoryId" required aria-label="Category" defaultValue={editing?.categoryId ?? ""} className={box}>
              <option value="" disabled>Select category</option>
              {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            <input name="price" type="number" min="1" step="0.01" required placeholder="Price (₹)" aria-label="Price" defaultValue={editing?.price} className={box} />
            <input name="stock" type="number" min="0" required placeholder="Stock" aria-label="Stock" defaultValue={editing?.stock} className={box} />
            <input name="image" placeholder="Image path, e.g. /assets/c1.jpg" aria-label="Image path" defaultValue={editing?.images[0]} className={`${box} md:col-span-2`} />
            <textarea name="description" required minLength={5} placeholder="Description" aria-label="Description" defaultValue={editing?.description} className={`${box} md:col-span-2`} />
            <button className="bg-navy py-3 text-ivory">{editing ? "Save changes" : "Add product"}</button>
            {editing && <button type="button" onClick={() => setEditing(null)} className="border border-gold">Cancel</button>}
          </form>
        </section>

        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead><tr><th>Product</th><th>Category</th><th>Price</th><th>Stock</th><th>Actions</th></tr></thead>
            <tbody>
              {products.map((p) => (
                <tr key={p.id} className="border-t border-champagne">
                  <td className="py-3">{p.name}</td><td>{p.category.name}</td><td>₹{p.price}</td>
                  <td>{p.stock} ({status(p.stock)})</td>
                  <td className="space-x-3">
                    <button className="underline" onClick={() => setEditing(p)}>Edit</button>
                    <button className="underline" onClick={() => window.confirm(`Delete ${p.name}?`) && run(() => api(`/products/${p.id}`, undefined, "DELETE"))}>Delete</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </main>
    </div>
  );
}
