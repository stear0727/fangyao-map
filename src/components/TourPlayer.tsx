"use client";

import { Eye, Pause, Play, SkipBack, SkipForward, X } from "lucide-react";
import type { RouteDay, Stop } from "@/lib/data";

/** 「帶我走一遍」播放列：浮在地圖上方，顯示目前第幾天第幾站，可暫停、上一站、下一站、結束。 */
export default function TourPlayer({
  route,
  stop,
  total,
  playing,
  onToggle,
  onPrev,
  onNext,
  onStop,
  onStreetView,
}: {
  route: RouteDay[];
  stop: Stop;
  total: number;
  playing: boolean;
  onToggle: () => void;
  onPrev: () => void;
  onNext: () => void;
  onStop: () => void;
  onStreetView: () => void;
}) {
  const day = route.find((d) => d.day === stop.day)!;
  const btn = "grid size-9 sm:size-10 shrink-0 place-items-center rounded-full hover:bg-white/15 disabled:opacity-35";

  return (
    <div
      role="region"
      aria-label="帶我走一遍"
      className="absolute left-7 right-11 top-7 z-30 mx-auto max-w-[460px] rounded-xl bg-ink text-white shadow-[0_3px_0_rgb(0_0_0/0.25)] lg:top-10"
    >
      {/* 進度：每站一格，用當天顏色 */}
      <div aria-hidden className="flex gap-[3px] px-3 pt-2.5">
        {route.flatMap((d) =>
          d.stops.map((s) => (
            <span
              key={s.seq}
              className="h-1.5 flex-1 rounded-full transition-opacity"
              style={{ background: d.color, opacity: s.seq <= stop.seq ? 1 : 0.28 }}
            />
          )),
        )}
      </div>

      <div className="flex items-center gap-1 px-2 pb-2 pt-1.5">
        <span
          className="font-figure grid size-8 shrink-0 place-items-center rounded-full text-[13px] font-bold sm:size-9 sm:text-[14px]"
          style={{ background: day.color, color: day.onColor }}
        >
          D{day.day}
        </span>
        <p className="min-w-0 flex-1 px-1" aria-live="polite">
          <span className="font-figure block text-[12px] leading-none text-white/65">
            第 {day.day} 天・{stop.seq}/{total}
          </span>
          <span className="line-clamp-2 block text-[15px] font-bold leading-tight sm:text-[16px]">{stop.name}</span>
        </p>
        <button type="button" onClick={onStreetView} className={`${btn} hidden sm:grid`} aria-label={`看${stop.name}街景`}>
          <Eye aria-hidden size={19} strokeWidth={2.25} />
        </button>
        <button type="button" onClick={onPrev} disabled={stop.seq <= 1} className={btn} aria-label="上一站">
          <SkipBack aria-hidden size={18} strokeWidth={2.25} />
        </button>
        <button
          type="button"
          onClick={onToggle}
          className="grid size-9 shrink-0 place-items-center rounded-full bg-yolk text-ink sm:size-10"
          aria-label={playing ? "暫停" : "繼續"}
        >
          {playing ? <Pause aria-hidden size={18} strokeWidth={2.5} /> : <Play aria-hidden size={18} strokeWidth={2.5} />}
        </button>
        <button type="button" onClick={onNext} disabled={stop.seq >= total} className={btn} aria-label="下一站">
          <SkipForward aria-hidden size={18} strokeWidth={2.25} />
        </button>
        <button type="button" onClick={onStop} className={btn} aria-label="結束導覽">
          <X aria-hidden size={19} strokeWidth={2.5} />
        </button>
      </div>
    </div>
  );
}
