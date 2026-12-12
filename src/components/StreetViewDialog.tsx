"use client";

import { ExternalLink, ImageOff, X } from "lucide-react";
import { useEffect, useRef } from "react";
import { streetViewLink, type LngLat } from "@/lib/data";

export type StreetViewTarget = {
  name: string;
  nameJa: string;
  romaji?: string;
  lngLat: LngLat;
  note?: string;
  /** Google 地圖「分享 → 嵌入地圖」的 iframe src；空字串代表尚未提供 */
  streetViewEmbedUrl: string;
};

/** 全螢幕街景。iframe 只在打開後才建立，關閉時移除，不拖慢頁面。 */
export default function StreetViewDialog({ target, onClose }: { target: StreetViewTarget | null; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (target && !d.open) d.showModal();
    if (!target && d.open) d.close();
  }, [target]);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      aria-label={target ? `${target.name} 街景` : "街景"}
      className="m-0 h-dvh max-h-none w-screen max-w-none bg-ink p-0 text-white backdrop:bg-ink/80"
    >
      {target && (
        <div className="flex h-full flex-col">
          <header className="flex h-14 shrink-0 items-center gap-3 px-4">
            <div className="min-w-0 flex-1">
              <p className="font-display truncate text-[20px] leading-tight">{target.name}</p>
              <p className="truncate text-[12px] text-white/70">
                {target.nameJa}
                {target.romaji && `・${target.romaji}`}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="grid size-11 place-items-center rounded-full bg-white text-ink"
              aria-label="關閉街景"
            >
              <X aria-hidden size={22} strokeWidth={2.5} />
            </button>
          </header>

          <div className="relative min-h-0 flex-1 bg-land">
            {target.streetViewEmbedUrl ? (
              <iframe
                src={target.streetViewEmbedUrl}
                title={`${target.name} Google 街景`}
                className="absolute inset-0 h-full w-full border-0"
                allowFullScreen
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
              />
            ) : (
              <div className="absolute inset-0 grid place-items-center p-6 text-center text-ink">
                <div className="max-w-sm">
                  <span className="mx-auto grid size-16 place-items-center rounded-full border-4 border-white bg-magenta text-white shadow">
                    <ImageOff aria-hidden size={28} strokeWidth={2.25} />
                  </span>
                  <p className="font-display mt-5 text-[24px]">站內街景還沒放上來</p>
                  {target.note && <p className="mt-2 text-[15px] text-ink-soft">{target.note}</p>}
                  <a
                    href={streetViewLink(target.lngLat)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-6 inline-flex h-12 items-center gap-2 rounded-lg bg-ink px-5 text-[16px] font-bold text-white no-underline"
                  >
                    在 Google 地圖開街景
                    <ExternalLink aria-hidden size={17} strokeWidth={2.5} />
                  </a>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </dialog>
  );
}
