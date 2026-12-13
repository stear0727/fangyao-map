"use client";

import { Flower2, Leaf, Mountain, Snowflake, Volume2, VolumeX } from "lucide-react";
import { SEASON_LABEL, type AmbiencePrefs, type Season } from "@/lib/ambience";

/** 地圖右下角、縮放鈕上方的氣氛開關：季節飄落、立體地形、音效（預設靜音）。 */
export default function AmbienceControls({
  prefs,
  season,
  onChange,
}: {
  prefs: AmbiencePrefs;
  season: Season;
  onChange: (p: AmbiencePrefs) => void;
}) {
  const SeasonIcon = season === "maple" ? Leaf : season === "sakura" ? Flower2 : Snowflake;
  const btn =
    "grid size-[33px] place-items-center border-b border-rule last:border-b-0 aria-pressed:bg-yolk hover:bg-land aria-pressed:hover:bg-yolk";

  return (
    <div
      role="group"
      aria-label="氣氛特效"
      className="absolute bottom-[112px] right-[10px] z-20 flex flex-col overflow-hidden rounded-md border-2 border-ink bg-white text-ink"
    >
      {season && (
        <button
          type="button"
          aria-pressed={prefs.fx}
          onClick={() => onChange({ ...prefs, fx: !prefs.fx })}
          className={btn}
          aria-label={`季節飄落（${SEASON_LABEL[season]}）`}
          title={`季節飄落（${SEASON_LABEL[season]}）`}
        >
          <SeasonIcon aria-hidden size={17} strokeWidth={2.25} />
        </button>
      )}
      <button
        type="button"
        aria-pressed={prefs.terrain}
        onClick={() => onChange({ ...prefs, terrain: !prefs.terrain })}
        className={btn}
        aria-label="立體地形"
        title="立體地形"
      >
        <Mountain aria-hidden size={17} strokeWidth={2.25} />
      </button>
      <button
        type="button"
        aria-pressed={prefs.sound}
        onClick={() => onChange({ ...prefs, sound: !prefs.sound })}
        className={btn}
        aria-label={prefs.sound ? "音效：開" : "音效：關"}
        title={prefs.sound ? "音效：開" : "音效：關"}
      >
        {prefs.sound ? <Volume2 aria-hidden size={17} strokeWidth={2.25} /> : <VolumeX aria-hidden size={17} strokeWidth={2.25} />}
      </button>
    </div>
  );
}
