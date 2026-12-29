import { useState, type FormEvent } from "react";
import { Mail, MapPin, Phone } from "lucide-react";
import { Shell } from "../../components/Shop";
import { api } from "../../services/api";
import { contact } from "../../config/site";

export default function ContactPage() {
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const send = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault(); const form = e.currentTarget; setBusy(true); setNote("");
    try { await api("/contact", Object.fromEntries(new FormData(form))); form.reset(); setNote("Message sent. We’ll reply by email."); }
    catch (err) { setNote((err as Error).message); }
    finally { setBusy(false); }
  };
  const box = "w-full rounded-xl border border-champagne bg-ivory p-3";
  return (
    <Shell>
      <div className="grid overflow-hidden rounded-[2rem] bg-white shadow-2xl md:grid-cols-[2fr_3fr]">
        <div className="space-y-6 bg-linear-to-br from-[#4a1745] to-navy p-8 text-white">
          <h1 className="text-4xl">Let’s talk</h1><p>Doubts about a saree or an order? Write to us.</p>
          {([[Phone, contact.phone], [Mail, contact.email], [MapPin, contact.city]] as const).map(([Icon, v]) => <p key={v} className="flex items-center gap-3"><span className="rounded-full bg-white/15 p-3"><Icon size={18} /></span>{v}</p>)}
        </div>
        <form onSubmit={send} className="space-y-3 p-8">
          <input name="name" required minLength={2} placeholder="Your name" aria-label="Your name" className={box} />
          <input name="email" type="email" required placeholder="Email" aria-label="Email" className={box} />
          <input name="subject" required minLength={3} placeholder="Subject" aria-label="Subject" className={box} />
          <textarea name="message" required minLength={10} rows={5} placeholder="How can we help?" aria-label="Message" className={box} />
          <button disabled={busy} className="btn w-full justify-center">{busy ? "Sending…" : "Send message"}</button>
          {note && <p role="status" className="text-center text-sm">{note}</p>}
        </form>
      </div>
    </Shell>
  );
}
