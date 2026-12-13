import { Marker, type Map as MLMap } from "maplibre-gl";
import type { LngLat, Transport } from "@/lib/data";

/**
 * 「帶我走一遍」的交通工具：飛機與遊覽車用同一套俯視剪影風格（墨黑車身、白邊、黃色駕駛艙／擋風玻璃），
 * 機頭／車頭朝上（北），由地圖旋轉成前進方向。
 */
export const VEHICLE_SVG: Record<Transport, string> = {
  flight:
    '<svg viewBox="0 0 32 32" aria-hidden="true">' +
    '<path class="v-body" d="M16 1.8c1.2 0 2.1 1.2 2.1 2.9v7.6l10.6 6.3v3l-10.6-3.3v6.6l3.4 2.7v2.3L16 28.3l-5.5 1.6v-2.3l3.4-2.7v-6.6L3.3 21.6v-3l10.6-6.3V4.7c0-1.7.9-2.9 2.1-2.9z"/>' +
    '<path class="v-accent" d="M14.7 5.2h2.6v2.6h-2.6z"/>' +
    "</svg>",
  bus:
    '<svg viewBox="0 0 32 32" aria-hidden="true">' +
    '<path class="v-mirror" d="M9.6 7.2 7.4 8.6M22.4 7.2l2.2 1.4"/>' +
    '<rect class="v-body" x="9.5" y="2.6" width="13" height="27" rx="3.2"/>' +
    '<rect class="v-accent" x="11" y="4.3" width="10" height="4.2" rx="1.2"/>' +
    '<path class="v-line" d="M12.3 13h7.4M12.3 17.4h7.4M12.3 21.8h7.4"/>' +
    "</svg>",
};

export const VEHICLE_LABEL: Record<Transport, string> = { flight: "飛機", bus: "遊覽車" };

const FADE_MS = 420;

/** 一台交通工具＝地面影子＋本體兩個標記；本體可以往上抬（飛行高度），影子留在地面。 */
export class Vehicle {
  kind: Transport | null = null;
  /** 目前所在位置（停車點） */
  at: LngLat | null = null;
  private body: Marker;
  private shadow: Marker;
  private bodyEl: HTMLDivElement;
  private shadowEl: HTMLDivElement;
  private inner: HTMLDivElement;
  private shadowInner: HTMLDivElement;
  private onMap = false;
  private removeTimer = 0;

  constructor() {
    this.bodyEl = document.createElement("div");
    this.bodyEl.className = "vehicle";
    this.bodyEl.innerHTML = '<div class="vehicle__fade"><div class="vehicle__inner"></div></div>';
    this.inner = this.bodyEl.querySelector(".vehicle__inner") as HTMLDivElement;
    this.shadowEl = document.createElement("div");
    this.shadowEl.className = "vehicle vehicle--shadow";
    this.shadowEl.innerHTML = '<div class="vehicle__fade"><div class="vehicle__inner"></div></div>';
    this.shadowInner = this.shadowEl.querySelector(".vehicle__inner") as HTMLDivElement;
    // 影子貼地（跟著地圖傾斜），本體面向觀眾；兩者都跟地圖北方對齊旋轉
    this.shadow = new Marker({ element: this.shadowEl, rotationAlignment: "map", pitchAlignment: "map" });
    this.body = new Marker({ element: this.bodyEl, rotationAlignment: "map", pitchAlignment: "viewport" });
  }

  get visible() {
    return this.onMap && this.bodyEl.dataset.state !== "out";
  }

  /** 出現在某處（淡入、往前開出一小段） */
  show(map: MLMap, kind: Transport, at: LngLat, bearing: number) {
    window.clearTimeout(this.removeTimer);
    if (this.kind !== kind) {
      this.inner.innerHTML = VEHICLE_SVG[kind];
      this.shadowInner.innerHTML = VEHICLE_SVG[kind];
      this.bodyEl.dataset.kind = kind;
      this.shadowEl.dataset.kind = kind;
      this.kind = kind;
    }
    this.place(at, bearing, 0, kind === "flight" ? 0.8 : 1);
    if (!this.onMap) {
      this.shadow.addTo(map);
      this.body.addTo(map);
      this.onMap = true;
    }
    for (const el of [this.bodyEl, this.shadowEl]) {
      el.dataset.state = "";
      void el.offsetWidth; // 重新觸發進場動畫
      el.dataset.state = "in";
    }
  }

  /** 放到某處；lift 是離地高度（螢幕像素），scale 是本體縮放 */
  place(at: LngLat, bearing: number, lift: number, scale: number) {
    this.at = at;
    this.shadow.setLngLat(at).setRotation(bearing);
    this.body.setLngLat(at).setRotation(bearing).setOffset([0, -lift]);
    this.inner.style.transform = `scale(${scale})`;
    const air = Math.min(1, lift / 48);
    this.shadowInner.style.transform = `scale(${1 - air * 0.3})`;
    this.shadowInner.style.opacity = String(0.32 - air * 0.16);
  }

  /** 淡出後從地圖移除（MapLibre 會改標記本身的 opacity，所以淡出做在內層，結束後直接移除） */
  hide() {
    if (!this.onMap) return;
    this.bodyEl.dataset.state = "out";
    this.shadowEl.dataset.state = "out";
    window.clearTimeout(this.removeTimer);
    this.removeTimer = window.setTimeout(() => this.remove(), FADE_MS);
  }

  remove() {
    window.clearTimeout(this.removeTimer);
    this.body.remove();
    this.shadow.remove();
    this.onMap = false;
  }
}

/** 二次貝茲曲線：遊覽車的示意路線（微彎，車頭會跟著轉） */
export function busPath(from: LngLat, to: LngLat) {
  const dx = to[0] - from[0];
  const dy = to[1] - from[1];
  // 控制點在中點往右側偏一點
  const ctrl: LngLat = [(from[0] + to[0]) / 2 + dy * 0.14, (from[1] + to[1]) / 2 - dx * 0.14];
  return (t: number): LngLat => {
    const u = 1 - t;
    return [
      u * u * from[0] + 2 * u * t * ctrl[0] + t * t * to[0],
      u * u * from[1] + 2 * u * t * ctrl[1] + t * t * to[1],
    ];
  };
}

export const VEHICLE_FADE_MS = FADE_MS;
