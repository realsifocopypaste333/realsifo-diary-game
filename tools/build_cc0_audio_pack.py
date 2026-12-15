#!/usr/bin/env python3
"""Download, safely extract, hash, and package official Kenney CC0 audio packs."""
from __future__ import annotations
import hashlib, json, shutil, time, urllib.request, zipfile
from datetime import datetime, timezone
from pathlib import Path, PurePosixPath

ROOT = Path(__file__).resolve().parents[1]
WORK = ROOT / "build" / "cc0-audio"
DIST = ROOT / "dist"
ARCHIVE_NAME = "realsifo-diary-cc0-audio-v1.zip"
USER_AGENT = "IDOL-PINGUIN-CC0-Audio-Packager/1.0"
AUDIO_EXTENSIONS = {".wav", ".ogg", ".mp3", ".flac", ".aif", ".aiff", ".opus", ".m4a"}
PACKS = [
 {"id":"ui-audio","name":"UI Audio","advertised_count":50,"page":"https://kenney.nl/assets/ui-audio","url":"https://kenney.nl/media/pages/assets/ui-audio/490d233f68-1677590494/kenney_ui-audio.zip"},
 {"id":"interface-sounds","name":"Interface Sounds","advertised_count":100,"page":"https://kenney.nl/assets/interface-sounds","url":"https://kenney.nl/media/pages/assets/interface-sounds/fa43c1dd4d-1677589452/kenney_interface-sounds.zip"},
 {"id":"impact-sounds","name":"Impact Sounds","advertised_count":130,"page":"https://kenney.nl/assets/impact-sounds","url":"https://kenney.nl/media/pages/assets/impact-sounds/87b4ddecda-1677589768/kenney_impact-sounds.zip"},
 {"id":"sci-fi-sounds","name":"Sci-Fi Sounds","advertised_count":70,"page":"https://kenney.nl/assets/sci-fi-sounds","url":"https://kenney.nl/media/pages/assets/sci-fi-sounds/6b296f9ecf-1677589334/kenney_sci-fi-sounds.zip"},
 {"id":"digital-audio","name":"Digital Audio","advertised_count":60,"page":"https://kenney.nl/assets/digital-audio","url":"https://kenney.nl/media/pages/assets/digital-audio/216eac4753-1677590265/kenney_digital-audio.zip"},
 {"id":"rpg-audio","name":"RPG Audio","advertised_count":50,"page":"https://kenney.nl/assets/rpg-audio","url":"https://kenney.nl/media/pages/assets/rpg-audio/8e99002d76-1677590336/kenney_rpg-audio.zip"},
 {"id":"music-jingles","name":"Music Jingles","advertised_count":85,"page":"https://kenney.nl/assets/music-jingles","url":"https://kenney.nl/media/pages/assets/music-jingles/f37e530b9e-1677590399/kenney_music-jingles.zip"},
]
def sha256(path: Path) -> str:
 h=hashlib.sha256()
 with path.open("rb") as f:
  for block in iter(lambda:f.read(1024*1024),b""): h.update(block)
 return h.hexdigest()
def download(url: str,target: Path) -> None:
 last=None
 for attempt in range(1,7):
  try:
   req=urllib.request.Request(url,headers={"User-Agent":USER_AGENT})
   with urllib.request.urlopen(req,timeout=90) as response,target.open("wb") as out:
    if response.status!=200: raise RuntimeError(f"HTTP {response.status}")
    shutil.copyfileobj(response,out)
   if not zipfile.is_zipfile(target): raise RuntimeError("response is not a ZIP archive")
   return
  except Exception as exc:
   last=exc; target.unlink(missing_ok=True)
   if attempt<6: time.sleep(min(3*attempt,18))
 raise RuntimeError(f"download failed for {url}: {last}")
