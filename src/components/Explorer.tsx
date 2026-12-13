"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  destinations,
  getDestination,
  getRoute,
  getWalk,
  spots as allSpots,
  spotsOf,
  tours,
  type LngLat,
  type Stop,
  type Transport,
} from "@/lib/data";
import type { GridRefs, Pin, RouteLine, ViewIntent } from "./GlobeMap";
import HomePanel from "./HomePanel";
import DestinationPanel from "./DestinationPanel";
import RoutePanel from "./RoutePanel";
import IndexTabs from "./IndexTabs";
import TourPlayer from "./TourPlayer";
import StreetViewDialog, { type StreetViewTarget } from "./StreetViewDialog";
import SeasonFx from "./SeasonFx";
import AmbienceControls from "./AmbienceControls";
import PhotoCard from "./PhotoCard";
import { photosOf, preloadPhoto } from "@/lib/photos";
import { CloudPass, CloudShadows, FoldTransition } from "./MapFx";
import LuggageTag from "./LuggageTag";
import DestinationWheel from "./DestinationWheel";
import { loadPrefs, savePrefs, seasonFor, setSoundEnabled, type AmbiencePrefs } from "@/lib/ambience";

const GlobeMap = dynamic(() => import("./GlobeMap"), {
  ssr: false,
  loading: () => (
    <div className="absolute inset-0 grid place-items-center bg-land text-ink-mute">地圖展開中…</div>
  ),
});

const EMPTY_LINES: RouteLine[] = [];

/** 兩站之間搭什麼：相鄰兩站照資料（後一站記的交通工具），跳站時有台灣端就搭飛機，否則遊覽車 */
function legTransport(a: Stop, b: Stop): Transport {
  const later = a.seq < b.seq ? b : a;
  if (Math.abs(a.seq - b.seq) === 1) return later.transport;
  return a.home || b.home ? "flight" : "bus";
}

