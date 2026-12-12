---
version: 1
slug: "src-app-page-tsx"
primary_target: "src/app/page.tsx"
related_targets: []
---

# Surface brief: 首頁（階段 0）

Scope: `/` 首頁，含地球地圖、目的地面板、景點街景、行程卡片。Mode: Experience（地圖是主角），帶 Persuade 的主要動作「查看行程」。
Audience: 一般台灣旅客（含長輩），手機為主。
Job: 看見地方 → 想去 → 點「查看行程」回原商品頁。
Proof: 真實行程標題、天數、首頁起價與原商品頁網址（10 款）；街景（待提供網址）。
Constraints: 見 PRODUCT.md；不可編造價格以外的資料、旅行社登記資料或評價。
Open decisions: Logo、主色、街景網址、行程圖片授權。

## Direction contract

THESIS: 網站是一張日本旅遊書附的摺頁地圖，攤開在手上：景點是印上去的編號圓圈，用格線座標找位置，用書口索引標籤翻目的地。拒絕的預設：照片大主視覺 + 搜尋框 + 一排等大卡片。

OWN-WORLD: 特別色印刷：螢光洋紅 #e4007f（景點與主要強調）、黃 #ffe100（座標標籤、標記）、水色 #8fd3e8、墨黑 #1a1a1a、灰綠地圖紙 #eef1ec。地區索引色：京都洋紅、大阪橙 #f39800、九州綠 #009e60。粗圓黑體標題（jf open 粉圓 Huninn）、Noto Sans TC 內文、窄體數字標座標。元件：實心編號圓圈、黃底座標貼、黑框格線尺、書口索引標籤、印在同一張紙上的面板（粗色上緣，無浮起陰影卡片）。

STORY: 旅客看到地球上印著三個索引標籤 → 點「京都」→ 航線虛線先畫出，鏡頭飛入、立體街區出現 → 面板列出編號景點（中文 / 日文 / 座標）→ 點景點看街景 → 看到經過京都的行程（天數、出發地、參考價）→ 「查看行程」開新分頁到 wowatrip。

FIRST VIEWPORT: 手機 390×844：上方 ~60% 是全幅地圖，頂端黑色格線尺印 A–F 座標，右緣三個直排索引標籤；下方紙面板，粗洋紅上緣，大字目的地名、日文與當地時間、編號景點列、黑底主按鈕「看 N 款○○行程」。首次載入為地球全景，面板顯示「選一個地方飛過去」與三地索引。桌機：地圖全幅，面板改為左側紙欄。

FORM: grounded candidate 4 of 7（旅遊書摺頁地圖）; seed:c548f19054f74ae4

FINISH: "unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance"
