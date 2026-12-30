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
  const number = `ZAINA-${String(order.number).padStart(5, "0")}`;
  const savePdf = async () => {
    try {
      const [{ toPng }, { jsPDF }] = await Promise.all([import("html-to-image"), import("jspdf")]);
      const bill = document.getElementById("bill")!;
      const data = await toPng(bill, { pixelRatio: 2, backgroundColor: "#ffffff" });
      const pdf = new jsPDF({ unit: "mm", format: "a4" });
      const scale = Math.min(190 / bill.offsetWidth, 277 / bill.offsetHeight);
      pdf.addImage(data, "PNG", (210 - bill.offsetWidth * scale) / 2, 10, bill.offsetWidth * scale, bill.offsetHeight * scale);
      pdf.save(`${number}.pdf`);
    } catch { window.alert("Could not create the PDF. Use Print and choose Save as PDF."); }
  };
  const items = order.items.reduce((sum, i) => sum + Number(i.price) * i.quantity, 0);
  const off = items - Number(order.total);
  return (
    <main className="min-h-dvh px-4 py-10 print:p-8">
      <div id="bill" className="mx-auto max-w-2xl border border-champagne bg-white text-sm">
        <header className="!bg-[#06172e] flex items-center justify-between gap-4 p-6 text-white">
          <div><h1 className="text-3xl">ZAINA by Sara</h1><p className="text-xs tracking-[0.3em]">WEAVING DREAMS</p></div>
          <p className="text-right"><b className="text-lg">INVOICE</b><br />#{number}<br />{new Date(order.createdAt).toLocaleDateString("en-IN")}</p>
        </header>
        <div className="zari" />
        <div className="flex flex-wrap justify-between gap-4 p-6">
          <p><b>Bill to</b><br />{order.customer.name}<br />{order.customer.mobile}<br />{order.customer.address}<br />{order.customer.city}, {order.customer.state} - {order.customer.pincode}</p>
          <p className={`h-fit rounded-full px-4 py-1 text-xs font-semibold ${order.paid ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"}`}>{order.paid ? "PAID" : "PAYMENT PENDING"}</p>
        </div>
        <div className="px-6"><table className="w-full text-left">
          <thead><tr className="bg-ivory"><th className="p-2">Item</th><th className="p-2 text-center">Qty</th><th className="p-2 text-right">Price</th><th className="p-2 text-right">Amount</th></tr></thead>
          <tbody>{order.items.map((i) => <tr key={i.productId} className="border-b border-champagne"><td className="p-2">{i.product.name}</td><td className="p-2 text-center">{i.quantity}</td><td className="p-2 text-right">{inr(Number(i.price))}</td><td className="p-2 text-right">{inr(Number(i.price) * i.quantity)}</td></tr>)}</tbody>
        </table></div>
        <div className="ml-auto w-72 space-y-1 p-6">
          <p className="flex justify-between"><span>Subtotal</span><span>{inr(items)}</span></p>
          {off > 0 && <p className="flex justify-between"><span>Discount {order.coupon}</span><span>−{inr(off)}</span></p>}
          <p className="flex justify-between border-t-2 border-navy pt-2 text-xl font-bold"><span>Total</span><span>{inr(Number(order.total))}</span></p>
        </div>
        <p className="border-t border-dashed border-gold p-4 text-center text-xs">Thank you for shopping with ZAINA by Sara.</p>
      </div>
      <div className="mt-6 flex justify-center gap-4 print:hidden">
        <button onClick={savePdf} className="btn">Save PDF</button>
        <button onClick={() => window.print()} className="rounded-full border-2 border-navy bg-white px-8 py-3 text-sm font-semibold text-navy">Print bill</button>
      </div>
    </main>
  );
}
