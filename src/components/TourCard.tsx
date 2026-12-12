import { ExternalLink, Route } from "lucide-react";
import { formatPrice, hasRoute, splitTitle, type Spot, type Tour } from "@/lib/data";

export default function TourCard({
  tour,
  color,
  onColor,
  highlightSpot,
  onOpenRoute,
}: {
  tour: Tour;
  color: string;
  onColor: string;
  highlightSpot: Spot | null;
  onOpenRoute?: (tourId: string) => void;
}) {
  const { main, tags: rawTags } = splitTitle(tour.title);
  const tags = rawTags.filter((t) => !(tour.departFrom && t.includes(`${tour.departFrom}出發`)));
  const passes = highlightSpot && tour.spots.includes(highlightSpot.id);
  const stops = main.split(/[.．・]/).map((s) => s.trim()).filter(Boolean);

  return (
    <article
      className="rounded-lg border-2 border-ink bg-paper p-4 transition-shadow duration-300"
      style={passes ? { boxShadow: `0 0 0 3px ${color}` } : undefined}
    >
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="rounded bg-ink px-2 py-0.5 text-[13px] font-bold text-white">{tour.days} 天</span>
        {tour.departFrom && (
          <span className="rounded border border-ink px-2 py-0.5 text-[13px] font-bold">{tour.departFrom}出發</span>
        )}
        {passes && (
          <span className="rounded px-2 py-0.5 text-[13px] font-bold" style={{ background: color, color: onColor }}>
            經過 {highlightSpot!.name}
          </span>
        )}
        {tags.map((t) => (
          <span key={t} className="text-[13px] text-ink-mute">
            {t}
          </span>
        ))}
      </div>

      <h3 className="mt-2.5 text-[17px] font-bold leading-snug">
        {stops.map((s, i) => (
          <span key={i}>
            {s}
            {i < stops.length - 1 && <span className="mx-0.5 text-ink-mute">・</span>}
          </span>
        ))}
      </h3>

      <div className="mt-3 flex items-end justify-between gap-3">
        <div>
          {tour.priceFrom != null ? (
            <>
              <p className="tabular font-figure text-[26px] font-bold leading-none">
                {formatPrice(tour.priceFrom)}
                <span className="font-sans ml-1 text-[14px] font-bold">起</span>
              </p>
              <p className="mt-1 text-[12px] text-ink-mute">參考價，以原商品頁為準</p>
            </>
          ) : (
            <p className="text-[14px] text-ink-mute">價格示意，請見原商品頁</p>
          )}
        </div>
        <a
          href={tour.url}
          target="_blank"
          rel="noopener noreferrer"
          className="flex h-12 shrink-0 items-center gap-1.5 rounded-lg bg-ink px-4 text-[16px] font-bold text-white no-underline transition-colors hover:bg-ink-soft"
        >
          查看行程
          <ExternalLink aria-hidden size={17} strokeWidth={2.5} />
          <span className="sr-only">（開新分頁到方耀旅行社原商品頁）</span>
        </a>
      </div>

      {onOpenRoute && hasRoute(tour.id) && (
        <button
          type="button"
          onClick={() => onOpenRoute(tour.id)}
          className="mt-3 flex h-12 w-full items-center justify-center gap-2 rounded-lg border-2 border-ink bg-yolk text-[16px] font-bold transition-transform active:scale-[0.98]"
        >
          <Route aria-hidden size={19} strokeWidth={2.25} />
          看每日路線與街景（{tour.days} 天）
        </button>
      )}
    </article>
  );
}
