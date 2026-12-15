#!/usr/bin/env python3
"""
DINOv3 ohne Hugging-Face-Freischaltung → lokaler Ordner für conjure3d (TRELLIS.2).

TRELLIS.2 nutzt Meta DINOv3 ViT-L/16 (`facebook/dinov3-vitl16-pretrain-lvd1689m`) als Bild-Encoder. Auf Hugging Face
ist dieses Repo „gated“ (manuelle Freigabe durch Meta), Metas eigenes Formular antwortet ebenfalls erst nach Prüfung.
Dieselben Gewichte liegen frei (nicht gated) als `timm/vit_large_patch16_dinov3.lvd1689m` auf Hugging Face, unter
Metas DINOv3 License. Dieses Skript macht daraus – oder aus Metas Datei `dinov3_vitl16_pretrain_lvd1689m-8aa4cbdd.pth`,
falls vorhanden – genau den Ordner, den conjure3d erwartet, und lässt conjure3d sonst unverändert (alle Lizenz-Sperren
gegen nvdiffrast, cubvh, RMBG-2.0 bleiben aktiv).

Läuft unter WSL2 im conjure3d-venv (dort sind torch 2.x und transformers 4.57.6 schon installiert):

  cd ~/ki-3d/conjure3d && source config.env
  $T2_VENV/bin/python -I <projekt>/scripts/ki-modelle/dinov3_lokal.py umwandeln          # freie timm-Kopie
  $T2_VENV/bin/python -I <projekt>/scripts/ki-modelle/dinov3_lokal.py umwandeln --pth …  # oder Metas Datei
  $T2_VENV/bin/python -I <projekt>/scripts/ki-modelle/dinov3_lokal.py gewichte

Unterbefehle:
  umwandeln  Holt die timm-Kopie (gepinnte Revision + SHA-256) oder prüft die Meta-Datei (SHA-256-Anfang im
             Dateinamen), wandelt sie wie Hugging Faces eigenes Umwandlungs-Skript (transformers,
             convert_dinov3_vit_to_hf.py, Apache 2.0) in config.json + model.safetensors um, prüft das Ergebnis mit
             Metas Referenzwerten an einem Testbild und legt die Dateien dort ab, wo `hf download` sie hingelegt hätte
             ($HF_HOME/hub/…/snapshots/<DINO_REV>/). Schreibt die Prüfsummen nach $T2_WEIGHTS/dinov3-lokal.json.
  gewichte   Ersetzt `setup.sh weights`: lädt die übrigen (nicht gated, MIT) Gewichte zu den in conjure3d
             gepinnten Ständen und legt die SHA-256-geprüfte lokale Kopie in $T2_WEIGHTS an.
  lauf       Startet conjure3d `trellis2/run.py` mit den Argumenten nach `--`. Nur die DINOv3-Einträge
             in run.py's Prüfliste bekommen die Prüfsummen aus dinov3-lokal.json; alles andere bleibt wie gepinnt.
             erzeugen.py nutzt das automatisch, sobald dinov3-lokal.json existiert.
"""

from __future__ import annotations

import argparse
import hashlib
import importlib.util
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path
from types import ModuleType
from typing import Any

