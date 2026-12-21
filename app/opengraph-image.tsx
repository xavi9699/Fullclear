// Tarjeta general de FullClear al compartir la portada.

import { OG_SIZE, brandCard } from "@/lib/og";

export const alt = "FullClear: tu caza de logros de Steam, hasta el 100 %";
export const size = OG_SIZE;
export const contentType = "image/png";

export default function Image() {
  return brandCard();
}
