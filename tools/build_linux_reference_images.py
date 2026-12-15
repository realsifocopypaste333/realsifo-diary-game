#!/usr/bin/env python3
"""Fetch two Wikimedia Commons GNU/Linux screenshots with per-image licenses."""
from __future__ import annotations
import hashlib, json, shutil, time, urllib.request, zipfile
from datetime import datetime, timezone
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]; WORK=ROOT/"build"/"linux-reference-images"; DIST=ROOT/"dist"
SOURCES=[
 {"filename":"debian-11-gnome-desktop.png","url":"https://upload.wikimedia.org/wikipedia/commons/thumb/d/d0/Debian_11_with_GNOME_desktop.png/1280px-Debian_11_with_GNOME_desktop.png","source_page":"https://commons.wikimedia.org/wiki/File:Debian_11_with_GNOME_desktop.png","title":"Debian 11 with GNOME desktop","creator":"Граймс","date":"2021-08-15","license":"Creative Commons Attribution-ShareAlike 4.0 International (CC BY-SA 4.0)","license_url":"https://creativecommons.org/licenses/by-sa/4.0/","credit":"Debian 11 with GNOME desktop, by Граймс, Wikimedia Commons, CC BY-SA 4.0. Link the file page and license and identify crops or annotations."},
 {"filename":"gnome-terminal-archival.png","url":"https://upload.wikimedia.org/wikipedia/commons/6/6d/Screenshot-gnome_terminal.png","source_page":"https://commons.wikimedia.org/wiki/File:Screenshot-gnome_terminal.png","title":"GNOME Terminal archival screenshot","creator":"The GNOME Project (Commons file-page author record; file history records Chomwitt)","date":"2007-09","license":"GNU General Public License, version 2 or later (GPL-2.0-or-later), as shown on Commons","license_url":"https://www.gnu.org/licenses/old-licenses/gpl-2.0.html","credit":"GNOME Terminal archival screenshot, The GNOME Project / Commons author record, Wikimedia Commons, GPL-2.0-or-later. Retain the license notice and source link."}
]
def digest(p:Path)->str:
 h=hashlib.sha256()
 with p.open("rb") as f:
  for b in iter(lambda:f.read(1024*1024),b""): h.update(b)
 return h.hexdigest()
def fetch(s:dict,p:Path)->None:
 last=None
 for attempt in range(1,7):
  try:
   req=urllib.request.Request(s["url"],headers={"User-Agent":"IDOL-PINGUIN-Linux-Reference-Pack/1.0"})
   with urllib.request.urlopen(req,timeout=90) as r,p.open("wb") as out:
    if r.status!=200: raise RuntimeError(f"HTTP {r.status}")
    shutil.copyfileobj(r,out)
   with p.open("rb") as f: head=f.read(8)
   if p.stat().st_size<10000 or not (head.startswith(b"\x89PNG\r\n\x1a\n") or head.startswith(b"\xff\xd8\xff")):
    raise RuntimeError("response is not a valid PNG/JPEG image")
   return
  except Exception as e:
   last=e; p.unlink(missing_ok=True)
   if attempt<6: time.sleep(min(3*attempt,18))
 raise RuntimeError(f"unable to retrieve {s['filename']}: {last}")
def main()->None:
 if WORK.exists(): shutil.rmtree(WORK)
 if DIST.exists(): shutil.rmtree(DIST)
 WORK.mkdir(parents=True); DIST.mkdir(parents=True); records=[]
 for s in SOURCES:
  p=WORK/s["filename"]; fetch(s,p); records.append({**s,"size_bytes":p.stat().st_size,"sha256":digest(p)})
  print(f"Validated {p.name}: {p.stat().st_size} bytes")
 manifest={"created_utc":datetime.now(timezone.utc).isoformat(),"purpose":"Archival GNU/Linux reference images for IDOL PINGUIN educational scenes.","warning":"These are archival images, not current desktop screenshots or captures from the player's computer. The 2007 terminal image includes an old root shell session and must not teach routine root-shell work.","assets":records}
 (WORK/"IMAGE_LICENSE_MANIFEST.json").write_text(json.dumps(manifest,indent=2)+"\n",encoding="utf-8")
 lines=["# GNU/Linux Reference Image Credits","","These are historical screenshots from their Wikimedia Commons file pages."]
 for a in records:
  lines += ["",f"## {a['title']}",f"- Creator: {a['creator']}",f"- Date: {a['date']}",f"- Source: {a['source_page']}",f"- License: {a['license']}",f"- License text: {a['license_url']}",f"- Required credit: {a['credit']}",f"- SHA-256: {a['sha256']}"]
 (WORK/"CREDITS_AND_LICENSES.md").write_text("\n".join(lines)+"\n",encoding="utf-8")
 output=DIST/"realsifo-diary-linux-reference-images-v1.zip"
 with zipfile.ZipFile(output,"w",zipfile.ZIP_DEFLATED,compresslevel=8) as z:
  for p in sorted(WORK.iterdir()):
   if p.is_file(): z.write(p,p.name)
 print(json.dumps({"archive":str(output),"size_bytes":output.stat().st_size,"sha256":digest(output),"image_count":len(records)},indent=2))
if __name__=="__main__": main()
