// 氣氛特效共用：季節判斷、偏好設定、起飛與到站音效。

export type Season = "maple" | "sakura" | "snow" | null;

export const SEASON_LABEL: Record<Exclude<Season, null>, string> = {
  maple: "楓葉",
  sakura: "櫻花",
  snow: "雪花",
};

/**
 * 決定飄什麼：
 * 1. 行程標題有楓紅／櫻花／雪的字眼，就照行程主題。
 * 2. 否則依日本當地月份：3–4 月櫻花、10–11 月楓葉、12–2 月下雪，其他月份不飄。
 */
export function seasonFor(title: string | null | undefined, now = new Date()): Season {
  if (title) {
    if (/楓|紅葉/.test(title)) return "maple";
    if (/櫻|賞花|花見/.test(title)) return "sakura";
    if (/雪|冬/.test(title)) return "snow";
  }
  const month = Number(new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Tokyo", month: "numeric" }).format(now));
  if (month === 3 || month === 4) return "sakura";
  if (month === 10 || month === 11) return "maple";
  if (month === 12 || month <= 2) return "snow";
  return null;
}

// ---- 偏好設定（存在瀏覽器裡） ----

export type AmbiencePrefs = { fx: boolean; terrain: boolean; sound: boolean };

const KEY = "fangyao-ambience";

export function loadPrefs(): AmbiencePrefs {
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fallback: AmbiencePrefs = { fx: !reduce, terrain: true, sound: false };
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? "{}") as Partial<AmbiencePrefs>;
    return { ...fallback, ...saved };
  } catch {
    return fallback;
  }
}

export function savePrefs(p: AmbiencePrefs) {
  try {
    localStorage.setItem(KEY, JSON.stringify(p));
  } catch {
    /* 無痕模式等情況存不了，就只在這次有效 */
  }
}

// ---- 音效：用 Web Audio 即時合成，不需要音檔、沒有授權問題；預設靜音 ----

let ctx: AudioContext | null = null;
let enabled = false;

export function setSoundEnabled(on: boolean) {
  enabled = on;
  // 必須在使用者點擊時建立／喚醒，瀏覽器才允許出聲
  if (on) {
    ctx ??= new AudioContext();
    void ctx.resume();
  }
}

function ready() {
  return enabled && ctx && ctx.state === "running" ? ctx : null;
}

/** 起飛：一陣由低到高的輕柔風聲 */
export function playTakeoff() {
  const ac = ready();
  if (!ac) return;
  const dur = 1.4;
  const buf = ac.createBuffer(1, Math.floor(ac.sampleRate * dur), ac.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  const src = ac.createBufferSource();
  src.buffer = buf;
  const filter = ac.createBiquadFilter();
  filter.type = "bandpass";
  filter.Q.value = 1.2;
  const t = ac.currentTime;
  filter.frequency.setValueAtTime(280, t);
  filter.frequency.exponentialRampToValueAtTime(1600, t + dur);
  const gain = ac.createGain();
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(0.09, t + 0.45);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(filter).connect(gain).connect(ac.destination);
  src.start(t);
  src.stop(t + dur);
}

/** 到站：兩個輕敲的鈴音 */
export function playArrive() {
  const ac = ready();
  if (!ac) return;
  const t = ac.currentTime;
  [659.25, 987.77].forEach((freq, i) => {
    const start = t + i * 0.16;
    const osc = ac.createOscillator();
    osc.type = "sine";
    osc.frequency.value = freq;
    const gain = ac.createGain();
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(0.07, start + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.9);
    osc.connect(gain).connect(ac.destination);
    osc.start(start);
    osc.stop(start + 0.95);
  });
}
