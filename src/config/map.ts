/**
 * 地圖設定集中在這裡。OpenFreeMap 公開服務不保證永久提供，
 * 要換圖資時只改 MAP_STYLE_URL（以及必要時的 MAP_ATTRIBUTION）。
 */
export const MAP_STYLE_URL =
  process.env.NEXT_PUBLIC_MAP_STYLE_URL ?? "https://tiles.openfreemap.org/styles/liberty";

/** liberty 的圖資來源已自帶來源標示。換成沒有附標示的圖資時，把這個改成 false，就會改用下面的 MAP_ATTRIBUTION。 */
export const MAP_STYLE_HAS_ATTRIBUTION = true;

/** 備用的來源標示（必須保留，不可移除）。 */
export const MAP_ATTRIBUTION = [
  '<a href="https://openfreemap.org" target="_blank" rel="noopener">OpenFreeMap</a>',
  '<a href="https://www.openmaptiles.org/" target="_blank" rel="noopener">© OpenMapTiles</a>',
  'Data from <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>',
];

/** 首頁地球全景：台灣到日本之間。 */
export const HOME_VIEW = {
  center: [128.5, 30.5] as [number, number],
  zoom: 3.1,
  pitch: 0,
  bearing: 0,
};

/** 開場從更遠的高空進場。 */
export const INTRO_VIEW = {
  center: [100, 18] as [number, number],
  zoom: 0.9,
};

/** 地圖印刷色（覆寫 liberty 樣式的部分顏色，讓它像旅遊書摺頁地圖）。 */
export const MAP_INKS = {
  land: "#eef1ec",
  water: "#8fd3e8",
  park: "#c6e6b8",
  wood: "#cfe8c2",
  building3d: "#f7f8f5",
  road: "#ffffff",
  roadCasing: "#cfd6c8",
  rail: "#9aa39a",
  label: "#1a1a1a",
  labelMute: "#5a5f58",
  boundary: "#8a8f87",
};