export default function Explorer() {
  const [destSlug, setDestSlug] = useState<string | null>(null);
  const [spotId, setSpotId] = useState<string | null>(null);
  /** 正在看每日路線的行程 */
  const [tourId, setTourId] = useState<string | null>(null);
  /** 路線模式的焦點：某一天，或某一站（以全程站序表示） */
  const [focusDay, setFocusDay] = useState<number | null>(null);
  const [focusSeq, setFocusSeq] = useState<number | null>(null);
  /** 帶我走一遍：上一個停留的站（決定這一段從哪裡出發） */
  const [prevSeq, setPrevSeq] = useState<number | null>(null);
  /** 移動中的交通工具；略過按鈕每按一次加一 */
  const [transit, setTransit] = useState<Transport | null>(null);
  const [skip, setSkip] = useState(0);
  /** 走完全程的行程：顯示行李牌卡片 */
  const [finishedTour, setFinishedTour] = useState<string | null>(null);
  /** 轉盤選目的地 */
  const [wheelOpen, setWheelOpen] = useState(false);
  /** 換目的地時播一次摺頁轉場 */
  const [foldKey, setFoldKey] = useState(0);
  const [streetView, setStreetView] = useState<StreetViewTarget | null>(null);
  /** 「帶我走一遍」：off 沒在導覽；playing 自動前進；paused 停在目前這站 */
  const [walk, setWalk] = useState<"off" | "playing" | "paused">("off");
  const [grid, setGrid] = useState<GridRefs>({});
  const [unsupported, setUnsupported] = useState(false);
  const [mapSmall, setMapSmall] = useState(false);
  const panelRef = useRef<HTMLElement>(null);
  /** 氣氛特效的開關（伺服器端先用預設值，載入後再讀使用者存的設定） */
  const [prefs, setPrefs] = useState<AmbiencePrefs>({ fx: false, terrain: true, sound: false });
  /** 鏡頭最後一次降落的 view.key；與目前鏡頭目標相同代表「已到站」 */
  const [arrivedKey, setArrivedKey] = useState<string | null>(null);
  /** 使用者關掉照片卡的那一站（換站後自動恢復） */
  const [closedKey, setClosedKey] = useState<string | null>(null);

  const dest = getDestination(destSlug);
  const destSpots = useMemo(() => (dest ? spotsOf(dest.slug) : []), [dest]);
  const spot = allSpots.find((s) => s.id === spotId && s.destination === destSlug) ?? null;
  const tour = tours.find((t) => t.id === tourId) ?? null;
  const route = useMemo(() => getRoute(tourId), [tourId]);
  const routeStops = useMemo(() => route?.flatMap((d) => d.stops) ?? [], [route]);
  /** 帶我走一遍的完整順序：台灣出發 → 每日路線 → 回到台灣 */
  const walkStops = useMemo(() => getWalk(tourId, route), [tourId, route]);
  const focusStop = walkStops.find((s) => s.seq === focusSeq) ?? routeStops.find((s) => s.seq === focusSeq) ?? null;
  // 行程有楓紅主題就飄楓葉，否則依日本當季（月份要在瀏覽器端算，避免與預先產生的頁面不一致）
  const [now, setNow] = useState<Date | null>(null);
  const season = now ? seasonFor(tour?.title, now) : null;
  const night = !!(route ? focusStop?.night : spot?.night);

  useEffect(() => {
    /* eslint-disable react-hooks/set-state-in-effect -- 讀瀏覽器才有的資料（儲存的偏好、當下日期），只在載入時一次 */
    setPrefs(loadPrefs());
    setNow(new Date());
    /* eslint-enable react-hooks/set-state-in-effect */
  }, []);

  // 上次開了音效：瀏覽器要等使用者第一次點擊才允許出聲
  useEffect(() => {
    if (!prefs.sound) return;
    const wake = () => setSoundEnabled(true);
    window.addEventListener("pointerdown", wake, { once: true });
    return () => window.removeEventListener("pointerdown", wake);
  }, [prefs.sound]);

  const changePrefs = useCallback((p: AmbiencePrefs) => {
    setSoundEnabled(p.sound);
    setPrefs(p);
    savePrefs(p);
  }, []);

  // 從網址還原（?d=kyoto&s=kiyomizu 或 ?d=kyoto&t=510965&day=2），方便分享
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const d = getDestination(q.get("d"));
    const t = q.get("t");
    /* 網址是外部狀態，只在載入時讀一次（伺服器端預先產生的 HTML 不含網址參數） */
    /* eslint-disable react-hooks/set-state-in-effect */
    if (d) {
      setDestSlug(d.slug);
      const s = q.get("s");
      if (s && allSpots.some((x) => x.id === s && x.destination === d.slug)) setSpotId(s);
    }
    if (t && getRoute(t)) {
      setTourId(t);
      const day = Number(q.get("day"));
      if (day) setFocusDay(day);
    }
    /* eslint-enable react-hooks/set-state-in-effect */
  }, []);

  useEffect(() => {
    const q = new URLSearchParams();
    if (destSlug) q.set("d", destSlug);
    if (spotId && !tourId) q.set("s", spotId);
    if (tourId) q.set("t", tourId);
    if (tourId && focusDay) q.set("day", String(focusDay));
    const next = q.toString() ? `?${q}` : window.location.pathname;
    window.history.replaceState(null, "", next);
  }, [destSlug, spotId, tourId, focusDay]);

  const scrollPanelTop = () => panelRef.current?.scrollTo({ top: 0, behavior: "smooth" });
  /** 只捲動左側面板，不用 scrollIntoView（它也會捲動整頁，手機上會把地圖推出畫面） */
  const scrollPanelTo = useCallback((id: string) => {
    const panel = panelRef.current;
    const el = document.getElementById(id);
    if (!panel || !el) return;
    const top = el.getBoundingClientRect().top - panel.getBoundingClientRect().top + panel.scrollTop;
    panel.scrollTo({ top: Math.max(0, top - panel.clientHeight / 3), behavior: "smooth" });
  }, []);

  const selectDest = useCallback((slug: string | null) => {
    setDestSlug((cur) => {
      if (cur !== slug) setFoldKey((k) => k + 1);
      return slug;
    });
    setFinishedTour(null);
    setSpotId(null);
    setTourId(null);
    setFocusDay(null);
    setFocusSeq(null);
    setWalk("off");
    setGrid({});
    scrollPanelTop();
  }, []);

  const openTour = useCallback((id: string) => {
    setTourId(id);
    setFinishedTour(null);
    setFocusDay(null);
    setFocusSeq(null);
    setWalk("off");
    setGrid({});
    scrollPanelTop();
  }, []);

  const closeTour = useCallback(() => {
    setTourId(null);
    setFinishedTour(null);
    setFocusDay(null);
    setFocusSeq(null);
    setWalk("off");
    setGrid({});
  }, []);


  const onUnsupported = useCallback(() => setUnsupported(true), []);

  const onSelectPin = useCallback(
    (id: string) => {
      if (tourId) {
        const seq = Number(id.split(":")[1]);
        const s = routeStops.find((x) => x.seq === seq);
        setFocusSeq(seq);
        if (s) setFocusDay(s.day);
        scrollPanelTo(`stop-${seq}`);
      } else {
        setSpotId(id);
        scrollPanelTo(`spot-${id}`);
      }
    },
    [tourId, routeStops, scrollPanelTo],
  );

  // ---- 帶我走一遍 ----
  const goToStop = useCallback(
    (seq: number) => {
      const s = walkStops.find((x) => x.seq === seq);
      if (!s) return;
      setPrevSeq(focusSeq);
      setFocusSeq(seq);
      setFocusDay(s.day);
      scrollPanelTo(`stop-${seq}`);
    },
    [walkStops, focusSeq, scrollPanelTo],
  );

  const startWalk = useCallback(() => {
    if (!walkStops.length) return;
    setFinishedTour(null);
    setWalk("playing");
    setPrevSeq(null);
    goToStop(walkStops[0].seq);
  }, [walkStops, goToStop]);

  const stopWalk = useCallback(() => {
    setWalk("off");
    setPrevSeq(null);
    setFocusSeq(null);
    setFocusDay(null);
  }, []);

  /** 這一站看完了：前往下一站，最後一站就收尾並掛上行李牌 */
  const advance = useCallback(() => {
    if (focusSeq == null) return;
    const last = walkStops[walkStops.length - 1]?.seq ?? 0;
    if (focusSeq >= last) {
      stopWalk();
      setFinishedTour(tourId);
    } else goToStop(focusSeq + 1);
  }, [focusSeq, walkStops, stopWalk, goToStop, tourId]);

  const openStreetView = useCallback(
    (t: StreetViewTarget) => {
      // 看街景時先暫停導覽
      setWalk((w) => (w === "playing" ? "paused" : w));
      setStreetView(t);
    },
    [],
  );

  // ---- 地圖要畫什麼 ----
  const pins: Pin[] = useMemo(() => {
    if (route) {
      return route.flatMap((d) =>
        d.stops.map((s) => ({
          id: `stop:${s.seq}`,
          lngLat: s.lngLat,
          label: String(s.seq),
          color: d.color,
          onColor: d.onColor,
          title: `第 ${d.day} 天，第 ${s.seq} 站：${s.name}`,
        })),
      );
    }
    return destSpots.map((s, i) => ({
      id: s.id,
      lngLat: s.lngLat,
      label: String(i + 1),
      color: dest?.color ?? "#e4007f",
      onColor: dest?.onColor ?? "#ffffff",
      title: `${i + 1}. ${s.name}`,
    }));
  }, [route, destSpots, dest]);

  /** 帶我走一遍：已經走到第幾站（到站才算）；沒在導覽時是 null */
  const walkedSeq = walk === "off" ? null : (arrivedKey === `stop-${tourId}-${focusSeq}` ? focusSeq : prevSeq) ?? -1;

  const lines: RouteLine[] = useMemo(() => {
    if (!route) return EMPTY_LINES;
    // 每天一段，並從前一天的最後一站接上，路線不中斷；導覽中只畫已經走過的部分（邊走邊畫）
    let prev: LngLat | null = null;
    return route.map((d) => {
      const stops = walkedSeq == null ? d.stops : d.stops.filter((s) => s.seq <= walkedSeq);
      const coords = [...(prev ? [prev] : []), ...stops.map((s) => s.lngLat)];
      if (stops.length) prev = stops[stops.length - 1].lngLat;
      return { color: d.color, coords };
    });
  }, [route, walkedSeq]);

  const flaggedIds = useMemo(
    () => (walkedSeq == null ? [] : routeStops.filter((s) => s.seq <= walkedSeq).map((s) => `stop:${s.seq}`)),
    [routeStops, walkedSeq],
  );

  const view: ViewIntent = useMemo(() => {
    if (route) {
      if (focusStop) {
        const walking = walk !== "off";
        const i = walkStops.findIndex((s) => s.seq === focusStop.seq);
        const prev = walking ? walkStops.find((s) => s.seq === prevSeq) : undefined;
        const after = walking && i >= 0 ? walkStops[i + 1] : undefined;
        return {
          kind: "point",
          key: `stop-${tourId}-${focusStop.seq}`,
          center: focusStop.lngLat,
          // 台灣出發／回程看整個機場周邊，日本各站拉近看街區
          ...(focusStop.home ? { zoom: 8.5, pitch: 25, bearing: 0 } : { zoom: 15.6, pitch: 58, bearing: -15 }),
          leg: prev ? { from: prev.lngLat, transport: legTransport(prev, focusStop) } : undefined,
          next: after ? legTransport(focusStop, after) : undefined,
          orbit: walking && !focusStop.home,
        };
      }
      const day = focusDay ? route.find((d) => d.day === focusDay) : null;
      if (day && day.stops.length)
        return { kind: "fit", key: `day-${tourId}-${day.day}`, points: day.stops.map((s) => s.lngLat), maxZoom: 13.5, pitch: 35, bearing: 0 };
      return { kind: "fit", key: `tour-${tourId}`, points: routeStops.map((s) => s.lngLat), maxZoom: 10, pitch: 0, bearing: 0 };
    }
    if (spot) return { kind: "point", key: `spot-${spot.id}`, center: spot.lngLat, ...spot.camera };
    if (dest)
      return {
        kind: "fit",
        key: `dest-${dest.slug}`,
        points: destSpots.map((s) => s.lngLat),
        maxZoom: dest.camera.zoom,
        pitch: dest.camera.pitch,
        bearing: dest.camera.bearing,
        orbit: true,
      };
    return { kind: "home", key: "home" };
  }, [route, focusStop, focusDay, tourId, routeStops, walk, walkStops, prevSeq, spot, dest, destSpots]);

  const activePinId = route ? (focusStop ? `stop:${focusStop.seq}` : null) : spotId;

  // ---- 到站照片卡 ----
  const arrived = arrivedKey === view.key;
  const cardPhotos = useMemo(
    () => photosOf(route ? focusStop?.id : spot?.id, season),
    [route, focusStop, spot, season],
  );
  const card = (() => {
    if (!arrived || closedKey === view.key || !cardPhotos.length) return null;
    if (route && focusStop) {
      const day = route.find((d) => d.day === focusStop.day)!;
      return {
        target: focusStop,
        badge: `D${day.day}・第 ${focusStop.seq} 站`,
        color: day.color,
        onColor: day.onColor,
      };
    }
    if (!route && spot && dest) {
      return {
        target: { ...spot, note: spot.note },
        badge: `${destSpots.findIndex((x) => x.id === spot.id) + 1}・${dest.name}`,
        color: dest.color,
        onColor: dest.onColor,
      };
    }
    return null;
  })();

  // 帶我走一遍：有照片卡時由照片卡輪播完再前往下一站；沒有照片（或關掉了）停 3.5 秒；萬一沒收到到站訊號，14 秒後也會前進
  const cardShown = !!card;
  useEffect(() => {
    if (walk !== "playing" || focusSeq == null || cardShown) return;
    const timer = window.setTimeout(advance, arrived ? 3500 : 14000);
    return () => window.clearTimeout(timer);
  }, [walk, focusSeq, arrived, cardShown, advance]);

  // 導覽中先載入下一站的照片
  useEffect(() => {
    if (walk === "off" || focusSeq == null) return;
    preloadPhoto(photosOf(walkStops.find((s) => s.seq === focusSeq + 1)?.id, season)[0]);
  }, [walk, focusSeq, walkStops, season]);

  // 路線模式的格線座標用站序對照
  const stopGrid = useMemo(() => {
    const r: Record<number, string | null> = {};
    for (const s of routeStops) r[s.seq] = grid[`stop:${s.seq}`] ?? null;
    return r;
  }, [grid, routeStops]);

  return (
    <main className="flex h-dvh flex-col overflow-hidden lg:flex-row-reverse">
      {!unsupported && (
        <section
          aria-label="互動地圖"
          className={`relative shrink-0 transition-[height] duration-500 ease-out-expo lg:h-auto lg:flex-1 ${
            mapSmall ? "h-[30dvh]" : "h-[52dvh]"
          }`}
        >
          <GlobeMap
            destinations={destinations}
            activeDest={dest}
            hideDestinations={!!route}
            pins={pins}
            activePinId={activePinId}
            flaggedIds={flaggedIds}
            lines={lines}
            view={view}
            night={night}
            terrain={prefs.terrain && (!!dest || !!route)}
            onSelectDest={selectDest}
            onSelectPin={onSelectPin}
            onGrid={setGrid}
            onArrive={setArrivedKey}
            onTransit={setTransit}
            skip={skip}
            onUnsupported={onUnsupported}
          />
          <CloudShadows on={prefs.fx} />
          <SeasonFx season={prefs.fx ? season : null} />
          <CloudPass active={transit === "flight"} />
          {foldKey > 0 && <FoldTransition key={foldKey} />}
          <AmbienceControls prefs={prefs} season={season} onChange={changePrefs} />
          {card && (
            <PhotoCard
              key={view.key}
              photos={cardPhotos}
              badge={card.badge}
              color={card.color}
              onColor={card.onColor}
              name={card.target.name}
              note={card.target.note}
              onStreetView={() => openStreetView(card.target)}
              onClose={() => setClosedKey(view.key)}
              autoplay={walk === "playing"}
              onDone={advance}
            />
          )}
          {finishedTour && tour && finishedTour === tour.id && (
            <LuggageTag
              tour={tour}
              stops={routeStops.length}
              from={walkStops[0]?.home ? walkStops[0].name : null}
              color={route?.[0]?.color ?? "#e4007f"}
              onReplay={startWalk}
              onClose={() => setFinishedTour(null)}
            />
          )}
          <IndexTabs active={destSlug} onSelect={selectDest} />
          {walk !== "off" && route && focusStop && (
            <TourPlayer
              route={route}
              stop={focusStop}
              total={routeStops.length}
              first={walkStops[0]?.seq ?? 1}
              last={walkStops[walkStops.length - 1]?.seq ?? routeStops.length}
              transit={transit}
              onSkip={() => setSkip((n) => n + 1)}
              playing={walk === "playing"}
              onToggle={() => setWalk((w) => (w === "playing" ? "paused" : "playing"))}
              onPrev={() => goToStop(focusStop.seq - 1)}
              onNext={() => goToStop(focusStop.seq + 1)}
              onStop={stopWalk}
              onStreetView={() => openStreetView(focusStop)}
            />
          )}
        </section>
      )}

      <aside
        ref={panelRef}
        aria-label={tour ? "每日行程路線" : dest ? `${dest.name}的特色景點與行程` : "目的地"}
        className="paper-scroll relative min-h-0 flex-1 overflow-y-auto bg-paper lg:w-[440px] lg:flex-none xl:w-[480px]"
        style={{
          borderTop: unsupported ? undefined : `6px solid ${dest?.color ?? "var(--color-ink)"}`,
        }}
      >
        <div
          aria-hidden
          className="pointer-events-none absolute inset-y-0 right-0 hidden w-2 lg:block"
          style={{ background: dest?.color ?? "var(--color-ink)" }}
        />
        {!unsupported && (
          <button
            type="button"
            onClick={() => setMapSmall((v) => !v)}
            className="mx-auto mt-2 flex h-6 w-full items-center justify-center lg:hidden"
            aria-label={mapSmall ? "放大地圖" : "縮小地圖，多看一點內容"}
          >
            <span className="h-1.5 w-12 rounded-full bg-rule" />
          </button>
        )}

        {unsupported && (
          <p className="m-5 rounded-lg border-2 border-ink bg-yolk px-4 py-3 text-[15px]">
            這個瀏覽器沒辦法顯示 3D 地圖，下面直接列出景點與行程。
          </p>
        )}

        {tour && route ? (
          <RoutePanel
            key={tour.id}
            tour={tour}
            route={route}
            backLabel={dest ? `回到${dest.name}` : "回到地球"}
            focusDay={focusDay}
            focusSeq={focusSeq}
            grid={stopGrid}
            walking={walk !== "off"}
            onStartWalk={startWalk}
            onBack={closeTour}
            onFocusDay={(d) => {
              // 自己點某一天就結束導覽
              setWalk("off");
              setFocusDay(d);
              setFocusSeq(null);
            }}
            onFocusStop={(seq, day) => {
              // 導覽中點某一站：從那一站接著走
              setPrevSeq(focusSeq);
              setFocusSeq(seq);
              setFocusDay(day);
            }}
            onStreetView={openStreetView}
          />
        ) : dest ? (
          <DestinationPanel
            key={dest.slug}
            dest={dest}
            spots={destSpots}
            activeSpotId={spotId}
            grid={grid}
            onBack={() => selectDest(null)}
            onSelectSpot={setSpotId}
            onStreetView={openStreetView}
            onOpenRoute={openTour}
          />
        ) : (
          <HomePanel onSelect={selectDest} onRandom={() => setWheelOpen(true)} />
        )}
      </aside>

      <StreetViewDialog target={streetView} onClose={() => setStreetView(null)} />
      <DestinationWheel
        open={wheelOpen}
        destinations={destinations}
        onPick={(slug) => {
          setWheelOpen(false);
          selectDest(slug);
        }}
        onClose={() => setWheelOpen(false)}
      />
    </main>
  );
}
