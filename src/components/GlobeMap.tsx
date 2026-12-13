"use client";

import {
  AttributionControl,
  Map as MLMap,
  Marker,
  NavigationControl,
  setWorkerUrl,
  type GeoJSONSource,
} from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { useEffect, useRef, useState } from "react";
import {
  HOME_VIEW,
  INTRO_VIEW,
  MAP_ATTRIBUTION,
  MAP_INKS,
  MAP_STYLE_HAS_ATTRIBUTION,
  MAP_STYLE_URL,
  NIGHT_INKS,
  TERRAIN_ATTRIBUTION,
  TERRAIN_EXAGGERATION,
  TERRAIN_TILES,
  type MapInks,
} from "@/config/map";
import { playArrive, playTakeoff } from "@/lib/ambience";
import type { Destination, LngLat, Transport } from "@/lib/data";
import { Vehicle, VEHICLE_FADE_MS, busPath } from "./vehicle";

setWorkerUrl(new URL("maplibre-gl/dist/maplibre-gl-worker.mjs", import.meta.url).toString());

const COLS = 6;
const LETTERS = "ABCDEFGHIJ";

export type GridRefs = Record<string, string | null>;

/** 地圖上的編號圓圈（目的地景點或行程路線的每一站） */
export type Pin = {
  id: string;
  lngLat: LngLat;
  label: string;
  color: string;
  onColor: string;
  title: string;
};

/** 鏡頭要看哪裡；key 改變時才移動 */
export type ViewIntent =
  | { kind: "home"; key: string }
  | {
      kind: "point";
      key: string;
      center: LngLat;
      zoom: number;
      pitch: number;
      bearing: number;
      /** 帶我走一遍：從哪裡、搭什麼到這一站 */
      leg?: { from: LngLat; transport: Transport };
      /** 帶我走一遍：下一段搭什麼（到站後先把那台車／飛機準備好） */
      next?: Transport;
      /** 到站後鏡頭慢慢環繞 */
      orbit?: boolean;
    }
  | { kind: "fit"; key: string; points: LngLat[]; maxZoom: number; pitch: number; bearing: number; orbit?: boolean };

export type RouteLine = { color: string; coords: LngLat[] };

type Props = {
  destinations: Destination[];
  activeDest: Destination | null;
  /** 行程路線模式時隱藏目的地標籤 */
  hideDestinations: boolean;
  pins: Pin[];
  activePinId: string | null;
  /** 已經走過的站：插上小旗子 */
  flaggedIds?: string[];
  lines: RouteLine[];
  view: ViewIntent;
  /** 夜景色調（神戶港、道頓堀等夜景站） */
  night: boolean;
  /** 立體地形 */
  terrain: boolean;
  onSelectDest: (slug: string) => void;
  onSelectPin: (id: string) => void;
  onGrid: (refs: GridRefs) => void;
  /** 鏡頭降落（到站）時通知，參數是 view.key */
  onArrive?: (key: string) => void;
  /** 交通工具移動中（飛機或遊覽車）；到站時給 null */
  onTransit?: (kind: Transport | null) => void;
  /** 數字改變時略過目前的移動動畫，直接到站 */
  skip?: number;
  onUnsupported: () => void;
};

/** 起點到終點的大圓初始方位角（度，北方為 0，順時針） */
function bearingBetween([lng1, lat1]: LngLat, [lng2, lat2]: LngLat) {
  const r = Math.PI / 180;
  const y = Math.sin((lng2 - lng1) * r) * Math.cos(lat2 * r);
  const x = Math.cos(lat1 * r) * Math.sin(lat2 * r) - Math.sin(lat1 * r) * Math.cos(lat2 * r) * Math.cos((lng2 - lng1) * r);
  return Math.atan2(y, x) / r;
}

