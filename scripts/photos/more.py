"""把某個地點的更多候選拼成一張圖，方便挑選。
用法：python scripts/photos/more.py <縮圖資料夾> <地點id> [起始索引]"""
import json, sys, time, urllib.request
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[2]
UA = "FangyaoTravelMap/1.0 (prototype travel map; contact via site owner)"
cache, pid = Path(sys.argv[1]), sys.argv[2]
start = int(sys.argv[3]) if len(sys.argv) > 3 else 0
cands = json.loads((ROOT / "scripts/photos/candidates.json").read_text(encoding="utf-8"))[pid]


def thumb(c, idx):
    f = cache / f"{pid}-{idx}.jpg"
    if not f.exists():
        req = urllib.request.Request(c["thumb"].replace("/1280px-", "/330px-"), headers={"User-Agent": UA})
        for attempt in range(5):
            try:
                with urllib.request.urlopen(req, timeout=30) as r:
                    f.write_bytes(r.read())
                break
            except Exception:
                time.sleep(5 * (attempt + 1))
        time.sleep(0.5)
    return Image.open(f).convert("RGB") if f.exists() else None


font = ImageFont.truetype("C:/Windows/Fonts/msjh.ttc", 14)
TW, TH = 260, 175
idxs = list(range(start, min(start + 12, len(cands))))
sheet = Image.new("RGB", (4 * (TW + 8) + 8, 3 * (TH + 30) + 8), "white")
d = ImageDraw.Draw(sheet)
for k, idx in enumerate(idxs):
    x, y = 8 + (k % 4) * (TW + 8), 8 + (k // 4) * (TH + 30)
    im = thumb(cands[idx], idx)
    if im:
        im.thumbnail((TW, TH))
        sheet.paste(im, (x, y + 20))
    d.text((x, y), f"#{idx} {cands[idx]['season'] or ''} {cands[idx]['title'][5:38]}", fill="black", font=font)
out = cache / f"more-{pid}-{start}.jpg"
sheet.save(out, quality=82)
print(out)
