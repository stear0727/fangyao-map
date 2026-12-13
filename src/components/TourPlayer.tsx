"use client";

import { Telescope, FastForward, Pause, Play, SkipBack, SkipForward, X } from "lucide-react";
import type { RouteDay, Stop, Transport } from "@/lib/data";
import { VEHICLE_LABEL, VEHICLE_SVG } from "./vehicle";
import FlapText from "./FlapText";

/** 「帶我走一遍」播放列：浮在地圖上方，顯示目前第幾天第幾站，可暫停、上一站、下一站、結束；移動中可略過動畫。 */
export default function TourPlayer({
  route,
  stop,
  total,
  first,
  last,
  transit,
  playing,
  onToggle,
  onPrev,
  onNext,
  onSkip,
  onStop,
  onStreetView,
}: {
  route: RouteDay[];
  stop: Stop;
  total: number;
  /** 導覽的第一站與最後一站站序（台灣出發是 0，回到台灣是 total + 1） */
  first: number;
  last: number;
  /** 移動中的交通工具；null 代表已到站 */
  transit: Transport | null;
  playing: boolean;
  onToggle: () => void;
  onPrev: () => void;
  onNext: () => void;
  onSkip: () => void;
  onStop: () => void;
  onStreetView: () => void;
}) {
  const day = route.find((d) => d.day === stop.day) ?? route[0];
  const btn = "grid size-9 sm:size-10 shrink-0 place-items-center rounded-full hover:bg-white/15 disabled:opacity-35";
  const where = stop.home ? (stop.seq === 0 ? "出發" : "回到台灣") : `${stop.seq}/${total}`;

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
        {transit ? (
          // 移動中：徽章換成地圖上同一個交通工具圖示
          <span
            className="vehicle-badge grid size-8 shrink-0 place-items-center rounded-full bg-white sm:size-9"
            dangerouslySetInnerHTML={{ __html: VEHICLE_SVG[transit] }}
          />
        ) : (
          <span
            className="font-figure grid size-8 shrink-0 place-items-center rounded-full text-[13px] font-bold sm:size-9 sm:text-[14px]"
            style={{ background: day.color, color: day.onColor }}
          >
            D{day.day}
          </span>
        )}
        <p className="min-w-0 flex-1 px-1" aria-live="polite">
          <span className="font-figure block text-[12px] leading-none text-white/65">
            {transit ? `搭${VEHICLE_LABEL[transit]}前往` : `第 ${day.day} 天・${where}`}
          </span>
          <FlapText text={stop.name} className="line-clamp-2 block text-[15px] font-bold leading-tight sm:text-[16px]" />
        </p>
        {transit ? (
          <button
            type="button"
            onClick={onSkip}
            className="flex h-9 shrink-0 items-center gap-1 rounded-full border border-white/40 px-3 text-[14px] font-bold hover:bg-white/15 sm:h-10"
          >
            <FastForward aria-hidden size={16} strokeWidth={2.5} />
            略過
          </button>
        ) : (
          !stop.home && (
            <button type="button" onClick={onStreetView} className={`${btn} hidden sm:grid`} aria-label={`看${stop.name}街景`}>
              <Telescope aria-hidden size={19} strokeWidth={2.25} />
            </button>
          )
        )}
        <button type="button" onClick={onPrev} disabled={stop.seq <= first} className={btn} aria-label="上一站">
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
        <button type="button" onClick={onNext} disabled={stop.seq >= last} className={btn} aria-label="下一站">
          <SkipForward aria-hidden size={18} strokeWidth={2.25} />
        </button>
        <button type="button" onClick={onStop} className={btn} aria-label="結束導覽">
          <X aria-hidden size={19} strokeWidth={2.5} />
        </button>
      </div>
    </div>
  );
}
