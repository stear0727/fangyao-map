"use client";

import { ExternalLink, RotateCcw, X } from "lucide-react";
import { formatPrice, type Tour } from "@/lib/data";

/** 行李牌卡片：帶我走一遍走完後，像掛在行李箱上的吊牌，整理這趟行程。 */
export default function LuggageTag({
  tour,
  stops,
  from,
  color,
  onReplay,
  onClose,
}: {
  tour: Tour;
  stops: number;
  /** 出發地（台灣端機場名稱） */
  from: string | null;
  color: string;
  onReplay: () => void;
  onClose: () => void;
}) {
  return (
    <aside
      aria-label="這趟旅程"
      className="luggage-tag absolute bottom-9 left-7 right-12 z-30 max-w-[360px] lg:bottom-10 lg:left-10"
      style={{ ["--tag" as string]: color }}
    >
      <span aria-hidden className="luggage-tag__string" />
      <div className="luggage-tag__body">
        <span aria-hidden className="luggage-tag__hole" />
        <div className="flex items-start gap-2">
          <p className="font-figure text-[12px] font-bold tracking-[0.2em] text-ink-mute">BAGGAGE TAG・旅程完成</p>
          <button
            type="button"
            onClick={onClose}
            className="-mr-1 -mt-1 ml-auto grid size-8 shrink-0 place-items-center rounded-full hover:bg-ink/10"
            aria-label="關閉行李牌"
          >
            <X aria-hidden size={18} strokeWidth={2.5} />
          </button>
        </div>
        <p className="mt-1 line-clamp-2 text-[16px] font-bold leading-snug">{tour.title}</p>
        <dl className="luggage-tag__grid mt-3">
          <div>
            <dt>FROM</dt>
            <dd>{from ?? "台灣"}</dd>
          </div>
          <div>
            <dt>DAYS</dt>
            <dd className="font-figure">{tour.days} 天</dd>
          </div>
          <div>
            <dt>STOPS</dt>
            <dd className="font-figure">{stops} 站</dd>
          </div>
        </dl>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <a
            href={tour.url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-11 items-center gap-1.5 rounded-lg bg-ink px-4 text-[15px] font-bold text-white no-underline"
          >
            看出發日・{tour.priceFrom != null ? `${formatPrice(tour.priceFrom)} 起` : "價格示意"}
            <ExternalLink aria-hidden size={15} strokeWidth={2.5} />
          </a>
          <button
            type="button"
            onClick={onReplay}
            className="inline-flex h-11 items-center gap-1.5 rounded-lg border-2 border-ink px-3 text-[15px] font-bold"
          >
            <RotateCcw aria-hidden size={16} strokeWidth={2.5} />
            再走一次
          </button>
        </div>
      </div>
    </aside>
  );
}
