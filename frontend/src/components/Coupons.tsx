import { useEffect, useState, type FormEvent } from "react";
import { api } from "../services/api";

export function Coupons() {
  const [list, setList] = useState<{ code: string; percent: number }[]>([]);
  const [note, setNote] = useState("");
  const load = () => api<{ code: string; percent: number }[]>("/coupons").then(setList).catch((e: Error) => setNote(e.message));
  useEffect(() => { load(); }, []);
  const add = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault(); const form = e.currentTarget; setNote("");
    try { await api("/coupons", Object.fromEntries(new FormData(form))); form.reset(); load(); } catch (err) { setNote((err as Error).message); }
  };
  return (
    <section className="mt-10 rounded-3xl bg-white p-6 shadow">
      <h2 className="mb-3 text-2xl text-navy">Coupons</h2>
      <form onSubmit={add} className="flex flex-wrap gap-3">
        <input name="code" required minLength={3} placeholder="Code" aria-label="Code" className="rounded-xl border border-champagne p-3" />
        <input name="percent" type="number" min="1" max="90" required placeholder="% off" aria-label="Percent" className="w-28 rounded-xl border border-champagne p-3" />
        <button className="btn">Add coupon</button>
      </form>
      {note && <p role="alert" className="text-rose">{note}</p>}
      <div className="mt-3 flex flex-wrap gap-2">{list.map((c) => <button key={c.code} title="Remove" onClick={() => api(`/coupons/${c.code}`, undefined, "DELETE").then(load)} className="rounded-full border border-gold px-4 py-2 text-sm">{c.code} · {c.percent}% ×</button>)}</div>
    </section>
  );
}
