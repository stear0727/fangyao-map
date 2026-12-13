import { ExternalLink, Telescope } from "lucide-react";
import { streetViewLink } from "@/lib/data";
import type { StreetViewTarget } from "./StreetViewDialog";

/**
 * 有站內嵌入網址：在站內全螢幕開街景。
 * 沒有：直接用 Google 地圖官方網址在新分頁開該座標的街景（不需要金鑰）。
 */
export default function StreetViewButton({
  target,
  onOpen,
  label = "先到現場看看（街景）",
}: {
  target: StreetViewTarget;
  onOpen: (t: StreetViewTarget) => void;
  label?: string;
}) {
  const cls =
    "inline-flex h-12 items-center gap-2 rounded-lg border-2 border-ink bg-paper px-4 text-[16px] font-bold text-ink no-underline hover:bg-land";
  if (target.streetViewEmbedUrl) {
    return (
      <button type="button" onClick={() => onOpen(target)} className={cls}>
        <Telescope aria-hidden size={20} strokeWidth={2.25} />
        {label}
      </button>
    );
  }
  return (
    <a href={streetViewLink(target.lngLat)} target="_blank" rel="noopener noreferrer" className={cls}>
      <Telescope aria-hidden size={20} strokeWidth={2.25} />
      {label}
      <ExternalLink aria-hidden size={16} strokeWidth={2.5} />
      <span className="sr-only">（在 Google 地圖新分頁開啟）</span>
    </a>
  );
}