/** 把印刷色套到 liberty 樣式上；白天與夜景共用同一套規則，只換顏色。 */
function applyInks(map: MLMap, inks: MapInks) {
  const paint = (layer: string, prop: Parameters<MLMap["setPaintProperty"]>[1], value: Parameters<MLMap["setPaintProperty"]>[2]) => {
    if (map.getLayer(layer)) map.setPaintProperty(layer, prop, value);
  };
  const halo = inks.halo ?? "#ffffff";
  paint("background", "background-color", inks.land);
  paint("water", "fill-color", inks.water);
  paint("park", "fill-color", inks.park);
  paint("landcover_wood", "fill-color", inks.wood);
  paint("building-3d", "fill-extrusion-color", inks.building3d);
  paint("hillshade", "hillshade-highlight-color", inks === NIGHT_INKS ? "rgba(255,255,255,0.06)" : "rgba(255,255,255,0.45)");
  paint("hillshade", "hillshade-shadow-color", inks === NIGHT_INKS ? "rgba(0,0,0,0.45)" : "rgba(26,26,26,0.3)");
  for (const layer of map.getStyle().layers) {
    const id = layer.id;
    if (/^(landuse_|landcover_(grass|wetland|sand|ice))/.test(id) && layer.type === "fill") {
      paint(id, "fill-color", inks.land);
      paint(id, "fill-opacity", 1);
    }
    if (layer.type === "line" && /^(road_|bridge_|tunnel_)/.test(id) && !/rail/.test(id)) {
      paint(id, "line-color", /casing/.test(id) ? inks.roadCasing : inks.road);
    }
    if (layer.type === "line" && /rail/.test(id)) paint(id, "line-color", inks.rail);
    if (layer.type === "line" && /^boundary/.test(id)) paint(id, "line-color", inks.boundary);
    if (layer.type === "symbol" && /^(label_|highway-name|airport|water_name|waterway_line_label)/.test(id)) {
      paint(id, "text-color", /village|other|highway-name/.test(id) ? inks.labelMute : inks.label);
      paint(id, "text-halo-color", halo);
    }
  }
}

