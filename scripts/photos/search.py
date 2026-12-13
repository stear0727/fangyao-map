"""
從 Wikimedia Commons 找每個地點的候選照片（只收可商用的公開授權），輸出 candidates.json 供人工審核。
用法：python scripts/photos/search.py   （在專案根目錄執行）
"""
import json, re, sys, time, urllib.error, urllib.parse, urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "scripts" / "photos" / "candidates.json"
UA = "FangyaoTravelMap/1.0 (prototype travel map; contact via site owner)"
API = "https://commons.wikimedia.org/w/api.php"

# 地點 → 搜尋詞（英文為主、日文補充）；換季地點另外搜季節版本
Q = {
    "kiyomizu": ["Kiyomizu-dera", "清水寺 京都"],
    "fushimi-inari": ["Fushimi Inari-taisha torii", "伏見稲荷大社"],
    "tofukuji": ["Tofuku-ji Tsutenkyo", "東福寺 通天橋"],
    "arashiyama": ["Togetsukyo Arashiyama", "渡月橋 嵐山"],
    "byodoin": ["Byodo-in Phoenix Hall", "平等院 鳳凰堂"],
    "osaka-castle": ["Osaka Castle", "大阪城 天守閣"],
    "dotonbori": ["Dotonbori", "道頓堀"],
    "kuromon": ["Kuromon Market Osaka", "黒門市場"],
    "umeda-sky": ["Umeda Sky Building", "梅田スカイビル"],
    "usj": ["Universal Studios Japan", "ユニバーサル・スタジオ・ジャパン"],
    "dazaifu": ["Dazaifu Tenmangu", "太宰府天満宮"],
    "yanagawa": ["Yanagawa river cruise", "柳川 川下り"],
    "kinrinko": ["Lake Kinrin Yufuin", "金鱗湖"],
    "umi-jigoku": ["Umi Jigoku Beppu", "海地獄 別府"],
    "kokonoe": ["Kokonoe Yume Otsurihashi", "九重夢大吊橋"],
    "nishiki": ["Nishiki Market Kyoto", "錦市場"],
    "hanamikoji": ["Hanamikoji Gion", "花見小路"],
    "kinkakuji": ["Kinkaku-ji", "金閣寺"],
    "kawaramachi": ["Shijo Kawaramachi Kyoto", "四条河原町"],
    "miyama": ["Miyama Kayabuki no Sato", "美山 かやぶきの里"],
    "ine": ["Ine funaya", "伊根の舟屋"],
    "amanohashidate": ["Amanohashidate", "天橋立"],
    "kasamatsu": ["Kasamatsu Park Amanohashidate", "傘松公園"],
    "biwako": ["Lake Biwa Otsu", "琵琶湖 大津"],
    "katsuoji": ["Katsuo-ji daruma", "勝尾寺"],
    "midosuji": ["Midosuji ginkgo", "御堂筋 イチョウ"],
    "rinku-outlet": ["Rinku Premium Outlets", "りんくうプレミアム・アウトレット"],
    "todaiji": ["Todai-ji Daibutsuden", "東大寺 大仏殿"],
    "nara-park": ["Nara Park deer", "奈良公園 鹿"],
    "kitano-ijinkan": ["Kitano Ijinkan Kobe Weathercock House", "北野異人館 風見鶏の館"],
    "mosaic": ["Kobe Harborland Mosaic", "神戸ハーバーランド モザイク"],
    "kikumasamune": ["Kiku-Masamune Sake Brewery Museum", "菊正宗酒造記念館"],
    "arima-zuihoji": ["Zuihoji Park Arima", "瑞宝寺公園"],
    "arima-onsen": ["Arima Onsen", "有馬温泉"],
    "marine-pia": ["Mitsui Outlet Park Marine Pia Kobe", "マリンピア神戸"],
    "suma-aqualife": ["Kobe Suma Sea World", "須磨水族園"],
    "beppu": ["Beppu onsen steam", "別府温泉 湯けむり"],
    "yufuin": ["Yufuin Yunotsubo", "由布院 由布岳"],
    "lalaport-fukuoka": ["LaLaport Fukuoka", "ららぽーと福岡"],
    "sakuranobaba": ["Sakuranobaba Josaien Kumamoto", "桜の馬場 城彩苑"],
    "daikanbo": ["Daikanbo Aso", "大観峰"],
    "ukiha-inari": ["Ukiha Inari Shrine", "浮羽稲荷神社"],
    "umitamago": ["Umitamago aquarium Oita", "うみたまご"],
    "tosu-outlet": ["Tosu Premium Outlets", "鳥栖プレミアム・アウトレット"],
    "mojiko": ["Mojiko Retro", "門司港レトロ"],
    "african-safari": ["Kyushu Natural Animal Park African Safari", "アフリカンサファリ 宇佐"],
    "minamiaso-rail": ["Minami-Aso Railway", "南阿蘇鉄道"],
    "suizenji": ["Suizenji Jojuen", "水前寺成趣園"],
    "hita-kuncho": ["Mameda-machi Hita", "日田 豆田町"],
    "fukuoka-tenjin": ["Tenjin Fukuoka", "天神 福岡"],
    "yutoku-inari": ["Yutoku Inari Shrine", "祐徳稲荷神社"],
    "yabakei": ["Yabakei Hitome Hakkei", "耶馬溪 一目八景"],
    "kamado-jinja": ["Kamado Shrine Dazaifu", "竈門神社"],
    "takeo-library": ["Takeo City Library", "武雄市図書館"],
    "mifuneyama": ["Mifuneyama Rakuen", "御船山楽園"],
    "saikei-park": ["Saikei Park Ogi Saga", "西渓公園"],
    "kix": ["Kansai International Airport terminal", "関西国際空港"],
    "kitakyushu-airport": ["Kitakyushu Airport", "北九州空港"],
    "oita-airport": ["Oita Airport", "大分空港"],
    "saga-airport": ["Saga Airport", "佐賀空港"],
}

