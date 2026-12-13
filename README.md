# 方耀旅行社｜互動地圖旅遊網站（階段 0 原型）

規格見 [SPEC.md](SPEC.md)，產品說明見 [PRODUCT.md](PRODUCT.md)。

## 啟動

```bash
npm install
npm run dev      # http://localhost:3000
npm run build    # 正式版建置
```

可分享網址：`/?d=kyoto`、`/?d=osaka`、`/?d=kyushu`，加上 `&s=<景點 id>` 直接飛到景點。

## 資料放哪裡

| 檔案 | 內容 |
|---|---|
| `data/destinations.json` | 目的地：名稱、座標、鏡頭角度、介紹 |
| `data/spots.json` | 景點：座標、鏡頭、`streetViewEmbedUrl`（Google 街景嵌入網址） |
| `data/tours.json` | 行程：標題、天數、參考起價、出發地、原商品頁網址、經過哪些目的地與景點 |
| `src/config/company.ts` | 旅行社資訊揭露（頁尾） |
| `src/config/map.ts` | 地圖樣式網址、來源標示、印刷配色 |

新增行程只要在 `data/tours.json` 加一筆，不用改程式。

## 地圖

- MapLibre GL JS 6 + OpenFreeMap `liberty` 樣式（globe 投影、立體建物），不需要任何金鑰。
- 換圖資：設定環境變數 `NEXT_PUBLIC_MAP_STYLE_URL`；若新圖資沒有自帶來源標示，把 `src/config/map.ts` 的 `MAP_STYLE_HAS_ATTRIBUTION` 改成 `false`。
- 街景 iframe 只在點擊後才載入。

## 待辦

見 [docs/streetview-todo.md](docs/streetview-todo.md)（街景網址）與 SPEC.md 第八節。

## 氣氛特效

地圖右下角（縮放鈕上方）有三個開關，設定會存在使用者的瀏覽器裡：

| 開關 | 預設 | 說明 |
|---|---|---|
| 季節飄落 | 開（系統「減少動態效果」時關） | 行程標題有「楓／紅葉」飄楓葉、「櫻」飄櫻花、「雪／冬」下雪；其他依日本當月：3–4 月櫻花、10–11 月楓葉、12–2 月下雪。桌機 14 片、手機 8 片。程式：`src/lib/ambience.ts`、`src/components/SeasonFx.tsx` |
| 立體地形 | 開 | 進入目的地或行程後啟用（地球全景不載入），放大 1.5 倍。地勢陰影一直都在。資料：AWS Terrain Tiles，不需金鑰；來源標示 `TERRAIN_ATTRIBUTION` 在 `src/config/map.ts` |
| 音效 | 關 | 起飛風聲、到站鈴聲，用瀏覽器即時合成，沒有音檔 |

**夜景色調**：資料裡標 `"night": true` 的站，鏡頭到站時地圖切成夜晚色調（暖黃路燈、深藍建築、黃昏天色）。目前是道頓堀、梅田空中庭園（`data/spots.json`）與 MOSAIC 摩塞克廣場（`data/places.json`）。要加其他站，在該筆資料加上 `"night": true`。
