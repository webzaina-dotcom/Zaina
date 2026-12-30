import { useEffect, useState } from "react";
import { ImagePlus } from "lucide-react";
import { useAdmin } from "./AdminTools";
import { api } from "../services/api";
import { shrink, toast } from "../services/track";
import { img } from "../config/site";

const sizes = { hero: "1200 × 900", banner: "1920 × 480", story: "1920 × 540" };
type Key = keyof typeof sizes;
export function useSiteImage(key: Key) {
  const [src, setSrc] = useState(img[key]);
  useEffect(() => { api<{ data: string } | null>(`/site-images/${key}`).then((r) => r && setSrc(r.data)).catch(() => {}); }, [key]);
  const admin = useAdmin();
  const button = admin && (
    <label className="absolute top-3 right-3 z-10 flex cursor-pointer items-center gap-2 rounded-full bg-white/95 px-4 py-2 text-xs font-semibold text-navy shadow-lg">
      <ImagePlus size={16} /> Change image ({sizes[key]})
      <input type="file" accept="image/*" className="hidden" onChange={(e) => {
        const file = e.target.files?.[0];
        if (file) shrink(file, 1600).then(async (data) => { await api(`/site-images/${key}`, { data }, "PUT"); setSrc(data); toast("Image updated"); }).catch((x: Error) => toast(x.message));
      }} />
    </label>
  );
  return [src, button] as const;
}
