#!/usr/bin/env python3
"""Validate and package the self-contained live-Piper offline main-game preview."""
from __future__ import annotations
import hashlib,json,pathlib,sys,zipfile

root=pathlib.Path(sys.argv[1]).resolve()
archive=pathlib.Path(sys.argv[2]).resolve()
catalog_text=(root/"assets/tts/voice-catalog.js").read_text(encoding="utf-8")
prefix="window.IDOL_PIPER_CATALOG = "
assert catalog_text.startswith(prefix)
catalog=json.loads(catalog_text[len(prefix):].strip().rstrip(";"))
sfx=json.loads((root/"assets/audio/SFX-ASSET-MANIFEST.json").read_text(encoding="utf-8"))
assert catalog["runtime_synthesis"] is True
assert catalog["pre_recorded_dialogue_audio"] is False
assert len(catalog["models"]) >= 1
assert sfx["count"] == 151
assert not (root/"assets/audio/voice").exists()
models=list((root/"assets/tts/models").glob("*.onnx"))
assert len(models) == len(catalog["models"])
assert all((root/"assets/tts"/m["model"]).is_file() for m in catalog["models"])
assert all((root/"assets/tts"/m["config"]).is_file() for m in catalog["models"])
assert (root/"assets/tts/TTS-SOURCE-NOTICES.md").is_file()
assert (root/"assets/tts/TTS-ASSET-MANIFEST.json").is_file()
assert (root/"run-game.sh").is_file()
assert (root/"run-game.sh").stat().st_mode & 0o111, "The local offline launcher must be executable."
assert not list((root/"assets/tts").rglob("*.wav"))
assert not list((root/"assets/tts").rglob("*.ogg"))
items=[]
for path in sorted(root.rglob("*")):
    if path.is_file() and path.name != "ASSET-MANIFEST.json":
        data=path.read_bytes()
        items.append({"path":path.relative_to(root).as_posix(),"size_bytes":len(data),"sha256":hashlib.sha256(data).hexdigest()})
manifest={
 "project":"IDOL PINGUIN: ZERO TRACE",
 "package":"Main Game Preview 02 — Live Offline Piper TTS",
 "scene_id":"zt_ch01_sc01_studio",
 "dialogue_lines":9,
 "runtime_tts":"Piper VITS ONNX Runtime Web WASM",
 "live_text_synthesis":True,
 "pre_recorded_dialogue_voice_files":False,
 "piper_onnx_models":len(models),
 "cc0_sound_effects":151,
 "requires_internet":False,
 "requires_local_loopback_server":True,
 "assets":items
}
(root/"ASSET-MANIFEST.json").write_text(json.dumps(manifest,indent=2)+"\n",encoding="utf-8")
archive.parent.mkdir(parents=True,exist_ok=True)
with zipfile.ZipFile(archive,"w",zipfile.ZIP_DEFLATED,compresslevel=6) as z:
    for path in sorted(root.rglob("*")):
        if path.is_file(): z.write(path,path.relative_to(root).as_posix())
with zipfile.ZipFile(archive) as z:
    bad=z.testzip()
    assert bad is None,bad
    names=z.namelist()
    assert not any(n.startswith("assets/audio/voice/") for n in names)
    assert any(n.endswith(".onnx") for n in names)
    assert any(n.endswith("piper_phonemize.data") for n in names)
digest=hashlib.sha256(archive.read_bytes()).hexdigest()
pathlib.Path(str(archive)+".sha256").write_text(f"{digest}  {archive.name}\n",encoding="ascii")
print(json.dumps({"archive":str(archive),"bytes":archive.stat().st_size,"sha256":digest,"files":len(items),
 "live_tts":True,"recorded_dialogue_voice_files":False,"onnx_models":len(models)}))
