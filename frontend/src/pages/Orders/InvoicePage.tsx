import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { api } from "../../services/api";
import { inr } from "../../services/store";

type Order = { id: string; number: number; total: string; paid: boolean; createdAt: string; coupon: string | null; customer: Record<string, string>; items: { productId: string; quantity: number; price: string; product: { name: string } }[] };

export default function InvoicePage() {
  const { id } = useParams();
  const [order, setOrder] = useState<Order>();
  const [note, setNote] = useState("Loading…");
  useEffect(() => {
    api<Order[]>("/my-orders").then((all) => { const o = all.find((x) => x.id === id); setOrder(o); if (!o) setNote("Invoice not found"); }).catch((e: Error) => setNote(e.message));
  }, [id]);
  if (!order) return <p className="p-10">{note}</p>;
  return (
    <main className="mx-auto max-w-2xl bg-white p-10">
      <h1 className="text-3xl text-navy">ZAINA by Sara</h1>
      <p>Invoice #ZAINA-{String(order.number).padStart(5, "0")} · {new Date(order.createdAt).toLocaleDateString("en-IN")}</p>
      <p className="my-4">{order.customer.name}, {order.customer.mobile}<br />{order.customer.address}, {order.customer.city}, {order.customer.state} - {order.customer.pincode}</p>
      <table className="w-full text-left"><tbody>
        {order.items.map((i) => <tr key={i.productId} className="border-b"><td className="py-2">{i.product.name}</td><td>× {i.quantity}</td><td className="text-right">{inr(Number(i.price) * i.quantity)}</td></tr>)}
      </tbody></table>
      {order.coupon && <p className="mt-2 text-right">Coupon applied: {order.coupon}</p>}
      <p className="mt-3 text-right text-2xl font-bold">Total {inr(Number(order.total))}</p>
      <p className="text-right">{order.paid ? "Paid" : "Payment pending"}</p>
      <button onClick={() => window.print()} className="btn mt-6 print:hidden">Save as PDF / Print</button>
    </main>
  );
}