MANIFEST_NAME = "dinov3-lokal.json"
META_FILE_RE = re.compile(r"^dinov3_vitl16_pretrain_lvd1689m-([0-9a-f]{8})\.pth$")
META_FILE_HINT = "dinov3_vitl16_pretrain_lvd1689m-8aa4cbdd.pth"
META_FORM_URL = "https://ai.meta.com/resources/models-and-libraries/dinov3-downloads/"
# Metas Lizenztext; dieselbe Datei liegt im HF-Repo (conjure3d pinnt sie mit genau dieser Prüfsumme).
LICENSE_URL = "https://raw.githubusercontent.com/facebookresearch/dinov3/main/LICENSE.md"
# Testbild und Referenzwerte aus transformers' convert_dinov3_vit_to_hf.py (vitl16_lvd1689m, 224 px)
# Freie, nicht gated Kopie derselben Meta-Gewichte (von Hugging Faces timm-Team, Lizenz: DINOv3 License).
# Gepinnt auf Revision und SHA-256 der Datei, damit nur genau diese Bytes genommen werden.
TIMM_REPO = "timm/vit_large_patch16_dinov3.lvd1689m"
TIMM_REV = "30c1109559f65dea34316b0d4842d35c5771fe11"
TIMM_SHA256 = "45172f209c9583c40538afc26b60a07033e6fcc2e8c30228338e6b2e932e7941"
TEST_IMAGE_URL = "http://images.cocodataset.org/val2017/000000039769.jpg"
EXPECTED_CLS = [0.484527, -0.582214, 0.480636, 0.592040, 0.945166]
EXPECTED_PATCH = [-0.211367, -0.490863, -0.257131, 0.101763, 0.154511]

# Schlüssel-Umbenennung Meta → transformers (wie convert_dinov3_vit_to_hf.py)
KEY_MAPPING = {
    r"cls_token": r"embeddings.cls_token",
    r"mask_token": r"embeddings.mask_token",
    r"storage_tokens": r"embeddings.register_tokens",
    r"patch_embed.proj": r"embeddings.patch_embeddings",
    r"periods": r"inv_freq",
    r"rope_embed": r"rope_embeddings",
    r"blocks.(\d+).attn.proj": r"layer.\1.attention.o_proj",
    r"blocks.(\d+).attn.": r"layer.\1.attention.",
    r"blocks.(\d+).ls(\d+).gamma": r"layer.\1.layer_scale\2.lambda1",
    r"blocks.(\d+).mlp.fc1": r"layer.\1.mlp.up_proj",
    r"blocks.(\d+).mlp.fc2": r"layer.\1.mlp.down_proj",
    r"blocks.(\d+).mlp": r"layer.\1.mlp",
    r"blocks.(\d+).norm": r"layer.\1.norm",
    r"w1": r"gate_proj",
    r"w2": r"up_proj",
    r"w3": r"down_proj",
}


def stop(msg: str) -> None:
    raise SystemExit(f"STOP: {msg}")


def sha256(path: Path) -> str:
    h = hashlib.sha256()
    with path.open("rb") as f:
        for chunk in iter(lambda: f.read(16 * 1024 * 1024), b""):
            h.update(chunk)
    return h.hexdigest()


def env_path(name: str) -> Path:
    val = os.environ.get(name)
    if not val:
        stop(f"${name} ist nicht gesetzt. Vorher im conjure3d-Ordner 'source config.env' ausführen.")
    return Path(val).expanduser()


def load_run_module(conjure_dir: Path) -> ModuleType:
    """Lädt conjure3d trellis2/run.py als Modul (führt nur die Definitionen aus, nicht main())."""
    run_py = conjure_dir.expanduser().resolve() / "trellis2" / "run.py"
    if not run_py.exists():
        stop(f"{run_py} fehlt. conjure3d laut docs/KI-MODELLE.md (Weg A) installieren oder --conjure-pfad angeben.")
    spec = importlib.util.spec_from_file_location("conjure3d_trellis2_run", run_py)
    assert spec and spec.loader
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    for name in ("WEIGHT_FILES", "DINO_REPO", "DINO_REV", "DINO_DIR", "HF_REV", "TIL_REV", "main"):
        if not hasattr(mod, name):
            stop(f"{run_py} hat kein '{name}' mehr – conjure3d hat sich geändert, dieses Skript muss angepasst werden.")
    return mod


