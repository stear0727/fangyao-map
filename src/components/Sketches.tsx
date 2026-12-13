/** 手繪小插圖：每個目的地一張簡單的線條畫（線色跟著 currentColor）。 */

function Pagoda() {
  // 京都：五重塔
  const tiers = [0, 1, 2, 3, 4].map((i) => {
    const y = 14 + i * 8.6;
    const w = 9 + i * 2.6;
    return (
      <g key={i}>
        <path d={`M${32 - w} ${y + 4.5}C${32 - w / 2} ${y + 2} 28 ${y} 32 ${y - 1}C36 ${y} ${32 + w / 2} ${y + 2} ${32 + w} ${y + 4.5}`} />
        <path d={`M${32 - w * 0.5} ${y + 4}v4.4M${32 + w * 0.5} ${y + 4}v4.4`} />
      </g>
    );
  });
  return (
    <>
      <path d="M32 3.5v9.5M30 7h4M30 10h4" />
      {tiers}
      <path d="M17 57.5h30M21 57.5v-3.6h22v3.6" />
    </>
  );
}

function Castle() {
  // 大阪：天守閣與石垣
  return (
    <>
      <path d="M12 58l4.5-13h31L52 58z" />
      <path d="M17 50.5h30M14.5 54.5h35" opacity=".55" />
      <path d="M20 45V38h24v7M24 38v-6h16v6M27 32v-6h10v6" />
      <path d="M15 39c4-.5 6-2.2 8-4h18c2 1.8 4 3.5 8 4M20 32.5c3-.4 5-1.8 6-3.5h12c1 1.7 3 3.1 6 3.5M24.5 26c2-.4 3.4-1.4 4.2-3h6.6c.8 1.6 2.2 2.6 4.2 3" />
      <path d="M28 23v-4h8v4M26.5 19.5c2-.2 3-1 3.6-2.5h3.8c.6 1.5 1.6 2.3 3.6 2.5" />
      <path d="M29.5 16.5c-.5-1.8.3-3 1.5-3.5M34.5 16.5c.5-1.8-.3-3-1.5-3.5" />
      <path d="M28 42h3M33 42h3M30 35.5h4" />
    </>
  );
}

function Onsen() {
  // 九州：冒煙的火山與溫泉
  return (
    <>
      <path d="M4 40L19 19c2.5-3.4 6-3.4 8.5 0L42 40" />
      <path d="M21.5 17c-1.5-3 1.5-4.5 0-7.5M25.5 16c1.5-3-1.5-5 .5-8" />
      <path d="M8 48c4 0 6-1.5 10-1.5" opacity=".55" />
      <path d="M30 50c0 5.5 7.5 8.5 14 8.5s14-3 14-8.5z" />
      <path d="M27 50h34" />
      <path d="M38 45c-2.5-3 2.5-4.5 0-8M44 45c-2.5-3 2.5-4.5 0-8M50 45c-2.5-3 2.5-4.5 0-8" />
    </>
  );
}

const SKETCH: Record<string, () => React.ReactElement> = { kyoto: Pagoda, osaka: Castle, kyushu: Onsen };

export default function DestSketch({
  slug,
  className = "",
  color,
}: {
  slug: string;
  className?: string;
  color?: string;
}) {
  const Draw = SKETCH[slug];
  if (!Draw) return null;
  return (
    <svg
      aria-hidden
      viewBox="0 0 64 64"
      className={`sketch ${className}`}
      style={color ? { color } : undefined}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <Draw />
    </svg>
  );
}