def safe_extract(archive: Path,target: Path) -> list[Path]:
 extracted=[]; root=target.resolve()
 with zipfile.ZipFile(archive) as z:
  bad=z.testzip()
  if bad: raise RuntimeError(f"corrupt ZIP member: {bad}")
  for info in z.infolist():
   name=info.filename.replace("\\","/")
   pure=PurePosixPath(name)
   if pure.is_absolute() or ".." in pure.parts: raise RuntimeError(f"unsafe archive path: {name}")
   mode=(info.external_attr>>16)&0xFFFF
   if mode and (mode&0o170000)==0o120000: raise RuntimeError(f"archive symlink rejected: {name}")
   dest=(target/Path(*pure.parts)).resolve()
   if root not in dest.parents and dest!=root: raise RuntimeError(f"archive path escapes target: {name}")
   if info.is_dir(): dest.mkdir(parents=True,exist_ok=True); continue
   dest.parent.mkdir(parents=True,exist_ok=True)
   with z.open(info) as src,dest.open("wb") as out: shutil.copyfileobj(src,out)
   extracted.append(dest)
 return extracted
def main() -> None:
 if WORK.exists(): shutil.rmtree(WORK)
 if DIST.exists(): shutil.rmtree(DIST)
 WORK.mkdir(parents=True); DIST.mkdir(parents=True)
 entries=[]; total_audio=0; total_files=0
 for pack in PACKS:
  print(f"Downloading {pack['name']} from Kenney…",flush=True)
  archive=WORK/f"{pack['id']}.zip"; download(pack["url"],archive)
  extracted=safe_extract(archive,WORK/"library"/pack["id"])
  audio=[p for p in extracted if p.suffix.lower() in AUDIO_EXTENSIONS]
  total_audio+=len(audio); total_files+=len(extracted)
  entries.append({**pack,"license":"CC0 1.0 Universal (official Kenney asset page)",
   "archive_sha256":sha256(archive),"archive_size_bytes":archive.stat().st_size,
   "extracted_file_count":len(extracted),"audio_file_count":len(audio),
   "audio_files":[{"path":p.relative_to(WORK/"library").as_posix(),"size_bytes":p.stat().st_size,"sha256":sha256(p)} for p in sorted(audio)]})
  print(f"Validated {pack['id']}: {len(extracted)} files; {len(audio)} audio files",flush=True)
 manifest={"name":"IDOL PINGUIN CC0 audio source library","created_utc":datetime.now(timezone.utc).isoformat(),
  "source_page_advertised_asset_count_total":sum(p["advertised_count"] for p in PACKS),
  "actual_audio_file_count":total_audio,"actual_extracted_file_count":total_files,"packs":entries,
  "status":"Downloaded, ZIP-tested, safely extracted and SHA-256 inventoried. Not yet curated or integrated into game runtime."}
 library=WORK/"library"
 (library/"ASSET_MANIFEST.json").write_text(json.dumps(manifest,indent=2)+"\n",encoding="utf-8")
 credits=["# Audio Source Pack License and Credits","","The official Kenney source pages identify these packs as CC0 1.0. Original archive notices are retained.",""]
 for p in PACKS: credits.append(f"- {p['name']} — {p['page']} — CC0 1.0 — creator: Kenney")
 credits += ["","See ASSET_MANIFEST.json for archive and per-audio-file SHA-256 inventory."]
 (library/"LICENSE_AND_CREDITS.md").write_text("\n".join(credits)+"\n",encoding="utf-8")
 output=DIST/ARCHIVE_NAME
 with zipfile.ZipFile(output,"w",zipfile.ZIP_DEFLATED,compresslevel=8) as z:
  for p in sorted(library.rglob("*")):
   if p.is_file(): z.write(p,p.relative_to(WORK).as_posix())
 print(json.dumps({"archive":str(output),"size_bytes":output.stat().st_size,"sha256":sha256(output),
  "page_advertised_assets":manifest["source_page_advertised_asset_count_total"],
  "actual_audio_files":total_audio,"actual_extracted_files":total_files},indent=2))
if __name__=="__main__": main()