def dino_entries(mod: ModuleType) -> dict[str, tuple[str, str, str, str]]:
    prefix = mod.DINO_DIR + "/"
    entries = {rel: v for rel, v in mod.WEIGHT_FILES.items() if rel.startswith(prefix)}
    names = sorted(v[2] for v in entries.values())
    if names != ["LICENSE.md", "config.json", "model.safetensors"]:
        stop(f"Unerwartete DINOv3-Dateien in run.py WEIGHT_FILES: {names}")
    for repo, rev, _name, _sha in entries.values():
        if repo != mod.DINO_REPO or rev != mod.DINO_REV:
            stop("DINOv3-Einträge in run.py zeigen auf ein anderes Repo/eine andere Revision.")
    return entries


def snapshot_dir(hf_home: Path, repo: str, rev: str) -> Path:
    return hf_home / "hub" / ("models--" + repo.replace("/", "--")) / "snapshots" / rev


def download(url: str, dest: Path) -> None:
    import urllib.request

    req = urllib.request.Request(url, headers={"User-Agent": "dinov3-lokal/1.0"})
    with urllib.request.urlopen(req, timeout=120) as r, dest.open("wb") as f:
        shutil.copyfileobj(r, f)


# --------------------------------------------------------------------------------------------- umwandeln


def convert_state_dict(original: dict[str, Any], torch: Any) -> dict[str, Any]:
    keys = [k for k in original if "qkv" in k]
    for key in keys:
        q, k, v = torch.chunk(original.pop(key), 3, dim=0)
        original[key.replace("qkv", "q_proj")] = q
        original[key.replace("qkv", "k_proj")] = k
        original[key.replace("qkv", "v_proj")] = v
    old_keys = list(original.keys())
    text = "\n".join(old_keys)
    for pattern, repl in KEY_MAPPING.items():
        text = re.sub(pattern, repl, text)
    new_keys = dict(zip(old_keys, text.split("\n")))

    out: dict[str, Any] = {}
    for key in old_keys:
        new_key, tensor = new_keys[key], original[key]
        if "bias_mask" in key or "attn.k_proj.bias" in key or "local_cls_norm" in key:
            continue
        if key.startswith("projectors."):
            continue
        if "embeddings.mask_token" in new_key:
            tensor = tensor.unsqueeze(1)
        if "inv_freq" in new_key:
            continue
        # transformers 4.57.6 (von conjure3d gepinnt) hat DINOv3ViTModel.layer direkt; erst v5 schiebt es unter .model
        out[new_key] = tensor
    return out


def timm_to_meta(sd: dict[str, Any], torch: Any) -> dict[str, Any]:
    """timm-Namen zurück auf Metas Namen (Umkehrung von timm eva.py checkpoint_filter_fn für DINOv3).
    timm lässt bei ViT-L die qkv-Biases weg, weil sie bei den destillierten Modellen alle 0 sind, und den
    mask_token (nur fürs Vortraining). Beide werden mit 0 ergänzt; der Bildtest prüft danach das Ergebnis."""
    out: dict[str, Any] = {}
    for k, v in sd.items():
        k = k.replace("reg_token", "storage_tokens").replace("gamma_1", "ls1.gamma").replace("gamma_2", "ls2.gamma")
        out[k] = v
    for k in [k for k in out if k.endswith(".attn.qkv.weight")]:
        bias = k.replace("qkv.weight", "qkv.bias")
        if bias not in out:
            out[bias] = torch.zeros(out[k].shape[0], dtype=out[k].dtype)
    if "mask_token" not in out:
        out["mask_token"] = torch.zeros(1, out["cls_token"].shape[-1], dtype=out["cls_token"].dtype)
    return out


