import { Shell } from "../../components/Shop";

// Replace text in [square brackets] with the boutique's real details
export const pages = {
  about: ["About us", [
    ["Our story", "ZAINA by Sara is a saree boutique celebrating Indian fashion and craftsmanship."],
    ["Our vision", "To make the saree feel personal, for daily wear and for life's big days."],
    ["Our promise", "Honest product details and careful personal service."],
  ]],
  craft: ["Our craft", [
    ["Kanchipuram silk", "Woven in Tamil Nadu, known for rich silk, zari and contrast borders."],
    ["Banarasi silk", "Woven around Varanasi, known for brocade and detailed motifs."],
    ["Styling", "Pair heavy silks with simple jewellery, or light drapes with a statement blouse."],
  ]],
  contact: ["Contact", [
    ["Phone and WhatsApp", "+91 96770 04838"],
    ["Email", "zainabysara@gmail.com"],
    ["Visit", "[Add boutique address and business hours]"],
  ]],
  offers: ["Offers", [["Current offers", "[Add current offers]"]]],
  blog: ["Blog", [["Latest stories", "[Add your first article]"]]],
  policies: ["Policies and FAQ", [
    ["Delivery", "[Add delivery areas, charges and timelines]"],
    ["Returns and cancellation", "[Add your return and cancellation terms]"],
    ["Privacy", "We store your name, email, phone and address to handle orders. When you are signed in, we also record your logins, the sarees you view and cart activity, visible to our shop admin."],
    ["Terms", "[Add terms and conditions]"],
  ]],
} as const;

export default function InfoPage({ page }: { page: keyof typeof pages }) {
  const [title, sections] = pages[page];
  return (
    <Shell>
      <h1 className="font-head text-5xl text-navy">{title}</h1>
      {sections.map(([heading, body]) => (
        <section key={heading} className="mt-8 max-w-2xl border-t border-gold pt-4">
          <h2 className="font-head text-2xl">{heading}</h2>
          <p className="mt-2 leading-relaxed">{body}</p>
        </section>
      ))}
    </Shell>
  );
}
