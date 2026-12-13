"""
依 picks.json 下載選定的照片，裁成 4:3，輸出網頁用的兩種尺寸到 public/photos/<地點>/，
並把作者、授權、原始網址寫進 data/photos.json（網站上的照片署名從這裡來）。
用法：python scripts/photos/process.py [地點id ...]
"""
import json, re, sys, time, urllib.request
from io import BytesIO
from pathlib import Path
from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parents[2]
CANDS = json.loads((ROOT / "scripts/photos/candidates.json").read_text(encoding="utf-8"))
PICKS = json.loads((ROOT / "scripts/photos/picks.json").read_text(encoding="utf-8"))
OUT_DIR = ROOT / "public/photos"
DATA = ROOT / "data/photos.json"
UA = "FangyaoTravelMap/1.0 (prototype travel map; contact via site owner)"
SIZES = {"": (1200, 900), "-sm": (640, 480)}


def fetch(c):
    # Commons 縮圖只提供固定寬度；原圖夠大就拿 1920，不然用 1280
    url = c["thumb"]
    if c["width"] >= 1920:
        url = url.replace("/1280px-", "/1920px-")
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    for attempt in range(6):
        try:
            with urllib.request.urlopen(req, timeout=60) as r:
                return Image.open(BytesIO(r.read()))
        except Exception as e:
            wait = 10 * (attempt + 1)
            print(f"  重試（{e}），等 {wait} 秒", flush=True)
            time.sleep(wait)
    raise RuntimeError("下載失敗：" + url)


def credit_name(artist):
    # Commons 的作者欄位常夾帶連結文字或「Own work」，只留人名
    a = re.sub(r"\s+", " ", artist or "").strip()
    a = re.sub(r"^(Photo by|Photograph by|By)\s+", "", a, flags=re.I)
    return a[:60] or "Wikimedia Commons 使用者"


def main():
    only = set(sys.argv[1:])
    data = json.loads(DATA.read_text(encoding="utf-8")) if DATA.exists() else {}
    for pid, idxs in PICKS.items():
        if only and pid not in only:
            continue
        folder = OUT_DIR / pid
        folder.mkdir(parents=True, exist_ok=True)
        for f in folder.glob("*.webp"):
            f.unlink()
        entries = []
        for n, idx in enumerate(idxs[:3], start=1):
            c = CANDS[pid][idx]
            im = ImageOps.exif_transpose(fetch(c)).convert("RGB")
            for suffix, (w, h) in SIZES.items():
                ImageOps.fit(im, (w, h), Image.LANCZOS, centering=(0.5, 0.5)).save(
                    folder / f"{n}{suffix}.webp", "WEBP", quality=78, method=6
                )
            entries.append({
                "src": f"/photos/{pid}/{n}.webp",
                "srcSm": f"/photos/{pid}/{n}-sm.webp",
                "season": c["season"],
                "author": credit_name(c["artist"]),
                "license": c["license"],
                "licenseUrl": c["licenseUrl"],
                "source": c["page"],
                "title": c["title"],
            })
            time.sleep(1)
        data[pid] = entries
        DATA.write_text(json.dumps(data, ensure_ascii=False, indent=1), encoding="utf-8")
        print(f"{pid}: {len(entries)} 張", flush=True)


if __name__ == "__main__":
    main()