function reducedMotion() {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function webglAvailable() {
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}

export default function GlobeMap({
  destinations,
  activeDest,
  hideDestinations,
  pins,
  activePinId,
  flaggedIds,
  lines,
  view,
  night,
  terrain,
  onSelectDest,
  onSelectPin,
  onGrid,
  onArrive,
  onTransit,
  skip,
  onUnsupported,
}: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MLMap | null>(null);
  const destMarkers = useRef(new Map<string, Marker>());
  const spotMarkers = useRef(new Map<string, Marker>());
  const orbiting = useRef(false);
  const vehicleRef = useRef<Vehicle | null>(null);
  /** 移動中時可呼叫：略過動畫直接到站 */
  const skipRef = useRef<(() => void) | null>(null);
  /** 景點避讓排版：在地圖建立時只註冊一次事件，內容隨狀態更新 */
  const layoutRef = useRef<() => void>(() => {});
  const [ready, setReady] = useState(false);
  const [size, setSize] = useState({ w: 0, h: 0 });

  // 讓事件處理器永遠拿到最新的 callback
  const cb = useRef({ onSelectDest, onSelectPin, onGrid, onArrive, onTransit });
  useEffect(() => {
    cb.current = { onSelectDest, onSelectPin, onGrid, onArrive, onTransit };
  });

  // ---- 建立地圖 ----
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    if (!webglAvailable()) {
      onUnsupported();
      return;
    }
    let map: MLMap;
    try {
      map = new MLMap({
        container: el,
        style: MAP_STYLE_URL,
        center: INTRO_VIEW.center,
        zoom: INTRO_VIEW.zoom,
        attributionControl: false,
        maxPitch: 70,
        canvasContextAttributes: { antialias: true },
      });
    } catch {
      onUnsupported();
      return;
    }
    mapRef.current = map;
    if (process.env.NODE_ENV !== "production") (window as unknown as { __map: MLMap }).__map = map;
    // liberty 樣式的圖資來源已附 OpenFreeMap／OpenMapTiles／OSM 標示；換成沒有附標示的圖資時，改用 MAP_ATTRIBUTION
    map.addControl(
      new AttributionControl({ compact: true, customAttribution: MAP_STYLE_HAS_ATTRIBUTION ? undefined : MAP_ATTRIBUTION }),
      "bottom-left",
    );
    map.addControl(new NavigationControl({ visualizePitch: true }), "bottom-right");

    map.on("style.load", () => {
      map.setProjection({ type: "globe" });
      // 印刷地圖：關掉大氣光暈，地球像印在紙上
      map.setSky({
        "atmosphere-blend": 0,
        "sky-color": "rgba(0,0,0,0)",
        "horizon-color": "rgba(0,0,0,0)",
        "fog-color": "rgba(0,0,0,0)",
      });
      // 地名優先用繁體中文，沒有才用當地名稱（日本地名本來就是漢字）
      for (const layer of map.getStyle().layers) {
        if (layer.type === "symbol" && /^(label_|water_name|waterway_line_label|poi_|airport)/.test(layer.id)) {
          map.setLayoutProperty(layer.id, "text-field", [
            "coalesce",
            ["get", "name:zh-Hant"],
            ["get", "name:zh-TW"],
            ["get", "name"],
          ]);
        }
      }
      if (map.getLayer("natural_earth")) map.setPaintProperty("natural_earth", "raster-opacity", 0.35);
      if (map.getLayer("building-3d")) map.setPaintProperty("building-3d", "fill-extrusion-opacity", 0.92);

      // 摺頁地圖印刷：拿掉路線編號牌與店家圖示，地名加白邊
      for (const layer of map.getStyle().layers) {
        const id = layer.id;
        if (/^(poi_|highway-shield|road_shield|road_one_way)/.test(id)) {
          map.setLayoutProperty(id, "visibility", "none");
        }
        if (layer.type === "symbol" && /^(label_|highway-name|airport)/.test(id)) {
          map.setPaintProperty(id, "text-halo-width", 1.6);
          if (id !== "airport") map.setLayoutProperty(id, "icon-image", "");
        }
      }

      // 地勢：山的陰影（像摺頁地圖的暈渲）＋立體地形用的高程資料
      map.addSource("terrain-dem", {
        type: "raster-dem",
        tiles: [TERRAIN_TILES],
        encoding: "terrarium",
        tileSize: 256,
        maxzoom: 14,
        attribution: TERRAIN_ATTRIBUTION,
      });
      map.addSource("hillshade-dem", {
        type: "raster-dem",
        tiles: [TERRAIN_TILES],
        encoding: "terrarium",
        tileSize: 256,
        maxzoom: 14,
        attribution: TERRAIN_ATTRIBUTION,
      });
      const firstRoad = map.getStyle().layers.find((l) => /^(road_|bridge_|tunnel_|building)/.test(l.id))?.id;
      map.addLayer(
        {
          id: "hillshade",
          type: "hillshade",
          source: "hillshade-dem",
          paint: { "hillshade-exaggeration": 0.35, "hillshade-illumination-anchor": "map" },
        },
        firstRoad,
      );

      // 海面：像印刷地圖的細波紋（同一個水域圖層再疊一層花紋）
      const layers = map.getStyle().layers;
      const wi = layers.findIndex((l) => l.id === "water");
      const water = layers[wi] as { source?: string; "source-layer"?: string; filter?: unknown } | undefined;
      if (water?.source && !map.hasImage("waves")) {
        const c = document.createElement("canvas");
        c.width = 48;
        c.height = 24;
        const g = c.getContext("2d");
        if (g) {
          g.strokeStyle = "rgba(0, 72, 140, 0.55)";
          g.lineWidth = 1.3;
          g.lineCap = "round";
          // 兩排錯開的小浪
          for (const [x, y] of [
            [4, 8],
            [28, 20],
          ]) {
            g.beginPath();
            g.arc(x + 4, y, 4, Math.PI * 1.1, Math.PI * 1.9);
            g.arc(x + 11, y, 4, Math.PI * 1.1, Math.PI * 1.9);
            g.stroke();
          }
          map.addImage("waves", g.getImageData(0, 0, c.width, c.height), { pixelRatio: 2 });
          map.addLayer(
            {
              id: "water-waves",
              type: "fill",
              source: water.source,
              ...(water["source-layer"] ? { "source-layer": water["source-layer"] } : {}),
              ...(water.filter ? { filter: water.filter as never } : {}),
              paint: { "fill-pattern": "waves", "fill-opacity": ["interpolate", ["linear"], ["zoom"], 2, 0.55, 12, 0.25] },
            },
            layers[wi + 1]?.id,
          );
        }
      }

      applyInks(map, MAP_INKS);

      // 行程路線：白邊 + 每天一色
      map.addSource("route", { type: "geojson", data: { type: "FeatureCollection", features: [] } });
      map.addLayer({
        id: "route-casing",
        type: "line",
        source: "route",
        layout: { "line-cap": "round", "line-join": "round" },
        paint: { "line-color": "#ffffff", "line-width": 8 },
      });
      map.addLayer({
        id: "route-line",
        type: "line",
        source: "route",
        layout: { "line-cap": "round", "line-join": "round" },
        paint: { "line-color": ["get", "color"], "line-width": 4 },
      });

      // 航線預告用的虛線
      map.addSource("flight", { type: "geojson", data: { type: "FeatureCollection", features: [] } });
      map.addLayer({
        id: "flight-line",
        type: "line",
        source: "flight",
        layout: { "line-cap": "round" },
        paint: { "line-color": "#1a1a1a", "line-width": 3, "line-dasharray": [1.2, 1.6] },
      });
    });

    map.once("load", () => {
      setReady(true);
      const q = new URLSearchParams(location.search);
      const deepLink = q.get("d") || q.get("t");
      if (!reducedMotion() && !deepLink) {
        map.flyTo({ ...HOME_VIEW, duration: 3800, curve: 1.2, essential: false });
      } else if (!deepLink) {
        map.jumpTo(HOME_VIEW);
      }
    });

    // 地圖持續移動時每格都會觸發 move；已排程就不重排，避免下一格把它取消而永遠跑不到
    let layoutRaf = 0;
    const scheduleLayout = () => {
      if (layoutRaf) return;
      layoutRaf = requestAnimationFrame(() => {
        layoutRaf = 0;
        layoutRef.current();
      });
    };
    map.on("move", scheduleLayout);
    map.on("moveend", scheduleLayout);
    map.on("idle", scheduleLayout);

    // 使用者自己動地圖時停止環繞
    const stopOrbit = () => {
      orbiting.current = false;
    };
    map.on("mousedown", stopOrbit);
    map.on("touchstart", stopOrbit);
    map.on("wheel", stopOrbit);

    map.on("moveend", () => {
      if (orbiting.current && !reducedMotion()) {
        map.easeTo({ bearing: map.getBearing() + 24, duration: 14000, easing: (t) => t });
      }
    });

    const ro = new ResizeObserver(() => setSize({ w: el.clientWidth, h: el.clientHeight }));
    ro.observe(el);
    setSize({ w: el.clientWidth, h: el.clientHeight });

    const markers = destMarkers.current;
    const sMarkers = spotMarkers.current;
    return () => {
      cancelAnimationFrame(layoutRaf);
      ro.disconnect();
      markers.clear();
      sMarkers.clear();
      map.remove();
      mapRef.current = null;
    };
  }, [onUnsupported]);

  // ---- 目的地標籤 ----
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready) return;
    for (const d of destinations) {
      if (destMarkers.current.has(d.slug)) continue;
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "dest-pin";
      btn.style.setProperty("--pin", d.color);
      btn.style.setProperty("--pin-ink", d.onColor);
      btn.setAttribute("aria-label", `飛到${d.name}`);
      btn.dataset.below = String(!!d.labelBelow);
      btn.innerHTML = `<span class="dest-pin__label">${d.name}</span><span class="dest-pin__dot"></span>`;
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        cb.current.onSelectDest(d.slug);
      });
      const m = new Marker({ element: btn, anchor: d.labelBelow ? "top" : "bottom" }).setLngLat(d.center).addTo(map);
      destMarkers.current.set(d.slug, m);
    }
  }, [destinations, ready]);

  // 選中某地時，其他地方退成淡色；進入城市後隱藏自己的標籤（改看景點）
  useEffect(() => {
    destMarkers.current.forEach((m, slug) => {
      const el = m.getElement();
      el.dataset.dim = String(!!activeDest && activeDest.slug !== slug);
      el.style.visibility = hideDestinations || activeDest?.slug === slug ? "hidden" : "visible";
    });
  }, [activeDest, hideDestinations, ready]);

  // ---- 編號圓圈 ----
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready) return;
    spotMarkers.current.forEach((m) => m.remove());
    spotMarkers.current.clear();
    for (const pin of pins) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "spot-pin";
      // 引線與真實位置的小點：被錯開時才看得到
      btn.innerHTML = `<span class="spot-pin__leader" aria-hidden="true"></span><span class="spot-pin__anchor" aria-hidden="true"></span><span class="spot-pin__num">${pin.label}</span><span class="spot-pin__flag" aria-hidden="true"></span>`;
      btn.style.setProperty("--pin", pin.color);
      btn.style.setProperty("--pin-ink", pin.onColor);
      btn.setAttribute("aria-label", pin.title);
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        cb.current.onSelectPin(pin.id);
      });
      const m = new Marker({ element: btn }).setLngLat(pin.lngLat).addTo(map);
      spotMarkers.current.set(pin.id, m);
    }
  }, [pins, ready]);

  useEffect(() => {
    spotMarkers.current.forEach((m, id) => {
      const el = m.getElement();
      el.dataset.active = String(activePinId === id);
      // 選中的永遠疊在最上層
      el.style.zIndex = activePinId === id ? "3" : "1";
      el.dataset.flag = String(!!flaggedIds?.includes(id));
    });
  }, [activePinId, flaggedIds, pins, ready]);

  // ---- 路線 ----
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready) return;
    const src = map.getSource("route") as GeoJSONSource | undefined;
    src?.setData({
      type: "FeatureCollection",
      features: lines
        .filter((l) => l.coords.length > 1)
        .map((l) => ({
          type: "Feature" as const,
          properties: { color: l.color },
          geometry: { type: "LineString" as const, coordinates: l.coords },
        })),
    });
  }, [lines, ready]);

  // ---- 景點圓圈避讓：重疊時沿圓周錯開，畫引線回到真實位置（旅遊書地圖的做法） ----
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready) return;
    const layout = () => {
      const pinSize = window.matchMedia("(min-width: 1024px)").matches ? 34 : 28;
      const minD = pinSize + 4;
      const placed: { x: number; y: number }[] = [];
      // 選中的景點優先固定在原位
      const order = [...pins].sort((a, b) => Number(b.id === activePinId) - Number(a.id === activePinId));
      for (const s of order) {
        const m = spotMarkers.current.get(s.id);
        if (!m) continue;
        const p = map.project(s.lngLat);
        let dx = 0;
        let dy = 0;
        const hit = (x: number, y: number) => placed.some((q) => Math.hypot(q.x - x, q.y - y) < minD);
        if (hit(p.x, p.y)) {
          found: for (const r of [minD * 1.15, minD * 1.9, minD * 2.6]) {
            for (const deg of [-90, -30, -150, 30, 150, 90]) {
              const x = p.x + r * Math.cos((deg * Math.PI) / 180);
              const y = p.y + r * Math.sin((deg * Math.PI) / 180);
              if (!hit(x, y)) {
                dx = x - p.x;
                dy = y - p.y;
                break found;
              }
            }
          }
        }
        placed.push({ x: p.x + dx, y: p.y + dy });
        m.setOffset([dx, dy]);
        const el = m.getElement();
        const len = Math.hypot(dx, dy);
        el.dataset.offset = String(len > 0);
        el.style.setProperty("--lx", `${-dx}px`);
        el.style.setProperty("--ly", `${-dy}px`);
        el.style.setProperty("--len", `${len}px`);
        el.style.setProperty("--angle", `${Math.atan2(-dy, -dx)}rad`);
      }
    };
    layoutRef.current = layout;
    layout();
  }, [pins, activePinId, ready]);

  // ---- 立體地形 ----
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready) return;
    map.setTerrain(terrain ? { source: "terrain-dem", exaggeration: TERRAIN_EXAGGERATION } : null);
  }, [terrain, ready]);

  // ---- 夜景色調 ----
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready) return;
    applyInks(map, night ? NIGHT_INKS : MAP_INKS);
  }, [night, ready]);

  // ---- 鏡頭 ----
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready) return;
    orbiting.current = false;

    let target: { center: LngLat; zoom: number; pitch: number; bearing: number };
    let orbitAfter = false;
    if (view.kind === "point") {
      target = { center: view.center, zoom: view.zoom, pitch: view.pitch, bearing: view.bearing };
    } else if (view.kind === "fit") {
      const pts = view.points;
      const lngs = pts.map((p) => p[0]);
      const lats = pts.map((p) => p[1]);
      target = {
        center: [(Math.min(...lngs) + Math.max(...lngs)) / 2, (Math.min(...lats) + Math.max(...lats)) / 2],
        zoom: view.maxZoom,
        pitch: view.pitch,
        bearing: view.bearing,
      };
      // 依點的範圍與畫面大小決定縮放，手機窄畫面也看得到全部
      if (pts.length > 1) {
        const pad = Math.min(60, map.getContainer().clientWidth * 0.12);
        const cam = map.cameraForBounds(
          [
            [Math.min(...lngs), Math.min(...lats)],
            [Math.max(...lngs), Math.max(...lats)],
          ],
          { padding: { top: pad + 24, bottom: pad, left: pad + 24, right: pad + 40 }, bearing: view.bearing },
        );
        if (cam?.center && cam.zoom != null) {
          const c = cam.center as { lng: number; lat: number };
          target = { ...target, center: [c.lng, c.lat], zoom: Math.min(view.maxZoom, cam.zoom - (view.pitch > 20 ? 0.3 : 0)) };
        }
      }
      orbitAfter = !!view.orbit;
    } else {
      target = { ...HOME_VIEW };
    }
    if (view.kind === "point" && view.orbit) orbitAfter = true;

    const leg = view.kind === "point" ? view.leg : undefined;
    const next = view.kind === "point" ? view.next : undefined;
    const vehicle = (vehicleRef.current ??= new Vehicle());
    const src = map.getSource("flight") as GeoJSONSource | undefined;
    const c0 = map.getCenter();
    const start: LngLat = [c0.lng, c0.lat];
    const dist = (a: LngLat, b: LngLat) => Math.hypot(a[0] - b[0], a[1] - b[1]);
    const far = dist(start, target.center) > 0.3;
    // 帶我走一遍照資料的交通工具；一般瀏覽時距離遠才出現飛機
    const kind: Transport | null = leg ? leg.transport : src && far ? "flight" : null;

    if (reducedMotion()) {
      map.jumpTo(target);
      vehicle.remove();
      cb.current.onTransit?.(null);
      cb.current.onArrive?.(view.key);
      return;
    }

    // 路徑：飛機走直線航道（本體抬高形成弧線），遊覽車沿微彎的示意路線
    // 同一台車已經停在附近就從停車點出發，不要先跳回站點
    const parked = kind === "bus" && vehicle.visible && vehicle.kind === kind && vehicle.at;
    const pathFrom = parked && leg && dist(parked, leg.from) < 0.05 ? parked : (leg?.from ?? start);
    const along = kind === "bus" ? busPath(pathFrom, target.center) : (t: number): LngLat => [
      pathFrom[0] + (target.center[0] - pathFrom[0]) * t,
      pathFrom[1] + (target.center[1] - pathFrom[1]) * t,
    ];
    // 路線邊走邊畫：虛線跟在交通工具後面長出來
    const drawTrail = (k: number, head?: LngLat) => {
      if (!src) return;
      const n = Math.max(1, Math.ceil(k * 32));
      const coords = Array.from({ length: n + 1 }, (_, i) => along((i / n) * k));
      if (head) coords[coords.length - 1] = head;
      src.setData({ type: "Feature", properties: {}, geometry: { type: "LineString", coordinates: coords } });
    };
    src?.setData({ type: "FeatureCollection", features: [] });
    const headingAt = (t: number) => bearingBetween(along(Math.min(t, 0.97)), along(Math.min(t + 0.03, 1)));
    let lastBearing = headingAt(0);

    if (kind) {
      // 同一台車／飛機已經停在這裡就直接出發，否則先淡入
      if (vehicle.visible && vehicle.kind === kind) vehicle.place(pathFrom, lastBearing, 0, kind === "flight" ? 0.8 : 1);
      else vehicle.show(map, kind, pathFrom, lastBearing);
    } else if (vehicle.visible && !next) {
      vehicle.hide();
    }

    const duration = leg ? (kind === "flight" ? 5600 : 4200) : view.kind === "point" ? 2600 : 3600;
    let takeoffAt = 0;
    // 遊覽車停在站點標記前約 72 像素（以到站時的縮放換算成公尺），不要蓋住站號與小旗
    const metersPerPx = (40075016.686 * Math.cos((target.center[1] * Math.PI) / 180)) / (512 * 2 ** target.zoom);
    const meters = (a: LngLat, b: LngLat) =>
      Math.hypot((a[0] - b[0]) * 111320 * Math.cos((a[1] * Math.PI) / 180), (a[1] - b[1]) * 110540);
    let busStopT = 1;
    if (kind === "bus") {
      let lo = 0;
      let hi = 1;
      for (let i = 0; i < 24; i++) {
        const mid = (lo + hi) / 2;
        if (meters(along(mid), target.center) > 72 * metersPerPx) lo = mid;
        else hi = mid;
      }
      busStopT = lo;
    }
    // 飛機：位置就是鏡頭中心（跟 flyTo 同步）
    const onMove = () => {
      const c = map.getCenter();
      const here: LngLat = [c.lng, c.lat];
      // 起飛放大、巡航最高、降落縮小；影子留在地面。高度照時間走：鏡頭拉遠時爬升、拉近時降落
      const tt = Math.min(1, Math.max(0, (performance.now() - takeoffAt) / duration));
      const air = Math.sin(Math.PI * Math.min(1, tt * 1.15));
      if (dist(here, target.center) > 0.02) lastBearing = bearingBetween(here, target.center);
      vehicle.place(here, lastBearing, air * 48, 0.8 + air * 0.55);
      drawTrail(Math.min(1, Math.max(0, 1 - dist(here, target.center) / Math.max(dist(pathFrom, target.center), 1e-6))), here);
    };

    // 遊覽車：鏡頭自己沿示意路線跟車（拉遠 → 跟著開 → 拉近），車永遠在畫面中央、車頭跟著彎道轉
    let raf = 0;
    const ease = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2);
    const lerp = (a: number, b: number, x: number) => a + (b - a) * x;
    const drive = () => {
      const z0 = map.getZoom();
      const p0 = map.getPitch();
      const b0 = map.getBearing();
      const pts = [pathFrom, along(0.5), target.center];
      const lngs = pts.map((p) => p[0]);
      const lats = pts.map((p) => p[1]);
      const fit = map.cameraForBounds(
        [
          [Math.min(...lngs), Math.min(...lats)],
          [Math.max(...lngs), Math.max(...lats)],
        ],
        { padding: 70 },
      );
      const zMid = Math.min(z0, target.zoom, (fit?.zoom ?? z0) + 0.4);
      const t0 = performance.now();
      const frame = () => {
        const tt = Math.min(1, (performance.now() - t0) / duration);
        const k = ease(tt);
        const z = tt < 0.5 ? lerp(z0, zMid, ease(tt * 2)) : lerp(zMid, target.zoom, ease(tt * 2 - 1));
        map.jumpTo({ center: along(k), zoom: z, pitch: lerp(p0, target.pitch, k), bearing: lerp(b0, target.bearing, k) });
        if (k < 0.985) lastBearing = headingAt(k);
        vehicle.place(along(Math.min(k, busStopT)), lastBearing, 0, 1);
        drawTrail(Math.min(k, busStopT));
        if (tt < 1) raf = requestAnimationFrame(frame);
        else land();
      };
      raf = requestAnimationFrame(frame);
    };

    let offLand = () => {};
    let landed = false;
    let arriveTimer = 0;
    let handoverTimer = 0;
    const land = () => {
      if (landed) return;
      landed = true;
      skipRef.current = null;
      map.off("move", onMove);
      offLand();
      src?.setData({ type: "FeatureCollection", features: [] });
      const tc = map.project(target.center);
      // 換車時（例如下飛機上遊覽車）新的車停在站點標記右下方
      const besideC = map.unproject([tc.x + 34, tc.y + 24]);
      const beside: LngLat = [besideC.lng, besideC.lat];
      if (kind) vehicle.place(kind === "bus" ? along(busStopT) : target.center, lastBearing, 0, kind === "flight" ? 0.8 : 1);
      cb.current.onTransit?.(null);
      if (view.kind !== "home") playArrive();

      // 換交通工具：抵達機場時飛機淡出、遊覽車開出；回程時相反
      if (kind && next !== kind) {
        vehicle.hide();
        if (next) handoverTimer = window.setTimeout(() => vehicle.show(map, next, beside, lastBearing), VEHICLE_FADE_MS);
      } else if (!kind && next) {
        vehicle.show(map, next, beside, lastBearing);
      }
      // 遊覽車到站停一下，再跳出照片卡
      const pause = kind === "bus" ? 700 : kind ? VEHICLE_FADE_MS : 0;
      arriveTimer = window.setTimeout(() => cb.current.onArrive?.(view.key), pause);
      if (orbitAfter) {
        orbiting.current = true;
        map.easeTo({ bearing: map.getBearing() + 24, duration: 14000, easing: (t) => t });
      }
    };

    const timer = window.setTimeout(
      () => {
        if (kind) cb.current.onTransit?.(kind);
        if (kind === "bus") {
          drive();
          return;
        }
        if (kind === "flight") {
          map.on("move", onMove);
          playTakeoff();
        }
        // 只認這次飛行自己的 moveend；打斷環繞時 MapLibre 也會發 moveend，不能當成降落
        const flight = Symbol("flight");
        const onLand = (e: object) => {
          if ((e as { flight?: symbol }).flight === flight) land();
        };
        map.on("moveend", onLand);
        offLand = () => map.off("moveend", onLand);
        takeoffAt = performance.now();
        map.flyTo({ ...target, duration, curve: 1.5, essential: true }, { flight });
      },
      kind ? 500 : 0,
    );
    skipRef.current = () => {
      window.clearTimeout(timer);
      cancelAnimationFrame(raf);
      offLand();
      map.stop();
      map.jumpTo(target);
      land();
    };
    return () => {
      window.clearTimeout(timer);
      cancelAnimationFrame(raf);
      window.clearTimeout(arriveTimer);
      window.clearTimeout(handoverTimer);
      offLand();
      map.off("move", onMove);
      skipRef.current = null;
    };
    // view.key 代表鏡頭意圖；只有它改變才移動
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view.key, ready]);

  // ---- 略過移動動畫 ----
  useEffect(() => {
    if (skip) skipRef.current?.();
  }, [skip]);

  useEffect(() => () => vehicleRef.current?.remove(), []);

  // ---- 格線座標（像摺頁地圖的 A-1、B-2） ----
  const cell = size.w ? size.w / COLS : 0;
  const rows = cell ? Math.ceil(size.h / cell) : 0;

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready || !cell) return;
    let raf = 0;
    const compute = () => {
      const refs: GridRefs = {};
      for (const s of pins) {
        const p = map.project(s.lngLat);
        const inside = p.x >= 0 && p.y >= 0 && p.x <= size.w && p.y <= size.h;
        refs[s.id] = inside ? `${LETTERS[Math.floor(p.x / cell)]}-${Math.floor(p.y / cell) + 1}` : null;
      }
      cb.current.onGrid(refs);
    };
    const onMove = () => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        compute();
      });
    };
    compute();
    map.on("moveend", onMove);
    return () => {
      cancelAnimationFrame(raf);
      map.off("moveend", onMove);
    };
  }, [pins, ready, cell, size.w, size.h]);

  return (
    <div className="absolute inset-0 isolate">
      <div
        ref={containerRef}
        className="h-full w-full"
        style={{
          backgroundColor: night ? NIGHT_INKS.land : MAP_INKS.land,
          transition: "background-color 600ms ease",
          backgroundImage:
            cell > 0
              ? `linear-gradient(var(--color-rule) 1px, transparent 1px), linear-gradient(90deg, var(--color-rule) 1px, transparent 1px)`
              : undefined,
          backgroundSize: cell ? `${cell}px ${cell}px` : undefined,
        }}
      />
      {/* 夜景站的黃昏天色：地圖傾斜時從天際線透出來 */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-2/5 transition-opacity duration-700"
        style={{
          opacity: night ? 1 : 0,
          background: "linear-gradient(to bottom, rgba(243,120,74,0.42), rgba(120,70,140,0.22) 45%, transparent)",
        }}
      />
      {/* 格線尺：上緣字母、左緣數字 */}
      {cell > 0 && (
        <>
          <div
            aria-hidden
            className="pointer-events-none absolute inset-x-0 top-0 flex h-6 bg-ink font-figure text-[13px] font-bold text-yolk"
          >
            {Array.from({ length: COLS }, (_, i) => (
              <span key={i} className="grid place-items-center border-r border-white/15" style={{ width: cell }}>
                {LETTERS[i]}
              </span>
            ))}
          </div>
          <div
            aria-hidden
            className="pointer-events-none absolute bottom-0 left-0 top-6 w-6 overflow-hidden bg-ink font-figure text-[13px] font-bold text-yolk"
          >
            {Array.from({ length: rows }, (_, i) => (
              <span
                key={i}
                className="absolute left-0 grid w-6 place-items-center"
                style={{ top: i * cell - 24 + cell / 2 - 10, height: 20 }}
              >
                {i + 1}
              </span>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