def load_timm(torch: Any) -> tuple[dict[str, Any], str, str]:
    """Lädt die freie timm-Kopie (gepinnte Revision), prüft SHA-256, gibt (Meta-State-Dict, Dateiname, SHA) zurück."""
    from huggingface_hub import hf_hub_download
    from safetensors.torch import load_file

    print(f"Lade {TIMM_REPO}@{TIMM_REV[:8]} (frei, ohne Freigabe; ~1,2 GB) …")
    path = Path(hf_hub_download(TIMM_REPO, "model.safetensors", revision=TIMM_REV))
    digest = sha256(Path(os.path.realpath(path)))
    if digest != TIMM_SHA256:
        stop(f"{path} hat SHA-256 {digest}, erwartet {TIMM_SHA256}.")
    print(f"  SHA-256 {digest} (gepinnt, passt)")
    return timm_to_meta(load_file(str(path)), torch), f"{TIMM_REPO}@{TIMM_REV}/model.safetensors", digest


def forward_check(model: Any, torch: Any, image_path: Path) -> None:
    from PIL import Image
    from torchvision import transforms

    image = Image.open(image_path).convert("RGB")
    transform = transforms.Compose(
        [
            transforms.ToTensor(),
            transforms.Resize((224, 224), antialias=True),
            transforms.Normalize(mean=(0.485, 0.456, 0.406), std=(0.229, 0.224, 0.225)),
        ]
    )
    pixels = transform(image).unsqueeze(0)
    with torch.inference_mode():
        out = model(pixel_values=pixels)
    cls = out.pooler_output[0, :5].tolist()
    patch = out.last_hidden_state[:, model.config.num_register_tokens + 1 :][0, 0, :5].tolist()
    print(f"  CLS   gemessen {[round(x, 6) for x in cls]}")
    print(f"        erwartet {EXPECTED_CLS}")
    print(f"  Patch gemessen {[round(x, 6) for x in patch]}")
    print(f"        erwartet {EXPECTED_PATCH}")
    torch.testing.assert_close(torch.tensor(cls), torch.tensor(EXPECTED_CLS), atol=1e-3, rtol=1e-3)
    torch.testing.assert_close(torch.tensor(patch), torch.tensor(EXPECTED_PATCH), atol=1e-3, rtol=1e-3)
    print("  Bildtest OK: das umgewandelte Modell liefert Metas Referenzwerte.")


