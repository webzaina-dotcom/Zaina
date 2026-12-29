import { useEffect, useState } from "react";
import { api } from "./api";
import { toast, track } from "./track";

export type Product = { id: string; name: string; description: string; price: string; stock: number; images: string[]; category: { name: string } };
export const inr = (n: number) => n.toLocaleString("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 2 });

let cache: Product[] | null = null;
export function useProducts() {
  const [products, setProducts] = useState<Product[] | null>(cache);
  const [error, setError] = useState("");
  useEffect(() => {
    api<Product[]>("/products").then((p) => setProducts((cache = p))).catch((e: Error) => setError(e.message));
  }, []);
  return { products, error };
}

// saved in this browser only
export function useStored<T>(key: string, initial: T) {
  const [value, setValue] = useState<T>(() => {
    try { return JSON.parse(localStorage.getItem(key) ?? "null") ?? initial; } catch { return initial; }
  });
  useEffect(() => {
    try {
      const next = JSON.stringify(value);
      if (localStorage.getItem(key) === next) return;
      if (key === "zaina-cart") {
        const before = JSON.parse(localStorage.getItem(key) ?? "{}");
        Object.entries(value as Record<string, number>).forEach(([id, n]) => n > (before[id] ?? 0) && (track("CART", id), toast(`✓ Added to cart (${n})`)));
      }
      localStorage.setItem(key, next);
      window.dispatchEvent(new Event(`store:${key}`));
    } catch { /* storage blocked */ }
  }, [key, value]);
  useEffect(() => {
    const sync = () => setValue((old) => {
      const saved = localStorage.getItem(key);
      return saved && saved !== JSON.stringify(old) ? JSON.parse(saved) : old;
    });
    window.addEventListener(`store:${key}`, sync);
    return () => window.removeEventListener(`store:${key}`, sync);
  }, [key]);
  return [value, setValue] as const;
}
