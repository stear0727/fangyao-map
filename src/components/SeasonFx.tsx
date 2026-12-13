"use client";

import { useEffect, useRef } from "react";
import type { Season } from "@/lib/ambience";

type Flake = { x: number; y: number; r: number; vy: number; sway: number; phase: number; rot: number; vr: number; tint: string };

const TINTS: Record<Exclude<Season, null>, string[]> = {
  maple: ["#d9381e", "#e4572e", "#f39800", "#c22d1a"],
  sakura: ["#f7b6c8", "#f29bb5", "#fbd0dc"],
  snow: ["#ffffff"],
};

/** 季節飄落：數量刻意很少、半透明、不攔截點擊，地圖永遠是主角。 */
export default function SeasonFx({ season }: { season: Season }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas || !season) return;
    const c = canvas.getContext("2d");
    if (!c) return;

    let w = 0;
    let h = 0;
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    // 桌機 14 片、手機 8 片
    const count = w >= 768 ? 14 : 8;
    const tints = TINTS[season];
    const make = (initial: boolean): Flake => ({
      x: Math.random() * w,
      y: initial ? Math.random() * h : -20,
      r: season === "snow" ? 2 + Math.random() * 2.5 : 6 + Math.random() * 4,
      vy: season === "snow" ? 18 + Math.random() * 18 : 22 + Math.random() * 16,
      sway: 14 + Math.random() * 18,
      phase: Math.random() * Math.PI * 2,
      rot: Math.random() * Math.PI * 2,
      vr: (Math.random() - 0.5) * 1.6,
      tint: tints[Math.floor(Math.random() * tints.length)],
    });
    const flakes = Array.from({ length: count }, () => make(true));

    const drawMaple = (f: Flake) => {
      // 五裂楓葉剪影
      c.beginPath();
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
        const rr = i % 2 === 0 ? f.r : f.r * 0.45;
        c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
      }
      c.closePath();
      c.fill();
      c.fillRect(-0.6, 0, 1.2, f.r * 0.9);
    };
    const drawPetal = (f: Flake) => {
      // 一片花瓣，尾端有小缺口
      c.beginPath();
      c.moveTo(0, -f.r * 0.7);
      c.bezierCurveTo(f.r * 0.75, -f.r * 0.5, f.r * 0.55, f.r * 0.55, 0, f.r * 0.7);
      c.bezierCurveTo(-f.r * 0.55, f.r * 0.55, -f.r * 0.75, -f.r * 0.5, 0, -f.r * 0.7);
      c.fill();
    };

    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      c.clearRect(0, 0, w, h);
      for (let i = 0; i < flakes.length; i++) {
        const f = flakes[i];
        f.y += f.vy * dt;
        f.phase += dt * 0.9;
        f.rot += f.vr * dt;
        const x = f.x + Math.sin(f.phase) * f.sway;
        if (f.y > h + 20) flakes[i] = make(false);
        c.save();
        c.translate(x, f.y);
        c.rotate(f.rot);
        c.globalAlpha = season === "snow" ? 0.9 : 0.75;
        c.fillStyle = f.tint;
        if (season === "snow") {
          // 淺色地圖上看得見：白點加一圈淡墨色
          c.beginPath();
          c.arc(0, 0, f.r, 0, Math.PI * 2);
          c.fill();
          c.lineWidth = 0.8;
          c.strokeStyle = "rgba(26,26,26,0.28)";
          c.stroke();
        } else if (season === "maple") {
          drawMaple(f);
        } else {
          drawPetal(f);
        }
        c.restore();
      }
      raf = requestAnimationFrame(tick);
    };

    const onVis = () => {
      cancelAnimationFrame(raf);
      if (!document.hidden) {
        last = performance.now();
        raf = requestAnimationFrame(tick);
      }
    };
    raf = requestAnimationFrame(tick);
    document.addEventListener("visibilitychange", onVis);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      document.removeEventListener("visibilitychange", onVis);
      c.clearRect(0, 0, w, h);
    };
  }, [season]);

  if (!season) return null;
  return <canvas ref={ref} aria-hidden className="pointer-events-none absolute inset-0 z-[15] h-full w-full" />;
}
