"use client";

import { useState } from "react";

/** 飛行時穿越雲層：巡航時畫面蒙上一層白霧，幾朵雲從機頭前掠過。 */
export function CloudPass({ active }: { active: boolean }) {
  if (!active) return null;
  return (
    <div aria-hidden className="cloud-pass pointer-events-none absolute inset-0 z-[14] overflow-hidden">
      <div className="cloud-pass__haze" />
      {PUFFS.map((p, i) => (
        <span
          key={i}
          className="cloud-pass__puff"
          style={{ top: `${p.top}%`, width: `${p.size}vmin`, height: `${p.size * 0.55}vmin`, animationDelay: `${p.delay}ms` }}
        />
      ))}
    </div>
  );
}

const PUFFS = [
  { top: 8, size: 46, delay: 1300 },
  { top: 52, size: 60, delay: 1700 },
  { top: 28, size: 38, delay: 2300 },
  { top: 70, size: 44, delay: 2700 },
  { top: 18, size: 54, delay: 3100 },
];

/** 雲影：幾塊淡淡的影子慢慢飄過地面（跟著季節特效開關）。 */
export function CloudShadows({ on }: { on: boolean }) {
  if (!on) return null;
  return (
    <div aria-hidden className="cloud-shadows pointer-events-none absolute inset-0 z-[13] overflow-hidden">
      <span style={{ top: "6%", left: "-10%", animationDuration: "70s" }} />
      <span style={{ top: "48%", left: "20%", animationDuration: "95s", animationDelay: "-30s" }} />
      <span style={{ top: "22%", left: "55%", animationDuration: "80s", animationDelay: "-55s" }} />
    </div>
  );
}

/** 地圖摺頁轉場：換目的地時，像把摺頁地圖收起再攤開。key 改變就重播一次。 */
export function FoldTransition() {
  const [done, setDone] = useState(false);
  if (done) return null;
  return (
    <div aria-hidden className="fold-transition pointer-events-none absolute inset-0 z-[25] flex">
      {[0, 1, 2, 3].map((i) => (
        <span
          key={i}
          className="fold-transition__panel"
          data-side={i % 2 ? "right" : "left"}
          style={{ animationDelay: `${i * 40}ms` }}
          onAnimationEnd={i === 3 ? () => setDone(true) : undefined}
        />
      ))}
    </div>
  );
}
