import photosJson from "../../data/photos.json";
import type { Season } from "./ambience";

/** 一張到站照片與它的署名（授權要求標示作者與授權，不可拿掉）。 */
export type Photo = {
  src: string;
  srcSm: string;
  season: Exclude<Season, null> | null;
  author: string;
  license: string;
  licenseUrl: string;
  source: string;
  title: string;
};

const photos = photosJson as unknown as Record<string, Photo[]>;

/** 地點的照片；當季照片（例如楓紅團的紅葉照）排第一張。 */
export function photosOf(id: string | null | undefined, season: Season = null): Photo[] {
  const list = (id && photos[id]) || [];
  if (!season) return list;
  const hit = list.findIndex((p) => p.season === season);
  if (hit <= 0) return list;
  return [list[hit], ...list.filter((_, i) => i !== hit)];
}

/** 導覽時預先載入下一站的主照片，到站時不用等 */
export function preloadPhoto(p: Photo | undefined) {
  if (!p) return;
  const img = new Image();
  img.src = window.matchMedia("(min-width: 1024px)").matches ? p.src : p.srcSm;
}
