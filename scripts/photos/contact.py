"""
依 candidates.json 做初選（每地點 3 張＋3 張備選），下載小縮圖拼成審核用的聯絡表（contact sheet）。
picks.json 可以手動改：每個地點的 picks 是要用的候選索引。
用法：python scripts/photos/contact.py <縮圖暫存資料夾>
"""
import json, sys, time, urllib.request
from io import BytesIO
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[2]
CANDS = json.loads((ROOT / "scripts/photos/candidates.json").read_text(encoding="utf-8"))
PICKS_FILE = ROOT / "scripts/photos/picks.json"
UA = "FangyaoTravelMap/1.0 (prototype travel map; contact via site owner)"
CACHE = Path(sys.argv[1])
CACHE.mkdir(parents=True, exist_ok=True)
SEASONS = json.loads((ROOT / "scripts/photos/seasons.json").read_text(encoding="utf-8"))


def initial_picks(pid, cands):
    chosen = []
    for season in SEASONS.get(pid, []):
        for i, c in enumerate(cands):
            if c["season"] == season and i not in chosen:
                chosen.append(i)
                break
    for i, c in enumerate(cands):
        if len(chosen) >= 3:
            break
        if i not in chosen and c["season"] is None:
            chosen.append(i)
    for i in range(len(cands)):  # 還不夠就用任何剩下的
        if len(chosen) >= 3:
            break
        if i not in chosen:
            chosen.append(i)
    return chosen


def thumb(c, idx, pid):
    f = CACHE / f"{pid}-{idx}.jpg"
    if not f.exists():
        url = c["thumb"].replace("/1280px-", "/330px-")
        req = urllib.request.Request(url, headers={"User-Agent": UA})
        for attempt in range(5):
            try:
                with urllib.request.urlopen(req, timeout=30) as r:
                    f.write_bytes(r.read())
                break
            except Exception:
                time.sleep(5 * (attempt + 1))
        time.sleep(0.5)
    return Image.open(f).convert("RGB") if f.exists() else None


def main():
    picks = json.loads(PICKS_FILE.read_text(encoding="utf-8")) if PICKS_FILE.exists() else {}
    for pid, cands in CANDS.items():
        if pid not in picks:
            picks[pid] = initial_picks(pid, cands)
    PICKS_FILE.write_text(json.dumps(picks, ensure_ascii=False, indent=1), encoding="utf-8")

    font = ImageFont.truetype("C:/Windows/Fonts/msjh.ttc", 18)
    small = ImageFont.truetype("C:/Windows/Fonts/msjh.ttc", 13)
    ids = list(CANDS)
    per_sheet = 5
    TW, TH = 220, 150
    for s in range(0, len(ids), per_sheet):
        chunk = ids[s : s + per_sheet]
        sheet = Image.new("RGB", (60 + 6 * (TW + 8), len(chunk) * (TH + 44) + 10), "white")
        d = ImageDraw.Draw(sheet)
        for row, pid in enumerate(chunk):
            y = 10 + row * (TH + 44)
            cands = CANDS[pid]
            chosen = picks[pid]
            alts = [i for i in range(len(cands)) if i not in chosen][:3]
            d.text((6, y), pid, fill="black", font=font)
            for col, idx in enumerate(chosen + alts):
                x = 60 + col * (TW + 8)
                im = thumb(cands[idx], idx, pid)
                if im:
                    im.thumbnail((TW, TH))
                    sheet.paste(im, (x, y + 24))
                tag = f"#{idx}{' ' + cands[idx]['season'] if cands[idx]['season'] else ''}"
                d.rectangle([x, y + 24, x + 70, y + 42], fill="#e4007f" if col < 3 else "#555")
                d.text((x + 4, y + 25), tag, fill="white", font=small)
        out = CACHE / f"sheet-{s // per_sheet + 1:02d}.jpg"
        sheet.save(out, quality=82)
        print(out, flush=True)


if __name__ == "__main__":
    main()
