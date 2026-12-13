/** 翻牌看板：文字換掉時，一個字一個字像機場看板那樣翻上來。 */
export default function FlapText({ text, className = "" }: { text: string; className?: string }) {
  return (
    <span className={className}>
      <span className="sr-only">{text}</span>
      {Array.from(text).map((c, i) => (
        <span
          // 文字一變就整組重建，重播翻牌動畫
          key={`${text}-${i}`}
          aria-hidden
          className={c === " " ? "inline-block w-[0.3em]" : "flap-char"}
          style={{ animationDelay: `${Math.min(i, 16) * 38}ms` }}
        >
          {c === " " ? "" : c}
        </span>
      ))}
    </span>
  );
}
