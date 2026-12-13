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
import type { Destination, LngLat } from "@/lib/data";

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
  | { kind: "point"; key: string; center: LngLat; zoom: number; pitch: number; bearing: number }
  | { kind: "fit"; key: string; points: LngLat[]; maxZoom: number; pitch: number; bearing: number; orbit?: boolean };

export type RouteLine = { color: string; coords: LngLat[] };

type Props = {
  destinations: Destination[];
  activeDest: Destination | null;
  /** 行程路線模式時隱藏目的地標籤 */
  hideDestinations: boolean;
  pins: Pin[];
  activePinId: string | null;
  lines: RouteLine[];
  view: ViewIntent;
  /** 夜景色調（神戶港、道頓堀等夜景站） */
  night: boolean;
  /** 立體地形 */
  terrain: boolean;
  onSelectDest: (slug: string) => void;
  onSelectPin: (id: string) => void;
  onGrid: (refs: GridRefs) => void;
  onUnsupported: () => void;
};

/** 起點到終點的大圓初始方位角（度，北方為 0，順時針） */
function bearingBetween([lng1, lat1]: LngLat, [lng2, lat2]: LngLat) {
  const r = Math.PI / 180;
  const y = Math.sin((lng2 - lng1) * r) * Math.cos(lat2 * r);
  const x = Math.cos(lat1 * r) * Math.sin(lat2 * r) - Math.sin(lat1 * r) * Math.cos(lat2 * r) * Math.cos((lng2 - lng1) * r);
  return Math.atan2(y, x) / r;
}

// 機頭朝上（北）的飛機剪影
const PLANE_SVG =
  '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 16v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5z"/></svg>';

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
  lines,
  view,
  night,
  terrain,
  onSelectDest,
  onSelectPin,
  onGrid,
  onUnsupported,
}: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MLMap | null>(null);
  const destMarkers = useRef(new Map<string, Marker>());
  const spotMarkers = useRef(new Map<string, Marker>());
  const orbiting = useRef(false);
  const planeRef = useRef<Marker | null>(null);
  /** 景點避讓排版：在地圖建立時只註冊一次事件，內容隨狀態更新 */
  const layoutRef = useRef<() => void>(() => {});
  const [ready, setReady] = useState(false);
  const [size, setSize] = useState({ w: 0, h: 0 });

  // 讓事件處理器永遠拿到最新的 callback
  const cb = useRef({ onSelectDest, onSelectPin, onGrid });
  useEffect(() => {
    cb.current = { onSelectDest, onSelectPin, onGrid };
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
      btn.innerHTML = `<span class="spot-pin__leader" aria-hidden="true"></span><span class="spot-pin__anchor" aria-hidden="true"></span><span class="spot-pin__num">${pin.label}</span>`;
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
    });
  }, [activePinId, pins, ready]);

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

    if (reducedMotion()) {
      map.jumpTo(target);
      return;
    }

    // 距離遠時先畫出航線，再起飛
    const from = map.getCenter();
    const src = map.getSource("flight") as GeoJSONSource | undefined;
    const far = Math.hypot(from.lng - target.center[0], from.lat - target.center[1]) > 0.3;
    if (src && far) {
      src.setData({
        type: "Feature",
        properties: {},
        geometry: { type: "LineString", coordinates: [[from.lng, from.lat], target.center] },
      });
    }

    // 飛機：先停在起點，起飛後跟著鏡頭中心沿航線前進，機頭永遠朝向目的地
    let plane = planeRef.current;
    const showPlane = !!src && far;
    const onFlyMove = () => {
      if (!plane) return;
      const c = map.getCenter();
      const here: LngLat = [c.lng, c.lat];
      plane.setLngLat(here);
      if (Math.hypot(here[0] - target.center[0], here[1] - target.center[1]) > 0.02) {
        plane.setRotation(bearingBetween(here, target.center));
      }
    };
    const hidePlane = () => {
      map.off("move", onFlyMove);
      // MapLibre 會自己改標記的 opacity（地球背面遮擋），所以直接從地圖移除
      plane?.remove();
    };
    if (showPlane) {
      if (!plane) {
        const el = document.createElement("div");
        el.className = "flight-plane";
        el.innerHTML = PLANE_SVG;
        plane = new Marker({ element: el, rotationAlignment: "map", pitchAlignment: "viewport" });
        planeRef.current = plane;
      }
      plane.setLngLat([from.lng, from.lat]).setRotation(bearingBetween([from.lng, from.lat], target.center)).addTo(map);
    }

    let offLand = () => {};
    const timer = window.setTimeout(
      () => {
        if (showPlane) {
          map.on("move", onFlyMove);
          playTakeoff();
        }
        // 只認這次飛行自己的 moveend；打斷環繞時 MapLibre 也會發 moveend，不能當成降落
        const flight = Symbol("flight");
        const onLand = (e: object) => {
          if ((e as { flight?: symbol }).flight !== flight) return;
          map.off("moveend", onLand);
          hidePlane();
          if (view.kind !== "home") playArrive();
          src?.setData({ type: "FeatureCollection", features: [] });
          if (orbitAfter) {
            orbiting.current = true;
            map.easeTo({ bearing: map.getBearing() + 24, duration: 14000, easing: (t) => t });
          }
        };
        map.on("moveend", onLand);
        map.flyTo({ ...target, duration: view.kind === "point" ? 2600 : 3600, curve: 1.5, essential: true }, { flight });
        offLand = () => map.off("moveend", onLand);
      },
      src && far ? 500 : 0,
    );
    return () => {
      window.clearTimeout(timer);
      offLand();
      hidePlane();
    };
    // view.key 代表鏡頭意圖；只有它改變才移動
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view.key, ready]);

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