def cmd_umwandeln(a: argparse.Namespace) -> int:
    hf_home, t2_weights = env_path("HF_HOME"), env_path("T2_WEIGHTS")
    mod = load_run_module(a.conjure_pfad)
    pins = {v[2]: v[3] for v in dino_entries(mod).values()}

    import torch
    import transformers
    from transformers import DINOv3ViTConfig, DINOv3ViTModel

    if a.pth:
        pth = a.pth.expanduser().resolve()
        if not pth.is_file():
            stop(f"{pth} nicht gefunden. Die Datei heißt {META_FILE_HINT} und kommt über den Link aus Metas E-Mail.")
        m = META_FILE_RE.match(pth.name)
        if not m:
            stop(f"Dateiname {pth.name} passt nicht. Gebraucht wird genau {META_FILE_HINT} (ViT-L/16, LVD-1689M).")
        print(f"Prüfe {pth.name} …")
        src_sha = sha256(pth)
        if not src_sha.startswith(m.group(1)):
            stop(f"SHA-256 von {pth.name} beginnt mit {src_sha[:8]}, nicht mit {m.group(1)}: Download unvollständig oder kaputt.")
        print(f"  SHA-256 {src_sha} (Anfang passt zum Dateinamen)")
        original = torch.load(str(pth), map_location="cpu", mmap=True, weights_only=True)
        if isinstance(original, dict) and "model" in original and isinstance(original["model"], dict):
            original = original["model"]
        original = dict(original)
        src_name, quelle = pth.name, f"Meta-Download ({META_FORM_URL})"
    else:
        original, src_name, src_sha = load_timm(torch)
        quelle = f"Hugging Face {TIMM_REPO} (frei, DINOv3 License)"

    print(f"Wandle um (torch {torch.__version__}, transformers {transformers.__version__}) …")
    config = DINOv3ViTConfig(
        patch_size=16,
        hidden_size=1024,
        intermediate_size=4096,
        num_hidden_layers=24,
        num_attention_heads=16,
        num_register_tokens=4,
        use_gated_mlp=False,
        hidden_act="gelu",
    )
    model = DINOv3ViTModel(config).eval()
    model.load_state_dict(convert_state_dict(original, torch), strict=True)
    print("  Alle Gewichte passen (strict).")

    with tempfile.TemporaryDirectory(prefix="dinov3-") as tmp:
        tmp_dir = Path(tmp)
        if a.ohne_bildtest:
            print("WARNUNG: Bildtest übersprungen (--ohne-bildtest).")
        else:
            img = a.bild.expanduser() if a.bild else tmp_dir / "test.jpg"
            if not a.bild:
                print(f"Lade Testbild {TEST_IMAGE_URL} …")
                download(TEST_IMAGE_URL, img)
            forward_check(model, torch, img)

        out_dir = tmp_dir / "hf"
        model.save_pretrained(out_dir, safe_serialization=True)
        lic = tmp_dir / "LICENSE.md"
        if a.lizenz:
            shutil.copyfile(a.lizenz.expanduser(), lic)
        else:
            print(f"Lade Metas Lizenztext {LICENSE_URL} …")
            download(LICENSE_URL, lic)
        files = {"config.json": out_dir / "config.json", "model.safetensors": out_dir / "model.safetensors", "LICENSE.md": lic}
        for name, p in files.items():
            if not p.is_file():
                stop(f"save_pretrained hat {name} nicht geschrieben.")

        snap = snapshot_dir(hf_home, mod.DINO_REPO, mod.DINO_REV)
        snap.mkdir(parents=True, exist_ok=True)
        result: dict[str, dict[str, Any]] = {}
        for name, p in files.items():
            dst = snap / name
            if dst.is_symlink() or dst.exists():
                dst.unlink()
            shutil.copyfile(p, dst)
            digest = sha256(dst)
            result[name] = {"sha256": digest, "gepinnt": pins[name], "gleich": digest == pins[name], "bytes": dst.stat().st_size}

    if not result["LICENSE.md"]["gleich"]:
        stop("LICENSE.md ist nicht Metas DINOv3-Lizenz in der von conjure3d gepinnten Fassung.")

    manifest = {
        "quelle": quelle,
        "datei": src_name,
        "dateiSha256": src_sha,
        "repo": mod.DINO_REPO,
        "dinoRev": mod.DINO_REV,
        "dinoDir": mod.DINO_DIR,
        "transformers": transformers.__version__,
        "torch": torch.__version__,
        "bildtest": not a.ohne_bildtest,
        "dateien": result,
    }
    t2_weights.mkdir(parents=True, exist_ok=True)
    (t2_weights / MANIFEST_NAME).write_text(json.dumps(manifest, indent=1, ensure_ascii=False) + "\n", encoding="utf-8")

    print(f"\nAbgelegt in {snap}")
    for name, r in result.items():
        status = "byte-gleich mit dem HF-Stand" if r["gleich"] else "eigene Prüfsumme (wird in dinov3-lokal.json festgehalten)"
        print(f"  {name:18s} {r['sha256'][:16]}… {status}")
    print(f"Prüfsummen: {t2_weights / MANIFEST_NAME}")
    print("Nächster Schritt: dinov3_lokal.py gewichte")
    return 0


# ---------------------------------------------------------------------------------------------- lauf


def load_local_manifest(t2_weights: Path, mod: ModuleType) -> dict[str, Any]:
    path = t2_weights / MANIFEST_NAME
    if not path.is_file():
        stop(f"{path} fehlt. Zuerst 'dinov3_lokal.py umwandeln' ausführen.")
    data = json.loads(path.read_text(encoding="utf-8"))
    if data.get("dinoRev") != mod.DINO_REV or data.get("dinoDir") != mod.DINO_DIR:
        stop(f"{path} wurde für DINOv3-Stand {data.get('dinoRev')} erstellt, conjure3d erwartet {mod.DINO_REV}. 'umwandeln' neu ausführen.")
    return data


