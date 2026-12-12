# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Next.js（App Router）+ TypeScript + Tailwind CSS；地圖用 MapLibre GL JS + OpenFreeMap liberty 樣式（globe 投影）；街景用 Google 地圖「分享 → 嵌入地圖」iframe。階段 0 使用本機 JSON 資料。（依 SPEC.md 指定）

## Users

一般台灣旅客：上班族、家庭、退休族群都有，常是想找團體行程、或第一次出國的人。多數用手機瀏覽，在決定要不要報名前，想先「看看那個地方長什麼樣子」。

## Product Purpose

方耀旅行社的互動旅遊商品網站。旅客先在 3D 地球上飛到目的地、走進街景，再看到該地的行程商品，按「查看行程」開新分頁回到原商品頁（wowatrip.com.tw）下單。新網站不收款、不收訂單。成功＝旅客對目的地產生興趣並點進原商品頁。

## Positioning

一般旅行社網站是行程列表；這裡是「先身歷其境，再看行程」：每個行程都綁在地圖座標上，從地球視角一路飛進城市與景點街景。

## Operating Context

旅客在手機上滑、在電腦上比較；行程價格與出團日以原商品頁為準。階段 0 同時用於內部展示（給老闆看體驗方向）與對外試用。

## Capabilities and Constraints

- 階段 0 範圍：首頁地球地圖 + 京都、大阪、九州三個目的地的飛行鏡頭、景點街景、行程卡片。
- 不用 iframe 嵌入原網站；不做會員、訂單、付款、詢價表單。
- 不使用需要金鑰的地圖服務；保留 OpenFreeMap / OpenMapTiles / OpenStreetMap / Google 來源標示。
- 街景點擊後才載入；沒提供街景網址的景點顯示佔位。
- 不支援 WebGL 時改顯示卡片清單。
- 介面為繁體中文（台灣用語），手機優先。

## Brand Commitments

品牌名稱顯示為「方耀旅行社」。Logo 與主色尚未提供（待定）。

## Evidence on Hand

- 10 款日本行程（九州 5 款、京阪神 5 款）的標題、天數、首頁「起」價與原商品頁網址，取自 wowatrip.com.tw 首頁（2026-12-12）。
- 每日行程與出團日：尚未取得。
- 行程圖片：授權未確認，不可直接使用。
- 旅行社資料（2026-12-12 由使用者提供，存於 `src/config/company.ts`）：地址、代表人、統一編號、執照字號（交觀甲字第8137號）、品保協會會員編號、電話、信箱。旅行業種類、傳真、聯絡人尚未提供，不可編造。
- 顧客評價：沒有，不可編造。

## Product Principles

1. 先讓人看見地方，再談價格。
2. 價格與出團日永遠以原商品頁為準，標示清楚。
3. 長輩也能一眼看懂：天數、價格、出發地清楚，操作直覺。
4. 地圖是主角，但地圖失敗時，行程仍然找得到。

## Accessibility & Inclusion

使用者年齡層廣，文字要夠大、對比要夠、觸控目標要大；尊重「減少動態效果」設定。
