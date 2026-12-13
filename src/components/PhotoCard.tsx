"use client";

import { ChevronLeft, ChevronRight, Telescope, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { Photo } from "@/lib/photos";

/**
 * 到站照片卡：鏡頭降落後從地圖下方滑出一張大照片、第幾天和一句介紹。
 * 電腦：地圖左下直式卡；手機：地圖底部橫式卡（不擋右側按鈕）。
 * 署名（作者／授權）依授權必須顯示，不可移除。
 * 帶我走一遍時自動輪播，最後一張播完才通知前往下一站。
 */

/** 自動輪播時每張照片停留的時間 */
export const SLIDE_MS = 2800;

export default function PhotoCard({
  photos,
  badge,
  color,
  onColor,
  name,
  note,
  onStreetView,
  onClose,
  autoplay = false,
  onDone,
}: {
  photos: Photo[];
  /** 例如「D2・第 3 站」或景點編號 */
  badge: string;
  color: string;
  onColor: string;
  name: string;
  note?: string;
  onStreetView: () => void;
  onClose: () => void;
  /** 自動輪播（帶我走一遍播放中）；暫停時停在目前這張 */
  autoplay?: boolean;
  /** 自動輪播把每張都播完 */
  onDone?: () => void;
}) {
  const [i, setI] = useState(0);
  const touchX = useRef<number | null>(null);
  const done = useRef(onDone);
  useEffect(() => {
    done.current = onDone;
  });

  // 自動輪播：每張停一下，最後一張播完就通知；手動換張時從那張重新計時
  useEffect(() => {
    if (!autoplay || !photos.length) return;
    const t = window.setTimeout(() => {
      if (i >= photos.length - 1) done.current?.();
      else setI(i + 1);
    }, SLIDE_MS);
    return () => window.clearTimeout(t);
  }, [autoplay, i, photos.length]);

  const p = photos[Math.min(i, photos.length - 1)];
  if (!p) return null;
  const many = photos.length > 1;
  const go = (d: number) => setI((v) => (v + d + photos.length) % photos.length);

  return (
    <figure
      aria-label={`${name} 照片`}
      className="photo-card absolute bottom-9 left-7 right-12 z-30 m-0 flex overflow-hidden rounded-xl border-2 border-ink bg-white text-ink lg:bottom-10 lg:left-10 lg:right-auto lg:w-[360px] lg:flex-col"
    >
      <div
        className="relative w-[44%] shrink-0 self-stretch overflow-hidden bg-land lg:aspect-[4/3] lg:w-full lg:self-auto"
        onTouchStart={(e) => (touchX.current = e.touches[0].clientX)}
        onTouchEnd={(e) => {
          if (touchX.current == null || !many) return;
          const dx = e.changedTouches[0].clientX - touchX.current;
          if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1);
          touchX.current = null;
        }}
      >
        {/* 靜態輸出不經圖片最佳化：照片已先壓成兩種尺寸 */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          key={p.src}
          src={p.src}
          srcSet={`${p.srcSm} 640w, ${p.src} 1200w`}
          sizes="(min-width: 1024px) 360px, 44vw"
          alt={`${name}（${photos.length > 1 ? `第 ${i + 1} 張，共 ${photos.length} 張` : "照片"}）`}
          className="photo-card__img h-full w-full object-cover"
        />
        <span
          className="font-figure absolute left-2 top-2 rounded-full px-2 py-0.5 text-[12px] font-bold lg:text-[13px]"
          style={{ background: color, color: onColor }}
        >
          {badge}
        </span>
        {/* 進度條：每張一格，輪播時目前這格慢慢填滿 */}
        {(many || autoplay) && (
          <span aria-hidden className="absolute inset-x-2 bottom-1.5 flex gap-1">
            {photos.map((_, k) => (
              <span key={k} className="h-1 flex-1 overflow-hidden rounded-full bg-white/45">
                <span
                  key={k === i ? `on-${i}` : "off"}
                  className={`block h-full bg-white ${k < i ? "w-full" : k === i && autoplay ? "photo-card__fill" : k === i ? "w-full" : "w-0"}`}
                  style={k === i && autoplay ? { animationDuration: `${SLIDE_MS}ms` } : undefined}
                />
              </span>
            ))}
          </span>
        )}
        {many && (
          <>
            <button
              type="button"
              onClick={() => go(-1)}
              aria-label="上一張照片"
              className="absolute left-1 top-1/2 hidden size-8 -translate-y-1/2 place-items-center rounded-full bg-white/85 lg:grid"
            >
              <ChevronLeft aria-hidden size={18} strokeWidth={2.5} />
            </button>
            <button
              type="button"
              onClick={() => go(1)}
              aria-label="下一張照片"
              className="absolute right-1 top-1/2 hidden size-8 -translate-y-1/2 place-items-center rounded-full bg-white/85 lg:grid"
            >
              <ChevronRight aria-hidden size={18} strokeWidth={2.5} />
            </button>
          </>
        )}
      </div>

      <figcaption className="flex min-w-0 flex-1 flex-col p-2.5 lg:p-4">
        <div className="flex items-start gap-2">
          <p className="font-display min-w-0 flex-1 text-[17px] leading-tight lg:text-[24px]">{name}</p>
          <button
            type="button"
            onClick={onClose}
            aria-label="關閉照片"
            className="-mr-1 -mt-1 grid size-8 shrink-0 place-items-center rounded-full hover:bg-land"
          >
            <X aria-hidden size={18} strokeWidth={2.5} />
          </button>
        </div>
        {note && <p className="mt-1 line-clamp-2 text-[13px] leading-snug text-ink-soft lg:mt-2 lg:line-clamp-3 lg:text-[15px]">{note}</p>}
        <div className="mt-auto flex items-end justify-between gap-2 pt-2">
          <button
            type="button"
            onClick={onStreetView}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border-2 border-ink px-2.5 text-[13px] font-bold hover:bg-land lg:h-10 lg:text-[14px]"
          >
            <Telescope aria-hidden size={16} strokeWidth={2.25} />
            看街景
          </button>
        </div>
        <p className="mt-1.5 line-clamp-2 break-words text-[10px] leading-tight text-ink-mute lg:text-[11px]">
          攝影：
          <a href={p.source} target="_blank" rel="noopener noreferrer" className="underline decoration-rule">
            {p.author}
          </a>
          ／
          {p.licenseUrl ? (
            <a href={p.licenseUrl} target="_blank" rel="noopener noreferrer" className="underline decoration-rule">
              {p.license}
            </a>
          ) : (
            p.license
          )}
        </p>
      </figcaption>
    </figure>
  );
}