def apply_local_hashes(mod: ModuleType, data: dict[str, Any]) -> list[str]:
    """Setzt in run.py's WEIGHT_FILES nur für die DINOv3-Dateien die lokalen Prüfsummen ein."""
    changed: list[str] = []
    for rel, (repo, rev, name, pinned) in dino_entries(mod).items():
        local = data["dateien"][name]["sha256"]
        if not re.fullmatch(r"[0-9a-f]{64}", local):
            stop(f"Ungültige Prüfsumme für {name} in {MANIFEST_NAME}.")
        if name == "LICENSE.md" and local != pinned:
            stop("LICENSE.md weicht von Metas gepinnter Lizenz ab.")
        if local != pinned:
            mod.WEIGHT_FILES[rel] = (repo, rev, name, local)
            changed.append(name)
    return changed


def run_conjure(conjure_dir: Path, run_args: list[str]) -> int:
    mod = load_run_module(conjure_dir)
    data = load_local_manifest(env_path("T2_WEIGHTS"), mod)
    changed = apply_local_hashes(mod, data)
    note = ", ".join(changed) if changed else "keine (byte-gleich mit dem HF-Stand)"
    print(f"DINOv3 lokal ({data.get('datei')}); lokale Prüfsummen für: {note}", flush=True)
    sys.argv = [str(Path(mod.__file__)), *run_args]
    os.chdir(str(conjure_dir.expanduser().resolve()))
    ret = mod.main()
    return ret if isinstance(ret, int) else 0


def cmd_lauf(a: argparse.Namespace) -> int:
    args = list(a.run_args)
    if args and args[0] == "--":
        args = args[1:]
    return run_conjure(a.conjure_pfad, args)


# ------------------------------------------------------------------------------------------- gewichte


def read_setup_pin(setup_sh: Path, name: str) -> str:
    m = re.search(rf"^{name}=([0-9a-f]{{40,64}})\b", setup_sh.read_text(encoding="utf-8"), re.M)
    if not m:
        stop(f"{name} nicht in {setup_sh} gefunden – conjure3d hat sich geändert.")
    return m.group(1)


