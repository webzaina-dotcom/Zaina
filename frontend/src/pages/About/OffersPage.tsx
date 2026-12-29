import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Shell } from "../../components/Shop";
import { api } from "../../services/api";
import { toast } from "../../services/track";

export default function OffersPage() {
  const [list, setList] = useState<{ code: string; percent: number }[]>([]);
  useEffect(() => { api<{ code: string; percent: number }[]>("/coupons").then(setList).catch(() => {}); }, []);
  return (
    <Shell>
      <div className="rounded-[2.5rem] bg-linear-to-r from-[#4a1745] to-[#a3274f] p-12 text-center text-white"><p className="font-script text-4xl">Festive joy</p><h1 className="text-5xl">Offers</h1></div>
      {!list.length && <p className="mt-10 text-center">No offers right now. <Link to="/collections" className="underline">Browse sarees</Link></p>}
      <div className="mt-8 grid gap-6 md:grid-cols-3">{list.map((c) => (
        <div key={c.code} className="card rounded-3xl border-2 border-dashed border-gold bg-white p-8 text-center">
          <p className="text-5xl font-bold text-[#7c1f3d]">{c.percent}%</p><p>off your order</p>
          <button className="btn mt-4" onClick={() => navigator.clipboard.writeText(c.code).then(() => toast("Code copied"))}>{c.code}</button>
        </div>))}</div>
    </Shell>
  );
}