# 第一輪候選太少的地點，補充搜尋詞
EXTRA = {
    "midosuji": ["Midosuji Osaka", "御堂筋", "Midosuji autumn"],
    "kitano-ijinkan": ["Kitano Ijinkan-gai", "Weathercock House Kobe", "風見鶏の館", "Kitanocho Kobe"],
    "kikumasamune": ["Kikumasamune", "菊正宗", "Nada sake Kobe"],
    "beppu": ["Beppu Onsen", "Beppu Oita", "別府温泉", "Kannawa Onsen"],
    "lalaport-fukuoka": ["Mitsui Shopping Park LaLaport Fukuoka", "ららぽーと福岡 外観"],
    "sakuranobaba": ["Josaien Kumamoto", "Kumamoto Castle", "熊本城", "城彩苑"],
    "ukiha-inari": ["Ukiha Inari", "浮羽稲荷", "Ukiha Fukuoka torii"],
    "african-safari": ["African Safari Usa Oita", "九州自然動物公園", "Kyushu Natural Animal Park", "アフリカンサファリ"],
    "tosu-outlet": ["Tosu Premium Outlet", "鳥栖プレミアム", "Premium Outlets Tosu"],
    "umitamago": ["Oita Marine Palace Aquarium", "大分マリーンパレス水族館", "うみたまご 大分"],
    "yufuin": ["Yufuin", "Yufu-dake", "湯布院", "由布岳"],
    "yabakei": ["Yabakei", "耶馬渓", "Yabakei autumn", "Rakan-ji Yabakei"],
    "saikei-park": ["Ogi Park Saga", "小城公園", "小城 西渓"],
}

# 換季：與季節飄落搭配
SEASON = {
    "kiyomizu": ["maple", "sakura"], "arashiyama": ["maple", "sakura"], "tofukuji": ["maple"],
    "katsuoji": ["maple"], "arima-zuihoji": ["maple"], "yabakei": ["maple"], "mifuneyama": ["maple", "sakura"],
    "kinrinko": ["maple"], "yufuin": ["maple"], "osaka-castle": ["sakura"], "miyama": ["snow"],
    "kinkakuji": ["snow"], "kokonoe": ["maple"],
}
SEASON_WORDS = {"maple": ["autumn", "紅葉"], "sakura": ["cherry blossom", "桜"], "snow": ["snow", "雪"]}