def cmd_gewichte(a: argparse.Namespace) -> int:
    conjure_dir = a.conjure_pfad.expanduser().resolve()
    hf_home, t2_weights = env_path("HF_HOME"), env_path("T2_WEIGHTS")
    mod = load_run_module(conjure_dir)
    load_local_manifest(t2_weights, mod)
    rmbg = hf_home / "hub" / "models--briaai--RMBG-2.0"
    if rmbg.exists():
        stop(f"briaai/RMBG-2.0 (CC-BY-NC) liegt in {hf_home}")
    hf = Path(sys.executable).parent / "hf"
    if not hf.exists():
        stop(f"{hf} fehlt – bitte mit $T2_VENV/bin/python starten.")
    setup_sh = conjure_dir / "trellis2" / "setup.sh"
    birefnet_rev = read_setup_pin(setup_sh, "BIREFNET_REV")
    birefnet_sha = read_setup_pin(setup_sh, "BIREFNET_SHA256")

    # wie setup.sh weights, nur ohne den DINOv3-Download (der kommt aus 'umwandeln')
    # Je Muster ein eigener Aufruf: manche Versionen der hf-CLI behalten bei mehrfachem --include nur das letzte
    # Muster (dann fehlten pipeline.json, README.md und die Decoder).
    steps = [
        [str(hf), "download", "microsoft/TRELLIS.2-4B", "--revision", mod.HF_REV, "--include", pattern]
        for pattern in ("pipeline.json", "README.md", "ckpts/*_dec_*", "ckpts/*_flow_*")
    ] + [
        [str(hf), "download", "microsoft/TRELLIS-image-large", "ckpts/ss_dec_conv3d_16l8_fp16.json",
         "ckpts/ss_dec_conv3d_16l8_fp16.safetensors", "README.md", "--revision", mod.TIL_REV],
    ]
    for cmd in steps:
        print("$ " + " ".join(cmd[1:]) + " …", flush=True)
        subprocess.run(cmd, check=True)

    snap = snapshot_dir(hf_home, "microsoft/TRELLIS.2-4B", mod.HF_REV)
    if not (snap / "pipeline.json").is_file():
        stop(f"{snap / 'pipeline.json'} fehlt nach dem Download – HF_HOME prüfen ('source config.env' im conjure3d-Ordner).")

    ret = run_conjure(conjure_dir, ["--install-weights", "--weights", str(t2_weights)])
    if ret:
        return ret

    subprocess.run([str(hf), "download", "ZhengPeng7/BiRefNet", "model.safetensors", "README.md", "--revision", birefnet_rev], check=True)
    bw = snapshot_dir(hf_home, "ZhengPeng7/BiRefNet", birefnet_rev) / "model.safetensors"
    if sha256(Path(os.path.realpath(bw))) != birefnet_sha:
        stop(f"{bw} ist nicht der gepinnte BiRefNet-Stand (sha256 {birefnet_sha})")
    if rmbg.exists():
        stop(f"briaai/RMBG-2.0 (CC-BY-NC) liegt in {hf_home}")
    print(f"BiRefNet: ZhengPeng7/BiRefNet@{birefnet_rev} sha256 {birefnet_sha}; RMBG-2.0 nicht vorhanden")
    print("\nAlle Gewichte bereit. Prüfen mit: python3 -I tools/preflight.py (es sollte keine FAIL-Zeile mehr geben)")
    return 0


def build_parser() -> argparse.ArgumentParser:
    p = argparse.ArgumentParser(description="DINOv3 ohne Freigabe für conjure3d (TRELLIS.2) bereitstellen")
    p.add_argument("--conjure-pfad", type=Path, default=Path.home() / "ki-3d" / "conjure3d", help="Ordner von memgrafter/conjure3d")
    sub = p.add_subparsers(dest="befehl", required=True)

    u = sub.add_parser("umwandeln", help="DINOv3 holen (timm-Kopie oder Meta-.pth), umwandeln, testen und ablegen")
    u.add_argument("--pth", type=Path, default=None, help=f"Pfad zu {META_FILE_HINT} aus Metas E-Mail (ohne: freie timm-Kopie von Hugging Face)")
    u.add_argument("--bild", type=Path, default=None, help="Testbild (sonst COCO 000000039769.jpg laden)")
    u.add_argument("--lizenz", type=Path, default=None, help="LICENSE.md aus dem dinov3-Repo (sonst von GitHub laden)")
    u.add_argument("--ohne-bildtest", action="store_true", help="Bildtest überspringen (nicht empfohlen)")
    u.set_defaults(func=cmd_umwandeln)

    g = sub.add_parser("gewichte", help="Übrige Gewichte laden und lokale Kopie anlegen (statt setup.sh weights)")
    g.set_defaults(func=cmd_gewichte)

    l_ = sub.add_parser("lauf", help="conjure3d run.py mit lokalem DINOv3 starten: lauf -- <run.py-Argumente>")
    l_.set_defaults(func=cmd_lauf)
    return p


def main() -> int:
    argv = sys.argv[1:]
    # alles nach 'lauf' (ein führendes '--' optional) geht unverändert an run.py
    if "lauf" in argv:
        i = argv.index("lauf")
        a = build_parser().parse_args(argv[: i + 1])
        a.run_args = argv[i + 1 :]
    else:
        a = build_parser().parse_args(argv)
    return a.func(a)


if __name__ == "__main__":
    raise SystemExit(main())
