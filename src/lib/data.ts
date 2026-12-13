import destinationsJson from "../../data/destinations.json";
import spotsJson from "../../data/spots.json";
import toursJson from "../../data/tours.json";
import placesJson from "../../data/places.json";
import itinerariesJson from "../../data/itineraries.json";

export type LngLat = [number, number];

export type Camera = { zoom: number; pitch: number; bearing: number };

export type Destination = {
  slug: string;
  name: string;
  nameJa: string;
  romaji: string;
  region: "domestic" | "overseas";
  country: string;
  color: string;
  /** 印在地區色上的文字顏色（確保對比） */
  onColor: string;
  center: LngLat;
  camera: Camera;
  blurb: string;
  /** 地球視角時標籤放在點的下方（避免與鄰近目的地重疊） */
  labelBelow?: boolean;
};

export type Spot = {
  id: string;
  destination: string;
  name: string;
  nameJa: string;
  romaji: string;
  lngLat: LngLat;
  camera: Camera;
  note: string;
  /** Google 地圖「分享 → 嵌入地圖」的 iframe src；空字串代表尚未提供。 */
  streetViewEmbedUrl: string;
  /** 夜景站：鏡頭到這裡時地圖自動切成夜晚色調 */
  night?: boolean;
};

export type Tour = {
  id: string;
  title: string;
  days: number;
  /** 取自原網站首頁的「起」價，僅供參考。 */
  priceFrom: number | null;
  departFrom: string | null;
  url: string;
  destinations: string[];
  spots: string[];
  published: boolean;
};

export const destinations = destinationsJson as Destination[];
export const spots = spotsJson as Spot[];
export const tours = (toursJson as Tour[]).filter((t) => t.published);

export function getDestination(slug: string | null | undefined) {
  return destinations.find((d) => d.slug === slug) ?? null;
}

export function spotsOf(slug: string) {
  return spots.filter((s) => s.destination === slug);
}

export function toursOf(slug: string) {
  return tours
    .filter((t) => t.destinations.includes(slug))
    .sort((a, b) => (a.priceFrom ?? Infinity) - (b.priceFrom ?? Infinity));
}

export function minPrice(slug: string) {
  const prices = toursOf(slug)
    .map((t) => t.priceFrom)
    .filter((p): p is number => p != null);
  return prices.length ? Math.min(...prices) : null;
}

export const formatPrice = (n: number) => `NT$${n.toLocaleString("en-US")}`;

/** 把原網站的長標題拆成「主打」與「景點」兩段，方便排版。 */
export function splitTitle(title: string) {
  const parts = title.split(/[｜|]/).map((p) => p.trim()).filter(Boolean);
  // 最長的那段通常是景點串
  let idx = 0;
  parts.forEach((p, i) => {
    if (p.length > parts[idx].length) idx = i;
  });
  const main = parts[idx] ?? title;
  const tags = parts.filter((_, i) => i !== idx);
  return { main, tags };
}

// ---- 每日行程路線 ----

type PlaceRecord = {
  name: string;
  nameJa: string;
  lngLat: LngLat;
  kind: "airport" | "sight";
  /** 座標為概略位置，上架前請再確認 */
  approx: boolean;
  streetViewEmbedUrl: string;
  /** 夜景站：鏡頭到這裡時地圖自動切成夜晚色調 */
  night?: boolean;
};

type ItineraryRecord = { day: number; title: string; stops: string[]; note?: string };

const places = placesJson as unknown as Record<string, PlaceRecord>;
const itineraries = itinerariesJson as unknown as Record<string, ItineraryRecord[]>;

/** 路線上的一站（景點或機場） */
export type Stop = {
  id: string;
  name: string;
  nameJa: string;
  lngLat: LngLat;
  kind: "airport" | "sight";
  approx: boolean;
  streetViewEmbedUrl: string;
  /** 夜景站：鏡頭到這裡時地圖自動切成夜晚色調 */
  night?: boolean;
  note?: string;
  /** 全程第幾站（地圖上的編號） */
  seq: number;
  day: number;
};

export type RouteDay = { day: number; title: string; note?: string; color: string; onColor: string; stops: Stop[] };

/** 每天一種印刷色（文字色確保對比） */
export const DAY_INKS: { color: string; onColor: string }[] = [
  { color: "#e4007f", onColor: "#ffffff" },
  { color: "#f39800", onColor: "#1a1a1a" },
  { color: "#00895a", onColor: "#ffffff" },
  { color: "#0072bc", onColor: "#ffffff" },
  { color: "#7b3fa0", onColor: "#ffffff" },
  { color: "#1a1a1a", onColor: "#ffffff" },
];

function resolvePlace(id: string): Omit<Stop, "seq" | "day"> | null {
  const s = spots.find((x) => x.id === id);
  if (s)
    return {
      id,
      name: s.name,
      nameJa: s.nameJa,
      lngLat: s.lngLat,
      kind: "sight",
      approx: false,
      streetViewEmbedUrl: s.streetViewEmbedUrl,
      night: s.night,
      note: s.note,
    };
  const p = places[id];
  if (!p) return null;
  return { id, name: p.name, nameJa: p.nameJa, lngLat: p.lngLat, kind: p.kind, approx: p.approx, streetViewEmbedUrl: p.streetViewEmbedUrl, night: p.night };
}

export function getRoute(tourId: string | null | undefined): RouteDay[] | null {
  if (!tourId) return null;
  const it = itineraries[tourId];
  if (!it) return null;
  let seq = 0;
  return it.map((d, i) => ({
    day: d.day,
    title: d.title,
    note: d.note,
    ...DAY_INKS[i % DAY_INKS.length],
    stops: d.stops
      .map((id) => resolvePlace(id))
      .filter((p): p is NonNullable<typeof p> => p != null)
      .map((p) => ({ ...p, seq: ++seq, day: d.day })),
  }));
}

export function hasRoute(tourId: string) {
  return !!itineraries[tourId];
}

/** Google 地圖官方網址：在新分頁打開該座標附近的街景（不需要金鑰） */
export function streetViewLink([lng, lat]: LngLat) {
  return `https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=${lat},${lng}`;
}
