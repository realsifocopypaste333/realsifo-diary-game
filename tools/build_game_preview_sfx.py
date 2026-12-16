#!/usr/bin/env python3
"""Bundle the existing source-audited CC0 game SFX archive; no voice clips are included."""
from __future__ import annotations
import argparse, hashlib, json, shutil, tempfile, zipfile
from pathlib import Path, PurePosixPath

SFX_ARCHIVE_SHA256 = "43658033e135f51cc4baae08b6bee0ece11359f0b2b3506eea79ca6191c201f6"
EXPECTED_SFX_COUNT = 151

def sha256(path: Path) -> str:
    h=hashlib.sha256()
    with path.open("rb") as f:
        for chunk in iter(lambda:f.read(1024*1024),b""): h.update(chunk)
    return h.hexdigest()

def extract_safe(archive_path:Path,dest:Path)->None:
    dest.mkdir(parents=True,exist_ok=True); root=dest.resolve()
    with zipfile.ZipFile(archive_path) as z:
        bad=z.testzip()
        if bad: raise RuntimeError(f"Corrupt CC0 archive member: {bad}")
        for info in z.infolist():
            name = info.filename.replace(chr(92), "/")
            rel=PurePosixPath(name)
            if rel.is_absolute() or ".." in rel.parts: raise RuntimeError(f"Unsafe archive member: {name}")
            mode=(info.external_attr>>16)&0xffff
            if mode and (mode&0o170000)==0o120000: raise RuntimeError(f"Symlink rejected: {name}")
            target=(dest/Path(*rel.parts)).resolve()
            if root not in target.parents and target!=root: raise RuntimeError(f"Path escapes extraction root: {name}")
            if info.is_dir(): target.mkdir(parents=True,exist_ok=True); continue
            target.parent.mkdir(parents=True,exist_ok=True)
            with z.open(info) as src,target.open("wb") as out: shutil.copyfileobj(src,out)

def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("--sfx-zip",required=True,type=Path);p.add_argument("--output",required=True,type=Path)
    a=p.parse_args()
    if not a.sfx_zip.is_file() or sha256(a.sfx_zip)!=SFX_ARCHIVE_SHA256:
        raise RuntimeError("The existing Kenney CC0 SFX archive is missing or its SHA-256 does not match.")
    if a.output.exists(): shutil.rmtree(a.output)
    with tempfile.TemporaryDirectory(prefix="idol-penguin-cc0-sfx-") as temp:
        root=Path(temp);extract_safe(a.sfx_zip,root)
        libraries=[x for x in root.rglob("library") if x.is_dir()]
        if len(libraries)!=1: raise RuntimeError(f"Expected one extracted CC0 library root, found {len(libraries)}")
        library=libraries[0]
        source_files=sorted(x for x in library.rglob("*.ogg") if x.is_file())
        if len(source_files)!=EXPECTED_SFX_COUNT: raise RuntimeError(f"Expected {EXPECTED_SFX_COUNT} CC0 sound effects, found {len(source_files)}")
        sfx_root=a.output/"sfx"; notices=a.output/"source-notices"/"cc0-sfx"
        sfx_root.mkdir(parents=True);notices.mkdir(parents=True)
        names=[]; records=[]
        for src in source_files:
            rel=src.relative_to(library);data=src.read_bytes()
            if not data.startswith(b"OggS") or len(data)<128: raise RuntimeError(f"Invalid CC0 OGG: {src}")
            dst=sfx_root/rel;dst.parent.mkdir(parents=True,exist_ok=True);shutil.copy2(src,dst)
            names.append(rel.as_posix());records.append({"path":"assets/audio/sfx/"+rel.as_posix(),"size_bytes":dst.stat().st_size,"sha256":sha256(dst)})
        wanted={"ASSET_MANIFEST.json","LICENSE_AND_CREDITS.md","UPSTREAM_README.md","UPSTREAM_LICENSE.txt"}
        copied=[]
        for src in library.rglob("*"):
            if src.is_file() and src.name in wanted:
                rel=src.relative_to(library);dst=notices/rel;dst.parent.mkdir(parents=True,exist_ok=True);shutil.copy2(src,dst);copied.append(src.name)
        if "ASSET_MANIFEST.json" not in copied or "UPSTREAM_LICENSE.txt" not in copied:
            raise RuntimeError("CC0 original license and per-file source manifest are required.")
        (a.output/"asset-index.js").write_text("window.IDOL_ASSET_INDEX = "+json.dumps({"audioFiles":names},separators=(",",":"))+chr(10),encoding="utf-8")
        manifest={"schema_version":1,"source_archive_sha256":SFX_ARCHIVE_SHA256,"license":"CC0 1.0 Universal","count":len(records),"files":records,"contains_voice_audio":False}
        (a.output/"SFX-ASSET-MANIFEST.json").write_text(json.dumps(manifest,indent=2)+chr(10),encoding="utf-8")
    print(json.dumps({"sfx_files":EXPECTED_SFX_COUNT,"contains_voice_audio":False,"archive_sha256":SFX_ARCHIVE_SHA256},indent=2))
if __name__=="__main__": main()
