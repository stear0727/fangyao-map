"use client";

import { ArrowLeft, ArrowDown } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toursOf, type Destination, type Spot } from "@/lib/data";
import type { GridRefs } from "./GlobeMap";
import TourCard from "./TourCard";
import StreetViewButton from "./StreetViewButton";
import type { StreetViewTarget } from "./StreetViewDialog";
import Colophon from "./Colophon";
import DestSketch from "./Sketches";

function useLocalTime(timeZone: string) {
  const [time, setTime] = useState<string | null>(null);
  useEffect(() => {
    const fmt = new Intl.DateTimeFormat("zh-TW", { timeZone, hour: "2-digit", minute: "2-digit", hour12: false });
    const tick = () => setTime(fmt.format(new Date()));
    tick();
    const id = window.setInterval(tick, 30_000);
    return () => window.clearInterval(id);
  }, [timeZone]);
  return time;
}

export default function DestinationPanel({
  dest,
  spots,
  activeSpotId,
  grid,
  onBack,
  onSelectSpot,
  onStreetView,
  onOpenRoute,
}: {
  dest: Destination;
  spots: Spot[];
  activeSpotId: string | null;
  grid: GridRefs;
  onBack: () => void;
  onSelectSpot: (id: string | null) => void;
  onStreetView: (t: StreetViewTarget) => void;
  onOpenRoute: (tourId: string) => void;
}) {
  const tours = toursOf(dest.slug);
  const time = useLocalTime("Asia/Tokyo");
  const toursRef = useRef<HTMLElement>(null);
  const [toursInView, setToursInView] = useState(false);
  const activeSpot = spots.find((s) => s.id === activeSpotId) ?? null;

  useEffect(() => {
    const el = toursRef.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setToursInView(e.isIntersecting), { threshold: 0.05 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div className="flex min-h-full flex-col px-5 pb-6 pt-2 lg:px-9 lg:pt-7">
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="-ml-1 flex h-11 w-fit items-center gap-1.5 rounded-md px-1 text-[15px] font-bold text-ink-soft hover:text-ink"
        >
          <ArrowLeft aria-hidden size={18} strokeWidth={2.5} />
          回到地球
        </button>
        <p className="font-display text-[15px] lg:text-[17px]">方耀旅行社</p>
      </div>

      <header className="relative mt-2">
        <DestSketch
          slug={dest.slug}
          color={dest.color}
          className="sketch--draw pointer-events-none absolute -top-1 right-0 size-24 lg:size-32"
        />
        <h1 className="font-display text-[48px] leading-none lg:text-[72px]">{dest.name}</h1>
        <p className="mt-2 text-[15px] text-ink-mute">
          {dest.nameJa}・{dest.romaji}
          {time && (
            <>
              <span aria-hidden> ・ </span>當地時間 <span className="tabular font-figure text-[16px] text-ink">{time}</span>
            </>
          )}
        </p>
        <p className="mt-3 max-w-[34ch] text-[16px] text-ink-soft">{dest.blurb}</p>
      </header>

      <section aria-labelledby="spots-h" className="mt-7">
        <h2 id="spots-h" className="flex items-baseline justify-between border-b-2 border-ink pb-1.5">
          <span className="font-display text-[28px] leading-tight">特色景點</span>
          <span className="text-[13px] text-ink-mute">座標對照上方地圖格線</span>
        </h2>
        <ol>
          {spots.map((s, i) => {
            const on = s.id === activeSpotId;
            const ref = grid[s.id];
            return (
              <li key={s.id} id={`spot-${s.id}`} className="border-b border-rule">
                <button
                  type="button"
                  onClick={() => onSelectSpot(on ? null : s.id)}
                  aria-expanded={on}
                  className="flex w-full items-center gap-3 py-3 text-left"
                >
                  <span
                    aria-hidden
                    className="font-figure grid size-9 shrink-0 place-items-center rounded-full text-[18px] font-bold transition-colors"
                    style={{
                      background: on ? "var(--color-ink)" : dest.color,
                      color: on ? "#fff" : dest.onColor,
                      outline: on ? `3px solid ${dest.color}` : undefined,
                    }}
                  >
                    {i + 1}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[18px] font-bold leading-tight">{s.name}</span>
                    <span className="block truncate text-[13px] text-ink-mute">
                      {s.nameJa}・{s.romaji}
                    </span>
                  </span>
                  <span
                    className={`tabular font-figure shrink-0 rounded px-1.5 py-0.5 text-[14px] font-bold ${
                      ref ? "bg-yolk text-ink" : "bg-land text-ink-mute"
                    }`}
                    title={ref ? `在地圖格線 ${ref}` : "不在目前畫面中"}
                  >
                    {ref ?? "畫面外"}
                  </span>
                </button>
                {on && (
                  <div className="pb-4 pl-12">
                    <p className="text-[15px] text-ink-soft">{s.note}</p>
                    <div className="mt-3">
                      <StreetViewButton target={s} onOpen={onStreetView} />
                    </div>
                  </div>
                )}
              </li>
            );
          })}
        </ol>
      </section>

      <section ref={toursRef} id="tours" aria-labelledby="tours-h" className="mt-9 scroll-mt-4">
        <h2 id="tours-h" className="flex items-baseline justify-between border-b-2 border-ink pb-1.5">
          <span className="font-display text-[28px] leading-tight">經過{dest.name}的行程</span>
          <span className="text-[13px] text-ink-mute">{tours.length} 款</span>
        </h2>
        <ul className="mt-4 flex flex-col gap-4">
          {tours.map((t) => (
            <li key={t.id}>
              <TourCard tour={t} color={dest.color} onColor={dest.onColor} highlightSpot={activeSpot} onOpenRoute={onOpenRoute} />
            </li>
          ))}
        </ul>
      </section>

      <div className="mt-10">
        <Colophon />
      </div>

      {/* 黑底主按鈕：還沒看到行程時，固定在面板底部 */}
      {!toursInView && tours.length > 0 && (
        <div className="pointer-events-none sticky bottom-0 -mx-5 mt-auto px-5 pb-4 pt-6 lg:-mx-9 lg:px-9" style={{ background: "linear-gradient(to top, #fff 65%, transparent)" }}>
          <button
            type="button"
            onClick={() => {
              // 只捲動面板本身，避免手機上整頁被捲動、地圖被推出畫面
              const el = toursRef.current;
              const panel = el?.closest("aside");
              if (!el || !panel) return;
              const top = el.getBoundingClientRect().top - panel.getBoundingClientRect().top + panel.scrollTop;
              panel.scrollTo({ top, behavior: "smooth" });
            }}
            className="pointer-events-auto flex h-14 w-full items-center justify-center gap-2 rounded-lg bg-ink text-[18px] font-bold text-white transition-transform active:scale-[0.98]"
          >
            看 {tours.length} 款{dest.name}行程
            <ArrowDown aria-hidden size={20} strokeWidth={2.5} />
          </button>
        </div>
      )}
    </div>
  );
}
