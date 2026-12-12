---
name: 方耀旅行社
description: 攤開地圖，先去看看：日本旅遊書摺頁地圖風格的互動行程網站
colors:
  magenta: "#e4007f"
  magenta-deep: "#b8006a"
  yolk: "#ffe100"
  aqua: "#8fd3e8"
  ink: "#1a1a1a"
  ink-soft: "#3d3d3d"
  ink-mute: "#5a5f58"
  paper: "#ffffff"
  land: "#eef1ec"
  rule: "#cfd6c8"
  kyoto: "#e4007f"
  osaka: "#f39800"
  kyushu: "#00895a"
typography:
  display:
    fontFamily: "Huninn, Noto Sans TC, sans-serif"
    fontSize: "72px"
    fontWeight: 400
    lineHeight: 1
  headline:
    fontFamily: "Huninn, Noto Sans TC, sans-serif"
    fontSize: "28px"
    fontWeight: 400
    lineHeight: 1.25
  title:
    fontFamily: "Noto Sans TC, PingFang TC, Microsoft JhengHei, sans-serif"
    fontSize: "18px"
    fontWeight: 700
    lineHeight: 1.25
  body:
    fontFamily: "Noto Sans TC, PingFang TC, Microsoft JhengHei, sans-serif"
    fontSize: "17px"
    fontWeight: 400
    lineHeight: 1.6
  label:
    fontFamily: "Noto Sans TC, PingFang TC, Microsoft JhengHei, sans-serif"
    fontSize: "13px"
    fontWeight: 400
    lineHeight: 1.6
  figure:
    fontFamily: "Barlow Condensed, Noto Sans TC, sans-serif"
    fontSize: "26px"
    fontWeight: 700
    lineHeight: 1
    fontFeature: "tnum"
rounded:
  sm: "4px"
  md: "6px"
  lg: "8px"
  full: "999px"
spacing:
  panel-x-mobile: "20px"
  panel-x-desktop: "36px"
  row-y: "12px"
  card: "16px"
components:
  button-primary:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper}"
    rounded: "{rounded.lg}"
    height: "56px"
  button-primary-hover:
    backgroundColor: "{colors.ink-soft}"
  button-secondary:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.lg}"
    height: "48px"
    padding: "0 16px"
  button-secondary-hover:
    backgroundColor: "{colors.land}"
  button-yolk:
    backgroundColor: "{colors.yolk}"
    textColor: "{colors.ink}"
    rounded: "{rounded.lg}"
    height: "56px"
  grid-ref-chip:
    backgroundColor: "{colors.yolk}"
    textColor: "{colors.ink}"
    typography: "{typography.figure}"
    rounded: "{rounded.sm}"
    padding: "2px 6px"
  spot-number:
    backgroundColor: "{colors.magenta}"
    textColor: "{colors.paper}"
    typography: "{typography.figure}"
    rounded: "{rounded.full}"
    size: "36px"
  tour-card:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.lg}"
    padding: "16px"
  day-badge:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper}"
    rounded: "{rounded.sm}"
    padding: "2px 8px"
---

# Design System: 方耀旅行社

## Overview
**Creative North Star: "The Fold-out Guidebook Map"（旅遊書摺頁地圖）**

整個網站是一張日本旅遊書附的摺頁地圖，攤開在手上。地圖是主角、佔滿畫面；景點是印上去的實心編號圓圈，用黑色格線尺上的 A–F／1–n 座標找位置，用右緣書口的直排索引標籤翻到目的地。文字面板不是浮在地圖上的卡片，而是同一張紙的另一欄：白紙、粗色上緣、2px 墨黑分隔線。

色彩是特別色印刷的邏輯：少數幾支飽和油墨（螢光洋紅、黃、水色）直接印在灰綠地圖紙上，不混色、不漸層。每個目的地有自己的索引色，選中後面板上緣、桌機右緣色條、景點圓圈與索引標籤都換成那支墨。

明確拒絕：照片大主視覺 + 搜尋框 + 一排等大卡片的旅行社首頁樣板；浮起的陰影卡片；玻璃霧面。