OK_LICENSE = re.compile(r"^(CC0|Public domain|PD|CC BY(-SA)? [0-9.]+)", re.I)
BAD_LICENSE = re.compile(r"NC|ND|GFDL", re.I)
# 以人為主體、紀念章、地圖、圖表、老照片等不適合
BAD_TITLE = re.compile(
    r"(woman|women|lady|ladies|girl|man |men |boy|people|portrait|selfie|wedding|couple|cosplay|kimono|geisha|maiko|"
    r"map|diagram|logo|stamp|goshuin|ticket|sign|menu|plan|poster|postcard|ukiyo|painting|drawing|meiji|taisho|"
    r"18[0-9]{2}|19[0-6][0-9]|interior of shop|food|ramen|sushi|bento)",
    re.I,
)


def api(params):
    url = API + "?" + urllib.parse.urlencode({**params, "format": "json"})
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    for attempt in range(6):
        try:
            with urllib.request.urlopen(req, timeout=30) as r:
                return json.load(r)
        except urllib.error.HTTPError as e:  # 429：被要求放慢，照伺服器指示等待
            wait = int(e.headers.get("Retry-After") or 0) or 15 * (attempt + 1)
            print(f"  （{e.code}，等 {wait} 秒）", flush=True)
            time.sleep(wait)
            err = e
        except Exception as e:  # 網路不穩就稍等再試
            time.sleep(3 + attempt * 3)
            err = e
    raise err


def strip_html(s):
    return re.sub(r"<[^>]+>", "", s or "").strip()


def search(term, limit=40):
    data = api({
        "action": "query", "generator": "search", "gsrnamespace": 6, "gsrsearch": f"{term} filetype:bitmap",
        "gsrlimit": limit, "prop": "imageinfo", "iiprop": "url|size|mime|extmetadata", "iiurlwidth": 1200,
    })
    out = []
    for p in (data.get("query", {}).get("pages", {}) or {}).values():
        ii = (p.get("imageinfo") or [{}])[0]
        md = ii.get("extmetadata", {})
        lic = strip_html(md.get("LicenseShortName", {}).get("value"))
        title = p["title"]
        w, h = ii.get("width", 0), ii.get("height", 0)
        if ii.get("mime") != "image/jpeg" or w < 1600 or not h:
            continue
        if not (1.25 <= w / h <= 1.9):  # 橫向、接近 4:3～3:2
            continue
        if not OK_LICENSE.search(lic) or BAD_LICENSE.search(lic):
            continue
        if BAD_TITLE.search(title):
            continue
        out.append({
            "title": title,
            "page": "https://commons.wikimedia.org/wiki/" + urllib.parse.quote(title.replace(" ", "_")),
            "thumb": ii.get("thumburl"),
            "width": w, "height": h,
            "license": lic,
            "licenseUrl": strip_html(md.get("LicenseUrl", {}).get("value")),
            "artist": strip_html(md.get("Artist", {}).get("value"))[:120],
            "rank": p.get("index", 99),
            "season": None,
        })
    return sorted(out, key=lambda x: x["rank"])


def main():
    only = set(sys.argv[1:])
    result = json.loads(OUT.read_text(encoding="utf-8")) if OUT.exists() else {}
    for pid, terms in Q.items():
        if only and pid not in only:
            continue
        if not only and pid in result:  # 已經找過的跳過（可中斷後續跑）
            continue
        seen, cands = set(), []
        for season in SEASON.get(pid, []):
            for word in SEASON_WORDS[season]:
                for c in search(f"{terms[0] if word.isascii() else terms[1]} {word}", 30)[:6]:
                    if c["title"] not in seen:
                        seen.add(c["title"]); c["season"] = season; cands.append(c)
                time.sleep(2)
        for t in terms + EXTRA.get(pid, []):
            for c in search(t):
                if c["title"] not in seen:
                    seen.add(c["title"]); cands.append(c)
            time.sleep(2)
        result[pid] = cands[:24]
        print(f"{pid}: {len(cands)} 張候選", flush=True)
        OUT.write_text(json.dumps(result, ensure_ascii=False, indent=1), encoding="utf-8")


if __name__ == "__main__":
    main()
