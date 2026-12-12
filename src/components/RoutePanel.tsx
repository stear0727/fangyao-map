"use client";

import { ArrowLeft, ExternalLink, Footprints, Plane } from "lucide-react";
import { useEffect, useRef } from "react";
import { formatPrice, splitTitle, type RouteDay, type Tour } from "@/lib/data";
import StreetViewButton from "./StreetViewButton";
import type { StreetViewTarget } from "./StreetViewDialog";
import Colophon from "./Colophon";

/** 每日行程時光軸：點某天，地圖縮放到當天；點某站，鏡頭飛過去並可看街景。捲動時地圖跟著切換到正在看的那一天。 */
export default function RoutePanel({
  tour,
  route,
  backLabel,
  focusDay,
  focusSeq,
  grid,
  walking,
  onStartWalk,
  onBack,
  onFocusDay,
  onFocusStop,
  onStreetView,
}: {
  tour: Tour;
  route: RouteDay[];
  backLabel: string;
  focusDay: number | null;
  focusSeq: number | null;
  grid: Record<number, string | null>;
  walking: boolean;
  onStartWalk: () => void;
  onBack: () => void;
  onFocusDay: (day: number | null) => void;
  onFocusStop: (seq: number, day: number) => void;
  onStreetView: (t: StreetViewTarget) => void;
}) {
  const { main } = splitTitle(tour.title);
  const stops = main.split(/[.．・]/).map((s) => s.trim()).filter(Boolean);
  const totalStops = route.reduce((n, d) => n + d.stops.length, 0);

  // 捲動同步：使用者自己捲動時，地圖切到畫面最上方的那一天
  const userScrolling = useRef(false);
  const latest = useRef({ focusSeq, onFocusDay, focusDay });
  useEffect(() => {
    latest.current = { focusSeq, onFocusDay, focusDay };
  });
  useEffect(() => {
    const root = document.querySelector<HTMLElement>("aside.paper-scroll");
    if (!root) return;
    const markUser = () => {
      userScrolling.current = true;
    };
    root.addEventListener("wheel", markUser, { passive: true });
    root.addEventListener("touchmove", markUser, { passive: true });
    const io = new IntersectionObserver(
      (entries) => {
        if (!userScrolling.current || latest.current.focusSeq != null) return;
        const top = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
        if (!top) return;
        const day = Number((top.target as HTMLElement).dataset.day);
        if (day && day !== latest.current.focusDay) latest.current.onFocusDay(day);
      },
      { root, rootMargin: "0px 0px -60% 0px", threshold: 0 },
    );
    root.querySelectorAll("[data-day]").forEach((el) => io.observe(el));
    return () => {
      io.disconnect();
      root.removeEventListener("wheel", markUser);
      root.removeEventListener("touchmove", markUser);
    };
  }, []);

  const click = (fn: () => void) => () => {
    userScrolling.current = false;
    fn();
  };

  return (
    <div className="flex min-h-full flex-col px-5 pb-6 pt-2 lg:px-9 lg:pt-7">
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="-ml-1 flex h-11 w-fit items-center gap-1.5 rounded-md px-1 text-[15px] font-bold text-ink-soft hover:text-ink"
        >
          <ArrowLeft aria-hidden size={18} strokeWidth={2.5} />
          {backLabel}
        </button>
        <p className="font-display text-[15px] lg:text-[17px]">方耀旅行社</p>
      </div>

      <header className="mt-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="rounded bg-ink px-2 py-0.5 text-[13px] font-bold text-white">{tour.days} 天</span>
          {tour.departFrom && (
            <span className="rounded border border-ink px-2 py-0.5 text-[13px] font-bold">{tour.departFrom}出發</span>
          )}
          <span className="text-[13px] text-ink-mute">共 {totalStops} 站</span>
        </div>
        <h1 className="font-display mt-2 text-[26px] leading-tight lg:text-[32px]">
          {stops.map((s, i) => (
            <span key={i}>
              {s}
              {i < stops.length - 1 && <span className="mx-0.5 text-ink-mute">・</span>}
            </span>
          ))}
        </h1>
        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2">
          <button
            type="button"
            onClick={click(onStartWalk)}
            disabled={walking}
            className="flex h-12 items-center gap-2 rounded-lg border-2 border-ink bg-yolk px-5 text-[17px] font-bold transition-transform active:scale-[0.98] disabled:opacity-50"
          >
            <Footprints aria-hidden size={20} strokeWidth={2.25} />
            {walking ? "導覽中…" : "帶我走一遍"}
          </button>
          <button
            type="button"
            onClick={click(() => onFocusDay(null))}
            className="text-[14px] font-bold text-ink-soft underline decoration-rule decoration-2 underline-offset-4 hover:text-ink"
          >
            地圖看全程路線
          </button>
        </div>
        <p className="mt-1 text-[13px] text-ink-mute">路線為景點之間的示意連線，實際順序依當地安排。</p>
      </header>

      <ol className="mt-6">
        {route.map((d) => {
          const dayOn = focusDay === d.day;
          return (
            <li key={d.day} data-day={d.day} className="relative scroll-mt-4 pb-6 pl-11">
              {/* 時光軸：當天顏色的直線 */}
              <span aria-hidden className="absolute bottom-0 left-[15px] top-2 w-1 rounded-full" style={{ background: d.color }} />
              <button
                type="button"
                onClick={click(() => onFocusDay(d.day))}
                aria-pressed={dayOn}
                className="group -ml-11 flex w-[calc(100%+2.75rem)] items-center gap-3 text-left"
              >
                <span
                  className="font-figure relative z-[1] grid size-[34px] shrink-0 place-items-center rounded-full text-[15px] font-bold"
                  style={{ background: d.color, color: d.onColor, outline: dayOn ? "3px solid var(--color-ink)" : undefined }}
                >
                  D{d.day}
                </span>
                <span className="min-w-0">
                  <span className="font-display block text-[22px] leading-tight">第 {d.day} 天</span>
                  <span className="block text-[14px] leading-snug text-ink-soft group-hover:text-ink">{d.title}</span>
                </span>
              </button>

              {d.note && <p className="mt-2 rounded bg-land px-3 py-2 text-[14px] text-ink-soft">{d.note}</p>}

              <ol className="mt-2">
                {d.stops.map((s) => {
                  const on = focusSeq === s.seq;
                  const ref = grid[s.seq];
                  return (
                    <li key={s.seq} id={`stop-${s.seq}`} className="border-b border-rule last:border-b-0">
                      <button
                        type="button"
                        onClick={click(() => onFocusStop(s.seq, d.day))}
                        aria-expanded={on}
                        className="flex w-full items-center gap-3 py-2.5 text-left"
                      >
                        <span
                          aria-hidden
                          className="font-figure grid size-8 shrink-0 place-items-center rounded-full text-[15px] font-bold"
                          style={{
                            background: on ? "var(--color-ink)" : d.color,
                            color: on ? "#fff" : d.onColor,
                            outline: on ? `3px solid ${d.color}` : undefined,
                          }}
                        >
                          {s.seq}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="flex items-center gap-1.5 text-[17px] font-bold leading-tight">
                            {s.kind === "airport" && <Plane aria-hidden size={16} strokeWidth={2.5} />}
                            {s.name}
                          </span>
                          <span className="block truncate text-[13px] text-ink-mute">{s.nameJa}</span>
                        </span>
                        <span
                          className={`tabular font-figure shrink-0 rounded px-1.5 py-0.5 text-[14px] font-bold ${
                            ref ? "bg-yolk text-ink" : "bg-land text-ink-mute"
                          }`}
                        >
                          {ref ?? "畫面外"}
                        </span>
                      </button>
                      {on && (
                        <div className="pb-3 pl-11">
                          {s.note && <p className="text-[15px] text-ink-soft">{s.note}</p>}
                          <div className="mt-2">
                            <StreetViewButton
                              target={s}
                              onOpen={onStreetView}
                              label={s.kind === "airport" ? "看機場街景" : "看街景"}
                            />
                          </div>
                        </div>
                      )}
                    </li>
                  );
                })}
              </ol>
            </li>
          );
        })}
      </ol>

      <div className="mt-2">
        <Colophon />
      </div>

      {/* 報名一律回原商品頁 */}
      <div
        className="pointer-events-none sticky bottom-0 -mx-5 mt-4 px-5 pb-4 pt-6 lg:-mx-9 lg:px-9"
        style={{ background: "linear-gradient(to top, #fff 65%, transparent)" }}
      >
        <a
          href={tour.url}
          target="_blank"
          rel="noopener noreferrer"
          className="pointer-events-auto flex h-14 w-full items-center justify-center gap-2 rounded-lg bg-ink text-[17px] font-bold text-white no-underline"
        >
          {tour.priceFrom != null ? (
            <>
              查看行程與出發日・<span className="tabular font-figure text-[19px]">{formatPrice(tour.priceFrom)}</span> 起
            </>
          ) : (
            "查看行程與出發日"
          )}
          <ExternalLink aria-hidden size={18} strokeWidth={2.5} />
          <span className="sr-only">（開新分頁到方耀旅行社原商品頁）</span>
        </a>
      </div>
    </div>
  );
}
