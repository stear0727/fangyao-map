"use client";

import { X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { Destination } from "@/lib/data";

/** 轉盤選目的地：每個目的地一格，轉完停在哪裡就飛去哪裡。 */
export default function DestinationWheel({
  open,
  destinations,
  onPick,
  onClose,
}: {
  open: boolean;
  destinations: Destination[];
  onPick: (slug: string) => void;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [angle, setAngle] = useState(0);
  const [result, setResult] = useState<Destination | null>(null);
  const [spinning, setSpinning] = useState(false);
  const n = destinations.length;
  const seg = 360 / n;

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  const spin = () => {
    if (spinning) return;
    const pick = Math.floor(Math.random() * n);
    // 讓第 pick 格的中間停在正上方的指針下，加上幾圈與一點偏移
    const jitter = (Math.random() - 0.5) * seg * 0.6;
    const base = angle - (angle % 360);
    setAngle(base + 360 * 5 + (360 - (pick * seg + seg / 2)) + jitter);
    setResult(destinations[pick]);
    setSpinning(true);
  };

  const finish = () => {
    if (!spinning || !result) return;
    setSpinning(false);
    window.setTimeout(() => onPick(result.slug), 650);
  };

  // 扇形路徑
  const r = 120;
  const arc = (i: number) => {
    const a0 = ((i * seg - 90) * Math.PI) / 180;
    const a1 = (((i + 1) * seg - 90) * Math.PI) / 180;
    return `M0 0 L${r * Math.cos(a0)} ${r * Math.sin(a0)} A${r} ${r} 0 ${seg > 180 ? 1 : 0} 1 ${r * Math.cos(a1)} ${r * Math.sin(a1)}Z`;
  };

  return (
    <dialog
      ref={ref}
      onClose={() => {
        setResult(null);
        setSpinning(false);
        onClose();
      }}
      aria-label="轉盤選目的地"
      className="m-auto w-[min(92vw,400px)] rounded-2xl border-2 border-ink bg-paper p-5 text-ink backdrop:bg-ink/60"
    >
      <div className="flex items-center">
        <p className="font-display text-[22px]">轉一下，去哪都好</p>
        <button
          type="button"
          onClick={() => ref.current?.close()}
          className="ml-auto grid size-10 place-items-center rounded-full hover:bg-ink/10"
          aria-label="關閉轉盤"
        >
          <X aria-hidden size={20} strokeWidth={2.5} />
        </button>
      </div>

      <div className="relative mx-auto mt-3 aspect-square w-full max-w-[300px]">
        {/* 指針 */}
        <svg aria-hidden viewBox="0 0 24 20" className="absolute left-1/2 top-[-6px] z-10 w-7 -translate-x-1/2">
          <path d="M2 2h20L12 18z" fill="var(--color-ink)" stroke="#fff" strokeWidth="2" strokeLinejoin="round" />
        </svg>
        <svg
          viewBox="-126 -126 252 252"
          className="wheel h-full w-full"
          style={{ transform: `rotate(${angle}deg)` }}
          onTransitionEnd={finish}
          role="img"
          aria-label={destinations.map((d) => d.name).join("、")}
        >
          <circle r="124" fill="var(--color-ink)" />
          {destinations.map((d, i) => {
            const mid = ((i + 0.5) * seg - 90) * (Math.PI / 180);
            return (
              <g key={d.slug}>
                <path d={arc(i)} fill={d.color} stroke="#fff" strokeWidth="3" />
                <text
                  x={r * 0.6 * Math.cos(mid)}
                  y={r * 0.6 * Math.sin(mid)}
                  fill={d.onColor}
                  fontSize="26"
                  fontWeight="700"
                  textAnchor="middle"
                  dominantBaseline="central"
                  className="font-display"
                >
                  {d.name}
                </text>
              </g>
            );
          })}
          <circle r="22" fill="#fff" stroke="var(--color-ink)" strokeWidth="3" />
        </svg>
      </div>

      <p className="mt-4 min-h-[1.5em] text-center text-[16px] font-bold" aria-live="polite">
        {result && !spinning ? `就決定是${result.name}！準備起飛…` : spinning ? "轉呀轉…" : " "}
      </p>
      <button
        type="button"
        onClick={spin}
        disabled={spinning || (!!result && !spinning)}
        className="mt-3 flex h-14 w-full items-center justify-center rounded-lg border-2 border-ink bg-yolk text-[18px] font-bold transition-transform active:scale-[0.98] disabled:opacity-50"
      >
        轉！
      </button>
    </dialog>
  );
}
