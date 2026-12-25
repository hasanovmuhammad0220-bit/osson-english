#!/usr/bin/env python3
"""Darslardagi emoji'lar uchun 3D rasmlarni yuklab, public/img/3d/ ga webp qilib saqlaydi.

Manba: Microsoft Fluent Emoji (MIT litsenziya), https://github.com/microsoft/fluentui-emoji
Yangi so'z qo'shganda: emoji va uning Fluent nomini tools/icons3d-names.json ga yozing
(masalan "🍎": "Red apple"), keyin `python3 tools/fetch-3d-icons.py` ni ishga tushiring.
Talab: ImageMagick (`convert`).
"""
import json, os, subprocess, sys, tempfile, urllib.parse, urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
NAMES = os.path.join(ROOT, "tools", "icons3d-names.json")
OUT_DIR = os.path.join(ROOT, "public", "img", "3d")
# Unity o'yini webp o'qiy olmaydi, shuning uchun unga PNG nusxa ham saqlanadi.
GAME_DIR = os.path.join(ROOT, "public", "game", "img")
MAP_TS = os.path.join(ROOT, "src", "web", "icons3d.ts")
BASE = "https://raw.githubusercontent.com/microsoft/fluentui-emoji/main/assets/"


def slug(name: str) -> str:
    return name.lower().replace(" ", "_").replace("-", "_")


def download(name: str) -> bytes | None:
    f = name.lower().replace(" ", "_")
    q = urllib.parse.quote(name)
    for url in (f"{BASE}{q}/3D/{f}_3d.png", f"{BASE}{q}/Default/3D/{f}_3d_default.png"):
        try:
            with urllib.request.urlopen(url, timeout=30) as r:
                return r.read()
        except Exception:
            continue
    return None


def main() -> int:
    names: dict[str, str] = json.load(open(NAMES, encoding="utf-8"))
    os.makedirs(OUT_DIR, exist_ok=True)
    os.makedirs(GAME_DIR, exist_ok=True)
    result: dict[str, str] = {}
    failed = []
    for emoji, name in names.items():
        s = slug(name)
        target = os.path.join(OUT_DIR, f"{s}.webp")
        if not os.path.exists(target):
            data = download(name)
            if data is None:
                failed.append(name)
                continue
            with tempfile.NamedTemporaryFile(suffix=".png") as tmp:
                tmp.write(data)
                tmp.flush()
                subprocess.run(["convert", tmp.name, "-resize", "160x160", "-quality", "82", target], check=True)
        game_png = os.path.join(GAME_DIR, f"{s}.png")
        if not os.path.exists(game_png):
            subprocess.run(["convert", target, game_png], check=True)
        result[emoji] = s
    lines = [
        "// Avtomatik yaratilgan: tools/fetch-3d-icons.py. Qo'lda tahrirlamang.",
        "// Rasmlar: Microsoft Fluent Emoji 3D (MIT litsenziya).",
        "export const ICONS_3D: Record<string, string> = {",
        *[f"  {json.dumps(e, ensure_ascii=False)}: \"{s}\"," for e, s in sorted(result.items(), key=lambda x: x[1])],
        "};",
    ]
    open(MAP_TS, "w", encoding="utf-8").write("\n".join(lines) + "\n")
    print(f"{len(result)} ta rasm tayyor.")
    if failed:
        print("Topilmadi (boshqa emoji tanlang):", ", ".join(failed))
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
