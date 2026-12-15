#!/usr/bin/env python3
"""Inspect public model source pages for real, direct asset acquisition URLs."""
from html.parser import HTMLParser
from urllib.request import Request, urlopen
import re

SOURCES = {
    "itch_product": "https://sdesharches.itch.io/cyber-fantasy-avatar-pack-1",
    "itch_purchase": "https://sdesharches.itch.io/cyber-fantasy-avatar-pack-1/purchase",
    "vinish_penguins": "https://vinish.dev/free-3d-models/penguins",
}
HEADERS = {"User-Agent": "Mozilla/5.0 (compatible; ZeroTraceAssetAudit/1.0)"}

class Tags(HTMLParser):
    def __init__(self):
        super().__init__()
        self.rows = []
    def handle_starttag(self, tag, attrs):
        d = dict(attrs)
        for key in ("href", "src", "data-src", "data-download", "data-model", "data-url"):
            value = d.get(key)
            if value:
                self.rows.append((tag, key, value))

for name, url in SOURCES.items():
    print(f"\n=== {name} ===")
    try:
        request = Request(url, headers=HEADERS)
        with urlopen(request, timeout=25) as response:
            body = response.read()
            text = body.decode("utf-8", "replace")
            print("HTTP", response.status, "bytes", len(body), "final", response.geturl())
    except Exception as exc:
        print("FETCH_ERROR", repr(exc))
        continue
    parser = Tags()
    parser.feed(text)
    emitted = set()
    for tag, key, value in parser.rows:
        if re.search(r"(download|\.zip|\.glb|\.vrm|model|purchase|file|itchcdn|models\.vinish)", value, re.I):
            item = (tag, key, value)
            if item not in emitted:
                print("TAG", item)
                emitted.add(item)
    patterns = [
        r"https?[^\\s\"'<>]+?\.(?:zip|glb|vrm)(?:\?[^\\s\"'<>]*)?",
        r"https?[^\\s\"'<>]*?(?:itchcdn|models\.vinish|vinish-models)[^\\s\"'<>]*",
        r".{0,100}(?:download_url|downloadUrl|modelUrl|model_url|\.glb|\.vrm|\.zip).{0,180}",
    ]
    found = 0
    for pattern in patterns:
        for match in re.finditer(pattern, text, re.I):
            line = re.sub(r"\s+", " ", match.group(0))[:400]
            if line not in emitted:
                print("MATCH", line)
                emitted.add(line)
                found += 1
                if found >= 45:
                    break
        if found >= 45:
            break
    print("END", name, "matches", found)
