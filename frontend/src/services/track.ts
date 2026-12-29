import { api } from "./api";

let last = "";
export function track(type: "VISIT" | "VIEW" | "CART", productId?: string) {
  const key = `${type}:${productId}:${Math.floor(Date.now() / 1000)}`;
  if (key === last) return;
  last = key;
  try {
    let visitor = localStorage.getItem("zaina-visitor");
    if (!visitor) localStorage.setItem("zaina-visitor", (visitor = Math.random().toString(36).slice(2) + Date.now()));
    api("/track", { type, visitor, productId }).catch(() => {});
  } catch { /* storage blocked */ }
}

export function toast(message: string) {
  const el = document.createElement("div");
  el.className = "toast";
  el.setAttribute("role", "status");
  el.textContent = message;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 2200);
}

// Resize a chosen photo in the browser so it is small enough to save
export async function shrink(file: File, max = 800) {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, max / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = bitmap.width * scale; canvas.height = bitmap.height * scale;
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg", 0.8);
}
