"use client";

import { Shuffle } from "lucide-react";
import { destinations, formatPrice, minPrice, toursOf } from "@/lib/data";
import Colophon from "./Colophon";
import DestSketch from "./Sketches";

export default function HomePanel({
  onSelect,
  onRandom,
}: {
  onSelect: (slug: string) => void;
  onRandom: () => void;
}) {
  return (
    <div className="flex min-h-full flex-col px-5 pb-6 pt-3 lg:px-9 lg:pt-9">
      <p className="font-display text-[15px] lg:text-[17px]">方耀旅行社</p>
      <h1 className="font-display mt-1.5 text-[32px] leading-[1.1] lg:mt-10 lg:text-[64px] lg:leading-[1.05]">
        攤開地圖，
        <br className="hidden lg:block" />
        <span className="text-magenta">先去看看。</span>
      </h1>

      {/* 像旅遊書的「凡例」：三個步驟用和地圖景點相同的編號圓圈 */}
      <ol aria-label="怎麼使用" className="mt-3 flex flex-col gap-1.5 lg:mt-6 lg:gap-2.5">
        {[
          ["點一個地方，", "鏡頭飛過去"],
          ["打開街景，", "走走看"],
          ["喜歡了，", "再挑行程"],
        ].map(([a, b], i) => (
          <li key={i} className="flex items-center gap-2.5 text-[15px] leading-snug lg:text-[18px]">
            <span
              aria-hidden
              className="font-figure grid size-[22px] shrink-0 place-items-center rounded-full bg-ink text-[13px] font-bold text-white lg:size-7 lg:text-[16px]"
            >
              {i + 1}
            </span>
            <span>
              <span className="text-ink-mute">{a}</span>
              <span className="font-bold">{b}</span>
            </span>
          </li>
        ))}
      </ol>

      <ol className="mt-4 divide-y-2 divide-ink border-y-2 border-ink lg:mt-10">
        {destinations.map((d) => {
          const count = toursOf(d.slug).length;
          const min = minPrice(d.slug);
          return (
            <li key={d.slug}>
              <button
                type="button"
                onClick={() => onSelect(d.slug)}
                className="group flex w-full items-center gap-4 py-3 text-left lg:py-4"
              >
                <span
                  aria-hidden
                  className="h-12 w-3 shrink-0 rounded-r-md transition-[width] duration-300 ease-out-expo group-hover:w-5"
                  style={{ background: d.color }}
                />
                <span className="min-w-0 flex-1">
                  <span className="font-display block text-[26px] leading-none lg:text-[30px]">{d.name}</span>
                  <span className="mt-1.5 block text-[14px] text-ink-mute">
                    {d.nameJa}・{d.romaji}
                  </span>
                </span>
                <DestSketch
                  slug={d.slug}
                  className="size-12 shrink-0 transition-transform duration-300 ease-out-expo group-hover:-rotate-6 lg:size-14"
                />
                <span className="text-right">
                  <span className="block text-[15px] font-bold">{count} 款行程</span>
                  {min != null && (
                    <span className="tabular font-figure block text-[16px] text-ink-soft">
                      {formatPrice(min)} 起
                    </span>
                  )}
                </span>
              </button>
            </li>
          );
        })}
      </ol>

      <button
        type="button"
        onClick={onRandom}
        className="mt-5 flex h-14 items-center justify-center gap-2 rounded-lg border-2 border-ink bg-yolk text-[17px] font-bold transition-transform duration-200 active:scale-[0.98]"
      >
        <Shuffle aria-hidden size={20} strokeWidth={2.25} />
        不知道去哪？隨機飛一個
      </button>

      <p className="mt-4 text-[14px] text-ink-mute">目前展示京都、大阪、九州三個目的地。</p>

      <Colophon />
    </div>
  );
}