**Key Characteristics:**
- 地圖全幅，面板是同一張紙（手機在下、桌機在左 440–480px）。
- 實心編號圓圈 + 黃底座標貼，對照黑色格線尺。
- 粗圓黑體標題、窄體數字、2px 墨線。
- 目的地索引色貫穿整個畫面狀態。

## Colors
幾支高彩度特別色油墨，印在灰綠地圖紙與白紙上，墨黑負責所有結構線與主要動作。

### Primary
- **螢光洋紅 Process Magenta** (#e4007f)：預設景點圓圈、focus ring（3px 外框）、京都索引色。深洋紅 (#b8006a) 為保留深階。
- **墨黑 Ink** (#1a1a1a)：文字、2px 分隔線與卡片框、主按鈕底、格線尺底、選中景點圓圈、航線虛線。

### Secondary
- **黃 Yolk** (#ffe100)：座標貼、格線尺上的座標字、隨機飛按鈕、`::selection`、「待提供」標記、不支援 WebGL 的提示。
- **水色 Aqua** (#8fd3e8)：地圖水域。

### Tertiary（目的地索引色）
- **京都洋紅** (#e4007f，上字白)、**大阪橙** (#f39800，上字墨黑)、**九州綠** (#00895a，上字白)。上字色存在 `data/destinations.json` 的 `onColor`，換新目的地時必須一起給。

### Neutral
- **地圖紙 Land** (#eef1ec)：頁面底、地圖陸地、未對上座標的「畫面外」貼底。
- **白紙 Paper** (#ffffff)：面板與卡片、地圖道路。
- **淡墨 Ink Soft** (#3d3d3d)／**灰墨 Ink Mute** (#5a5f58)：內文次要與註解文字。
- **格線灰 Rule** (#cfd6c8)：景點列之間的 1px 細線、捲軸、手機拖曳把手、道路外框。

地圖印刷色另見 `src/config/map.ts` 的 `MAP_INKS`（公園 #c6e6b8、林地 #cfe8c2、3D 建築 #f7f8f5、鐵道 #9aa39a、行政界 #8a8f87）。

### Named Rules
**The Index Ink Rule.** 選中目的地後，那支索引色同時出現在面板 6px 上緣、桌機面板右緣 8px 色條、景點圓圈與經過景點的行程卡外框；未選時這些位置一律是墨黑。

**The Spot-Ink Rule.** 飽和油墨只用在可點的地圖物件、索引與座標上；內文、段落、卡片底永遠是墨黑配白紙。

## Typography
**Display Font:** jf open 粉圓 Huninn（fallback Noto Sans TC），粗圓的手寫招牌感，只用一個字重。
**Body Font:** Noto Sans TC（400/500/700/900，fallback PingFang TC、Microsoft JhengHei）。
**Figure Font:** Barlow Condensed（500/700），座標、景點編號、價格、當地時間，全部 tabular。

### Hierarchy
- **Display**（Huninn 400，手機 32–48px、桌機 60–72px，行高 1–1.1）：首頁標語與目的地名。
- **Headline**（Huninn 400，28px，行高 1.25）：面板分節標題「景點」「經過○○的行程」，下接 2px 墨線；首頁目的地列名 26–30px。
- **Title**（Noto 700，17–18px）：景點名、行程標題、按鈕字。
- **Body**（Noto 400，17px／行高 1.6；面板內 15–16px，段落 30–34ch）：說明與景點筆記。
- **Label**（Noto 400，12–14px）：日文／羅馬拼音、註解、頁尾資訊。
- **Figure**（Barlow Condensed 700，14–26px，tnum）：座標貼 14px、編號 17–21px、價格 26px。

**The Three Voices Rule.** 圓體說地名、黑體說內容、窄體說數字；數字一律用 Figure，不用圓體。

## Layout
手機：地圖佔上方 56dvh（可收到 30dvh），下方白紙面板捲動，左右 20px 邊距。桌機（≥1024px，`lg`）：地圖全幅在右，面板固定在左 440px（`xl` 480px），邊距 36px。

地圖四周印格線尺：上緣 24px 黑條印 A–J 欄字母、左緣 24px 黑條印列號，字為黃色 Figure 13px。右緣直排索引標籤從頂端 40px（桌機 64px）往下排。

面板節奏：列表列高靠 12px 上下內距（首頁目的地列 12–16px），分節間距 28–36px，卡片之間 16px。手機在行程區進入視線前，面板底部黏一顆全寬主按鈕。

## Elevation & Depth
介面本體是平的：面板與卡片靠 2px 墨線和白紙／地圖紙的色差分層，不用陰影。

**Shadow Vocabulary**
- `0 2px 4px rgb(0 0 0 / 0.25)`：只給壓在地圖上的物件（景點圓圈、目的地標籤、索引標籤），讓它們在街道紋理上看得清楚。
- `0 0 0 3px <索引色>`：經過選中景點的行程卡，是色環不是陰影。

**The Printed-Flat Rule.** 面板內的東西都印在同一張紙上，不准有浮起陰影；陰影只屬於地圖上的標記。

## Shapes
圓角克制：座標貼與徽章 4px、目的地標籤與地圖控制 6px、按鈕與卡片 8px、景點圓圈與把手全圓。索引標籤只在朝內那側圓角（左側 8px），像從書口伸出。邊框：結構用 2px 墨黑，標記外圈用 2–3px 白邊（印刷套色的白框），景點列之間用 1px 格線灰。

## Components
**主按鈕（墨黑）**：一頁一個主要動作。墨黑底白字、8px 圓角、高 48–56px、粗體 16–18px，右側 lucide 圖示；hover 變淡墨，按下 scale 0.98。「查看行程」開新分頁。

**次按鈕（白紙）**：2px 墨框、白底、高 48px；hover 變地圖紙色。用於「先到現場看看（街景）」。

**黃按鈕**：2px 墨框黃底，高 56px，只給「隨機飛一個」這類玩法動作。

**景點編號圓圈（Signature）**：地圖上 34px（手機 28px）、面板列表 36px，索引色底 + 白或墨字、Figure 粗體。選中時變墨黑底白字，外加 3–4px 索引色外環並放大（地圖上 46px）。地圖上擠在一起時用 2px 墨線引線 + 9px 墨點錨回原位。

**座標貼**：黃底墨字 Figure 14px、4px 圓角，標示景點在格線的位置（如 D-2）；不在畫面中時改地圖紙底灰字「畫面外」。

**書口索引標籤（Signature）**：直排圓體 17–20px，索引色底、白邊 2px，選中時邊框轉墨黑並往外伸（左右內距 9px → 16px），hover 左移 4px。

**行程卡**：白紙、2px 墨框、8px 圓角、16px 內距。上排徽章：墨底「N 天」、墨框「○○出發」、索引色「經過○○」；標題以「・」分站；價格 Figure 26px +「起」+ 註明以原商品頁為準；右下主按鈕。

**面板分節標題**：圓體 28px，右側灰註解，下方 2px 墨線。

**頁尾資訊表**：2px 墨線上緣、13px 兩欄 dl；未提供的欄位以黃底「待提供」標示，不編造。

**街景對話框**：全螢幕墨黑底，頂列 56px 放圓體景點名與白色圓形關閉鈕（44px）。

## Do's and Don'ts
### Do:
- **Do** 讓地圖佔最大面積，面板當作同一張紙的一欄，以 6px 索引色上緣接合。
- **Do** 用 2px 墨黑 (#1a1a1a) 畫結構線與卡片框，1px 格線灰 (#cfd6c8) 只給列表細分。
- **Do** 每個新目的地同時提供 `color` 與通過對比的 `onColor`。
- **Do** 數字（座標、編號、價格、時間）一律用 Barlow Condensed tabular。
- **Do** 資料缺漏時明確標「待提供」或「價格示意」，不編造。

### Don't:
- **Don't** 做照片大主視覺 + 搜尋框 + 一排等大卡片的首頁。
- **Don't** 在面板內使用浮起陰影卡片或玻璃霧面；陰影只給地圖標記。
- **Don't** 把洋紅、黃、橙、綠用在大面積底色或內文上；它們是油墨，只印在標記、索引與座標。
- **Don't** 用圓體排數字或內文段落。
