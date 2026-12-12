"use client";

import { destinations } from "@/lib/data";

/** 摺頁地圖右緣的書口索引標籤 */
export default function IndexTabs({
  active,
  onSelect,
}: {
  active: string | null;
  onSelect: (slug: string) => void;
}) {
  return (
    <nav aria-label="目的地索引" className="absolute right-0 top-10 z-20 flex flex-col gap-1.5 lg:top-16 lg:gap-2">
      {destinations.map((d) => {
        const on = d.slug === active;
        return (
          <button
            key={d.slug}
            type="button"
            onClick={() => onSelect(d.slug)}
            aria-current={on ? "true" : undefined}
            className="font-display rounded-l-lg border-y-2 border-l-2 py-3 text-[17px] leading-none shadow-[0_2px_4px_rgb(0_0_0/0.25)] transition-[padding,transform] duration-300 ease-out-expo [writing-mode:vertical-rl] hover:-translate-x-1 lg:py-4 lg:text-[20px]"
            style={{
              background: d.color,
              color: d.onColor,
              borderColor: on ? "var(--color-ink)" : "#fff",
              paddingInline: on ? "16px" : "9px",
            }}
          >
            {d.name}
          </button>
        );
      })}
    </nav>
  );
}
