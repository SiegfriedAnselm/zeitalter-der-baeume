#!/usr/bin/env python3
"""
Lokale KI-Pipeline für Zeitalter der Bäume (Windows-PC / WSL2 mit RTX 3090, 24 GB VRAM).

Liest `scripts/ki-modelle/gebaeude.json`, erzeugt je Gebäude mehrere Bild-Vorschläge
mit einem rechtssicheren lokalen Bild-Modell (Standard: Tongyi-MAI/Z-Image-Turbo, Apache 2.0)
und wandelt den ausgewählten Favoriten in ein texturiertes PBR-.glb-Modell um:

- `--engine trellis2` (Standard, Weg A): Übergibt die Bilder per Unterprozess an das
  kommerz-saubere `memgrafter/conjure3d` (`trellis2/run.py`, MIT). Dieses führt
  gepinntes BiRefNet (MIT) + TRELLIS.2 (MIT) + uvrast (MIT) + trianglebvh (MIT) aus und
  verhindert automatisch nvdiffrast, nvdiffrec, cubvh und briaai/RMBG-2.0.
- `--engine spar3d` (Weg B, nativ Windows): Stellt mit BiRefNet (MIT) frei und übergibt
  an Stability AI SPAR3D (`run.py`, Community License < 1 Mio. USD nach Registrierung).

Beispiele:
  python erzeugen.py --test
  python erzeugen.py --nur campfire,bloomery,bakery --modus bilder --varianten 3
  python erzeugen.py --nur campfire,bloomery,bakery --modus 3d --engine trellis2 --profil clean
  python erzeugen.py --nur campfire,bloomery,bakery --modus 3d --engine spar3d
  python erzeugen.py --epoche 1-4 --bauart fest --modus bilder --varianten 3
"""

from __future__ import annotations

import argparse
import gc
import json
import os
import shutil
import subprocess
import sys
import time
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

SCRIPT_DIR = Path(__file__).resolve().parent
DEFAULT_LIST_PATH = SCRIPT_DIR / "gebaeude.json"

IMAGE_MODELS: dict[str, dict[str, Any]] = {
    "z-image-turbo": {
        "repo": "Tongyi-MAI/Z-Image-Turbo",
        "license": "Apache-2.0 (EU + kommerziell frei, kein Konto)",
        "steps": 9,
        "guidance": 0.0,
        "offload": False,
    },
    "flux2-klein": {
        "repo": "black-forest-labs/FLUX.2-klein-4B",
        "license": "Apache-2.0 (nur 4B-Variante, EU + kommerziell frei, kein Konto)",
        "steps": 6,
        "guidance": 1.0,
        "offload": False,
    },
    "flux1-schnell": {
        "repo": "black-forest-labs/FLUX.1-schnell",
        "license": "Apache-2.0 (EU + kommerziell frei, HF-Login nötig)",
        "steps": 4,
        "guidance": 0.0,
        "offload": True,
    },
    "sdxl": {
        "repo": "stabilityai/stable-diffusion-xl-base-1.0",
        "license": "CreativeML Open RAIL++-M (EU + kommerziell erlaubt, kein Konto)",
        "steps": 28,
        "guidance": 6.5,
        "offload": False,
    },
}

ENGINE_LICENSES: dict[str, str] = {
    "trellis2": (
        "memgrafter/conjure3d (MIT) + Microsoft TRELLIS.2-4B (MIT) + BiRefNet (MIT) + "
        "uvrast (MIT) + trianglebvh (MIT) + Meta DINOv3 (Spiele erlaubt); "
        "ohne nvdiffrast, nvdiffrec, cubvh, RMBG-2.0"
    ),
    "spar3d": (
        "Stability AI SPAR3D (Community License, kostenlos bis 1 Mio. USD Jahresumsatz nach "
        "kostenloser Registrierung bei Stability AI, EU erlaubt; Credits: 'Powered by Stability AI') + "
        "BiRefNet (MIT)"
    ),
}


def parse_epochs(spec: str | None) -> set[int] | None:
    if not spec:
        return None
    result: set[int] = set()
    for part in spec.split(","):
        part = part.strip()
        if not part:
            continue
        if "-" in part:
            a_str, b_str = part.split("-", 1)
            for n in range(int(a_str), int(b_str) + 1):
                result.add(n)
        else:
            result.add(int(part))
    return result


def load_buildings(list_path: Path) -> dict[str, Any]:
    if not list_path.exists():
        raise FileNotFoundError(
            f"Gebäudeliste nicht gefunden: {list_path}\n"
            "Erzeuge sie auf dem Mac mit: npx tsx scripts/ki-modelle/liste.ts"
        )
    with list_path.open("r", encoding="utf-8") as f:
        return json.load(f)


def filter_buildings(data: dict[str, Any], args: argparse.Namespace) -> list[dict[str, Any]]:
    entries: list[dict[str, Any]] = list(data.get("gebaeude", []))
    only_set = {x.strip().lower() for x in args.nur.split(",") if x.strip()} if args.nur else None
    epochs = parse_epochs(args.epoche)
    chains = {x.strip().lower() for x in args.kette.split(",") if x.strip()} if args.kette else None
    cats = {x.strip().lower() for x in args.kategorie.split(",") if x.strip()} if args.kategorie else None

    skip_set = {x.strip().lower() for x in args.ohne.split(",") if x.strip()} if getattr(args, "ohne", None) else set()

    selected: list[dict[str, Any]] = []
    for entry in entries:
        if skip_set and str(entry["id"]).lower() in skip_set:
            continue
        if only_set is not None:
            keys = {
                str(entry["id"]).lower(),
                str(entry["name"]).lower(),
                *(str(p).lower() for p in entry.get("plaetze", [])),
            }
            if not (keys & only_set):
                continue
        if epochs is not None and int(entry["epoche"]) not in epochs:
            continue
        if chains is not None and str(entry.get("ketteId", "")).lower() not in chains:
            continue
        if cats is not None and str(entry.get("kategorie", "")).lower() not in cats:
            continue
        if args.status and str(entry.get("status", "")).lower() != args.status.lower():
            continue
        if args.bauart and str(entry.get("bauart", "fest")).lower() != args.bauart.lower():
            continue
        selected.append(entry)

    if args.mit_stufen:
        expanded: list[dict[str, Any]] = []
        for entry in selected:
            stufen = entry.get("stufen")
            if stufen:
                for st in stufen:
                    clone = dict(entry)
                    clone["id"] = f"{entry['id']}{st['dateiSuffix']}"
                    clone["basisId"] = entry["id"]
                    clone["name"] = f"{entry['name']} (Stufe {st['stufe']})"
                    clone["prompt"] = st["prompt"]
                    expanded.append(clone)
            else:
                expanded.append(entry)
        selected = expanded

    return selected


def cleanup_vram() -> None:
    gc.collect()
    try:
        import torch

        if torch.cuda.is_available():
            torch.cuda.empty_cache()
            torch.cuda.ipc_collect()
    except ImportError:
        pass


def load_conjure_env(conjure_path: Path) -> dict[str, str]:
    """Liest config.env aus dem conjure3d-Ordner über bash (falls vorhanden) in ein Env-Dict."""
    env = dict(os.environ)
    cfg = conjure_path / "config.env"
    if not cfg.exists() or os.name == "nt":
        return env
    proc = subprocess.run(
        ["bash", "-c", f'set -a && source "{cfg}" && env -0'],
        capture_output=True,
        check=True,
    )
    loaded: dict[str, str] = {}
    for entry in proc.stdout.split(b"\x00"):
        if b"=" in entry:
            k, v = entry.split(b"=", 1)
            loaded[k.decode("utf-8", errors="replace")] = v.decode("utf-8", errors="replace")
    return loaded


def check_environment(args: argparse.Namespace) -> None:
    print("=== Umgebungs- und Lizenz-Prüfung ===")
    print(f"Python:        {sys.version.split()[0]}")
    print(f"Bild-Modell:   {args.bild_modell} → {IMAGE_MODELS[args.bild_modell]['repo']}")
    print(f"               Lizenz: {IMAGE_MODELS[args.bild_modell]['license']}")
    print(f"3D-Engine:     {args.engine} → {ENGINE_LICENSES[args.engine]}")

    try:
        import torch

        cuda_ok = torch.cuda.is_available()
        if cuda_ok:
            name = torch.cuda.get_device_name(0)
            vram_gb = torch.cuda.get_device_properties(0).total_memory / (1024**3)
            print(f"CUDA verfügbar: True ({name}, {vram_gb:.1f} GB VRAM)")
        else:
            print("CUDA verfügbar: False (WARNUNG: keine NVIDIA-GPU erkannt!)")
    except ImportError:
        print("PyTorch:       nicht installiert (ok auf dem Mac; auf dem PC laut docs/KI-MODELLE.md installieren)")

    if args.engine == "trellis2":
        conjure_dir = args.conjure_pfad.expanduser()
        run_py = conjure_dir / "trellis2" / "run.py"
        cfg_env = conjure_dir / "config.env"
        if run_py.exists():
            print(f"conjure3d:     gefunden ({run_py})")
            if cfg_env.exists():
                env = load_conjure_env(conjure_dir)
                t2_venv = Path(env.get("T2_VENV", ""))
                t2_py = t2_venv / "bin" / "python"
                if t2_py.exists():
                    print(f"T2_VENV:       gefunden ({t2_py})")
                else:
                    print(f"T2_VENV:       fehlt noch ({t2_py}) – 'setsid -w bash trellis2/setup.sh env' ausführen")
                t2_weights = env.get("T2_WEIGHTS", "")
                if t2_weights and (Path(t2_weights).expanduser() / "dinov3-lokal.json").is_file():
                    print("DINOv3:        lokale Kopie (dinov3-lokal.json)")
                else:
                    print("DINOv3:        über Hugging Face (setup.sh weights) oder Metas Download (dinov3_lokal.py), siehe docs/KI-MODELLE.md A6")
            else:
                print(f"config.env:    fehlt noch in {conjure_dir} – 'cp config.example.env config.env' ausführen")
        else:
            print(
                f"conjure3d:     nicht gefunden unter {conjure_dir} "
                "(ok auf dem Mac; auf dem PC in WSL2 laut docs/KI-MODELLE.md Weg A installieren)"
            )
    else:
        run_py = args.spar3d_pfad.expanduser() / "run.py"
        if run_py.exists():
            print(f"SPAR3D:        gefunden ({run_py})")
        else:
            print(
                f"SPAR3D:        nicht gefunden unter {run_py} "
                "(ok auf dem Mac; auf dem PC laut docs/KI-MODELLE.md Weg B installieren)"
            )


def make_contact_sheet(image_paths: list[Path], out_path: Path) -> None:
    from PIL import Image, ImageDraw

    if not image_paths:
        return
    thumb = 512
    pad = 16
    label_h = 36
    cols = min(3, len(image_paths))
    rows = (len(image_paths) + cols - 1) // cols
    sheet = Image.new(
        "RGB",
        (cols * thumb + (cols + 1) * pad, rows * (thumb + label_h) + (rows + 1) * pad),
        (240, 240, 240),
    )
    draw = ImageDraw.Draw(sheet)

    for idx, img_path in enumerate(image_paths):
        r, c = divmod(idx, cols)
        x = pad + c * (thumb + pad)
        y = pad + r * (thumb + label_h + pad)
        with Image.open(img_path) as im:
            im_resized = im.convert("RGB").resize((thumb, thumb), Image.Resampling.LANCZOS)
            sheet.paste(im_resized, (x, y))
        draw.rectangle([x, y + thumb, x + thumb, y + thumb + label_h], fill=(35, 35, 35))
        draw.text((x + 12, y + thumb + 10), img_path.stem, fill=(255, 255, 255))

    sheet.save(out_path)


def generate_images(
    items: list[dict[str, Any]],
    out_dir: Path,
    model_key: str,
    variants: int,
    seed: int,
    negative_prompt: str,
    overwrite: bool,
) -> None:
    import torch

    cfg = IMAGE_MODELS[model_key]
    repo = cfg["repo"]
    bilder_root = out_dir / "bilder"
    bilder_root.mkdir(parents=True, exist_ok=True)

    todo: list[tuple[dict[str, Any], list[int]]] = []
    for item in items:
        item_dir = bilder_root / item["id"]
        missing = [
            v for v in range(1, variants + 1) if overwrite or not (item_dir / f"v{v}.png").exists()
        ]
        if missing:
            todo.append((item, missing))

    if not todo:
        print(f"Alle Vorlagenbilder für {len(items)} Gebäude sind bereits vorhanden (übersprungen).")
        return

    print(f"\n=== Schritt 1: Bilder erzeugen mit {repo} ({len(todo)} Gebäude) ===")
    dtype = torch.bfloat16 if torch.cuda.is_available() and torch.cuda.is_bf16_supported() else torch.float16

    if model_key == "z-image-turbo":
        from diffusers import ZImagePipeline

        pipe = ZImagePipeline.from_pretrained(repo, torch_dtype=dtype)
    elif model_key == "flux2-klein":
        from diffusers import Flux2KleinPipeline

        pipe = Flux2KleinPipeline.from_pretrained(repo, torch_dtype=dtype)
    elif model_key == "flux1-schnell":
        from diffusers import FluxPipeline

        pipe = FluxPipeline.from_pretrained(repo, torch_dtype=dtype)
    else:
        from diffusers import StableDiffusionXLPipeline

        pipe = StableDiffusionXLPipeline.from_pretrained(repo, torch_dtype=dtype, use_safetensors=True)

    if cfg["offload"]:
        pipe.enable_model_cpu_offload()
    else:
        pipe.to("cuda")

    for idx, (item, missing_variants) in enumerate(todo, start=1):
        item_dir = bilder_root / item["id"]
        item_dir.mkdir(parents=True, exist_ok=True)
        print(f"[{idx}/{len(todo)}] {item['id']} ({item['name']}, E{item['epoche']}): Varianten {missing_variants}")

        for v in missing_variants:
            t0 = time.time()
            cur_seed = seed + (v - 1) * 101 + (abs(hash(item["id"])) % 1000)
            gen = torch.Generator(device="cuda").manual_seed(cur_seed)
            kwargs: dict[str, Any] = {
                "prompt": item["prompt"],
                "height": 1024,
                "width": 1024,
                "num_inference_steps": cfg["steps"],
                "guidance_scale": cfg["guidance"],
                "generator": gen,
            }
            if model_key == "sdxl":
                kwargs["negative_prompt"] = negative_prompt

            img = pipe(**kwargs).images[0]
            img_path = item_dir / f"v{v}.png"
            img.save(img_path)
            print(f"    → {img_path.name} fertig in {time.time() - t0:.1f}s (Seed {cur_seed})")

        all_imgs = sorted(item_dir.glob("v*.png"))
        make_contact_sheet(all_imgs, item_dir / "auswahl.png")

    del pipe
    cleanup_vram()


def pick_source_image(out_dir: Path, item_id: str) -> Path:
    item_dir = out_dir / "bilder" / item_id
    fav = item_dir / "favorit.png"
    if fav.exists():
        return fav
    v1 = item_dir / "v1.png"
    if v1.exists():
        return v1
    candidates = sorted(item_dir.glob("*.png"))
    candidates = [c for c in candidates if c.name != "auswahl.png"]
    if candidates:
        return candidates[0]
    raise FileNotFoundError(
        f"Kein Vorlagenbild für '{item_id}' in {item_dir} gefunden. "
        f"Starte zuerst mit --modus bilder --nur {item_id}"
    )


def remove_backgrounds_birefnet(
    items: list[dict[str, Any]],
    out_dir: Path,
    overwrite: bool,
) -> dict[str, Path]:
    """Stellt Vorlagenbilder für Weg B (SPAR3D) lizenzsauber mit ZhengPeng7/BiRefNet (MIT) frei."""
    cut_root = out_dir / "freigestellt"
    cut_root.mkdir(parents=True, exist_ok=True)

    result_paths: dict[str, Path] = {}
    todo: list[tuple[str, Path, Path]] = []

    for item in items:
        item_id = item["id"]
        src = pick_source_image(out_dir, item_id)
        dst = cut_root / f"{item_id}.png"
        result_paths[item_id] = dst
        if overwrite or not dst.exists() or src.stat().st_mtime > dst.stat().st_mtime:
            todo.append((item_id, src, dst))

    if not todo:
        print(f"Alle {len(items)} freigestellten Bilder sind aktuell (übersprungen).")
        return result_paths

    print(f"\n=== Schritt 2a: Hintergrund entfernen mit ZhengPeng7/BiRefNet (MIT) ({len(todo)} Bilder) ===")
    import torch
    from PIL import Image
    from torchvision import transforms
    from transformers import AutoModelForImageSegmentation

    model = AutoModelForImageSegmentation.from_pretrained("ZhengPeng7/BiRefNet", trust_remote_code=True)
    model.to("cuda").eval()

    transform = transforms.Compose(
        [
            transforms.Resize((1024, 1024)),
            transforms.ToTensor(),
            transforms.Normalize([0.485, 0.456, 0.406], [0.229, 0.224, 0.225]),
        ]
    )

    for idx, (item_id, src, dst) in enumerate(todo, start=1):
        t0 = time.time()
        orig = Image.open(src).convert("RGB")
        inp = transform(orig).unsqueeze(0).to("cuda")
        with torch.no_grad():
            preds = model(inp)[-1].sigmoid().cpu()
        mask = transforms.ToPILImage()(preds[0].squeeze()).resize(orig.size, Image.Resampling.LANCZOS)
        rgba = orig.convert("RGBA")
        rgba.putalpha(mask)
        rgba.save(dst)
        print(f"[{idx}/{len(todo)}] {item_id}: {src.name} → {dst.name} ({time.time() - t0:.1f}s)")

    del model
    cleanup_vram()
    return result_paths


def failure_reason(item_out: Path) -> str:
    """Liest aus dem conjure3d-Ausgabeordner eines Gebäudes, warum keine raw.glb entstanden ist."""
    if (item_out / "cutout-error.json").exists():
        return "Freistellen fehlgeschlagen (Hintergrund ließ sich nicht entfernen)"
    for oom_file in sorted(item_out.glob("oom-*.json")):
        try:
            info = json.loads(oom_file.read_text(encoding="utf-8"))
        except (OSError, ValueError):
            info = {}
        schritt = ", ".join(str(f.get("stage")) for f in info.get("stage_failures", []) if f.get("stage")) or "?"
        art = "beim GLB-Export" if oom_file.stem == "oom-glb" else f"bei {oom_file.stem[4:]}"
        return f"zu wenig Grafikspeicher {art} (Schritt {schritt})"
    if (item_out / "cut.png").exists():
        return "Absturz während der 3D-Erzeugung (kein Fehlerbericht)"
    return "nicht erreicht (Lauf vorher abgebrochen)"


def generate_3d_conjure3d(
    items: list[dict[str, Any]],
    out_dir: Path,
    conjure_path: Path,
    profil: str,
    seed: int,
    chunk_norm: int,
    overwrite: bool,
    manifest: dict[str, Any],
    nachversuche: bool = True,
    dreiecke: int = 0,
) -> None:
    """
    Übergibt ausgewählte Vorlagenbilder per Unterprozess an memgrafter/conjure3d (trellis2/run.py).
    conjure3d führt selbst gepinntes BiRefNet (MIT) + TRELLIS.2 (MIT) + uvrast (MIT) + trianglebvh (MIT)
    in einem warmen Prozess aus und erzwingt, dass nvdiffrast, nvdiffrec, cubvh und RMBG-2.0 fehlen.
    """
    models_root = out_dir / "modelle"
    cut_root = out_dir / "freigestellt"
    models_root.mkdir(parents=True, exist_ok=True)
    cut_root.mkdir(parents=True, exist_ok=True)

    todo = [it for it in items if overwrite or not (models_root / f"{it['id']}.glb").exists()]
    if not todo:
        print(f"Alle {len(items)} .glb-Modelle sind bereits vorhanden (übersprungen).")
        return

    conjure_dir = conjure_path.expanduser().resolve()
    run_py = conjure_dir / "trellis2" / "run.py"
    if not run_py.exists():
        raise FileNotFoundError(
            f"conjure3d trellis2/run.py nicht gefunden unter {run_py}.\n"
            "Installiere memgrafter/conjure3d unter WSL2 laut docs/KI-MODELLE.md (Weg A) "
            "und gib ggf. den Pfad mit --conjure-pfad an."
        )

    env = load_conjure_env(conjure_dir)
    t2_venv = env.get("T2_VENV", "")
    t2_python = Path(t2_venv) / "bin" / "python" if t2_venv else Path("")
    if not t2_python.exists():
        raise FileNotFoundError(
            f"conjure3d Python-Umgebung (T2_VENV) nicht gefunden unter '{t2_python}'.\n"
            "Prüfe config.env in conjure3d und führe 'setsid -w bash trellis2/setup.sh all' aus."
        )

    gold_root = (out_dir / "bilder").resolve()
    tmp_dir = (out_dir / "_conjure_tmp").resolve()
    conjure_out = tmp_dir / "out"
    tmp_dir.mkdir(parents=True, exist_ok=True)
    conjure_out.mkdir(parents=True, exist_ok=True)

    def collect(items_to_check: list[dict[str, Any]], dauer_s: float | None, stufe: dict[str, Any] | None = None) -> list[str]:
        """Übernimmt fertige raw.glb aus dem conjure3d-Ausgabeordner nach modelle/; gibt die fehlenden IDs zurück."""
        fehlend: list[str] = []
        for item in items_to_check:
            item_id = item["id"]
            item_out = conjure_out / item_id
            raw_glb = item_out / "raw.glb"
            if not raw_glb.exists():
                fehlend.append(item_id)
                continue
            dst_glb = models_root / f"{item_id}.glb"
            shutil.copy2(raw_glb, dst_glb)
            cut_png = item_out / "cut.png"
            if cut_png.exists():
                shutil.copy2(cut_png, cut_root / f"{item_id}.png")
            size_mb = dst_glb.stat().st_size / (1024 * 1024)
            print(f"  → {dst_glb.name} übernommen ({size_mb:.2f} MB)")
            try:
                vorlage = pick_source_image(out_dir, item_id).name
            except FileNotFoundError:
                vorlage = "?"
            manifest["modelle"][item_id] = {
                "name": item["name"],
                "epoche": item["epoche"],
                "engine": "trellis2 (conjure3d)",
                "profil": stufe["profil"] if stufe else profil,
                **({"pipeline": stufe["pipeline"]} if stufe and stufe.get("pipeline") else {}),
                **({"variante": stufe["name"]} if stufe and stufe.get("spar") else {}),
                "seed": seed,
                **({"dreiecke": dreiecke} if dreiecke > 0 else {}),
                "lizenz": ENGINE_LICENSES["trellis2"],
                "vorlage": vorlage,
                "erzeugtAm": datetime.now(timezone.utc).isoformat(),
                **({"batchDauerSek": round(dauer_s, 1)} if dauer_s is not None else {}),
            }
            save_manifest(models_root / "manifest.json", manifest)
        return fehlend

    if overwrite:
        # alte Zwischenergebnisse der neu zu erzeugenden Gebäude entfernen, damit sie wirklich neu entstehen
        # alte .glb nach modelle/_alt/ schieben (nicht löschen): sonst gilt ein Gebäude, dessen Neuerzeugung
        # scheitert, wegen der alten Datei als fertig und bekommt keinen Nachversuch
        alt_root = models_root / "_alt"
        for item in todo:
            shutil.rmtree(conjure_out / item["id"], ignore_errors=True)
            alt_glb = models_root / f"{item['id']}.glb"
            if alt_glb.exists():
                alt_root.mkdir(parents=True, exist_ok=True)
                shutil.move(str(alt_glb), str(alt_root / alt_glb.name))
            manifest["modelle"].pop(item["id"], None)  # alter Eintrag würde in der Zusammenfassung mitzählen
    nachholen: list[dict[str, Any]] = []
    if not overwrite:
        # Fertige Modelle aus einem abgebrochenen Lauf zuerst übernehmen und nicht neu rechnen
        vorher = [it for it in todo if (conjure_out / it["id"] / "raw.glb").exists()]
        if vorher:
            print(f"Übernehme {len(vorher)} fertige Modelle aus einem früheren Lauf ({conjure_out}):")
            collect(vorher, None)
            todo = [it for it in todo if not (models_root / f"{it['id']}.glb").exists()]
        # Gebäude, an denen die Grafikkarte schon einmal gescheitert ist (oom-*.json), nicht im großen Lauf
        # wiederholen – sie können den ganzen Lauf abstürzen lassen. Sie kommen gleich in die Einzel-Nachversuche.
        nachholen = [it for it in todo if any((conjure_out / it["id"]).glob("oom-*.json"))]
        if nachholen:
            print("Nicht im großen Lauf, weil schon einmal zu wenig Grafikspeicher (OOM): "
                  + ", ".join(it["id"] for it in nachholen)
                  + (" – sie werden danach einzeln nachgeholt." if nachversuche else " – ausgelassen (--ohne-nachversuch)."))
            todo = [it for it in todo if it not in nachholen]

    props_json = tmp_dir / "props.json"

    # Umgebung exakt wie im conjure3d-README / run.py-Header setzen
    env["HF_HUB_OFFLINE"] = "1"
    env["ATTN_BACKEND"] = "xformers"
    env["PYTORCH_CUDA_ALLOC_CONF"] = "expandable_segments:True"
    env["MALLOC_ARENA_MAX"] = "2"

    # DINOv3 aus Metas eigenem Download (dinov3_lokal.py umwandeln): dann läuft run.py über den Lader,
    # der nur die DINOv3-Prüfsummen auf die lokale Umwandlung setzt.
    dino_local = Path(env.get("T2_WEIGHTS", "")).expanduser() / "dinov3-lokal.json" if env.get("T2_WEIGHTS") else None
    if dino_local is not None and dino_local.is_file():
        print(f"DINOv3: lokale Kopie ({dino_local})")
        launcher = [str(SCRIPT_DIR / "dinov3_lokal.py"), "--conjure-pfad", str(conjure_dir), "lauf", "--"]
    else:
        launcher = [str(run_py)]

    def build_cmd(stufe: dict[str, Any]) -> list[str]:
        cmd = [
            str(t2_python),
            "-I",
            *launcher,
            "--job",
            f"{props_json}:{gold_root}:{conjure_out}",
            "--profile",
            stufe["profil"],
            "--seed",
            str(seed),
        ]
        if stufe.get("pipeline"):
            cmd += ["--pipeline-type", stufe["pipeline"]]
        if stufe.get("chunk", 0) > 0:
            cmd += ["--chunk-norm", str(stufe["chunk"])]
        if dreiecke > 0:
            cmd += ["--decimation-target", str(dreiecke)]
        return cmd

    def write_props(liste: list[dict[str, Any]]) -> None:
        props_payload: dict[str, Any] = {"props": {}}
        for item in liste:
            item_id = item["id"]
            src = pick_source_image(out_dir, item_id).resolve()
            props_payload["props"][item_id] = {
                "gold": src.relative_to(gold_root).as_posix(),
                "size_m": float(item.get("groesseMeter", 3.5)),
                "noun": item["name"],
            }
        with props_json.open("w", encoding="utf-8") as f:
            json.dump(props_payload, f, ensure_ascii=False, indent=2)

    haupt = {"name": profil, "profil": profil, "pipeline": None, "chunk": chunk_norm}

    # Nach einem Speicherengpass (OOM) kann PyTorch beim nächsten Gebäude abstürzen. Dann startet das Skript
    # conjure3d selbst neu: fertige Modelle werden übernommen, OOM-Gebäude ausgelassen, der Rest läuft weiter.
    alle = list(todo) + nachholen
    rest_liste = list(todo)
    ret = 0
    for versuch in range(1, 31):
        if not rest_liste:
            break
        write_props(rest_liste)
        print(
            f"\n=== Schritt 2: 3D-Modelle via conjure3d (TRELLIS.2 + BiRefNet + uvrast + trianglebvh, "
            f"Profil '{profil}', {len(rest_liste)} Gebäude{'' if versuch == 1 else f', Neustart {versuch - 1}'}) ==="
        )
        t0 = time.time()
        ret = subprocess.run(build_cmd(haupt), cwd=str(conjure_dir), env=env, check=False).returncode
        total_s = time.time() - t0
        offen = set(collect(rest_liste, total_s))
        if ret == 0 or not offen:
            break
        neu_fertig = len(rest_liste) - len(offen)
        oom_neu = {i for i in offen if any((conjure_out / i).glob("oom-*.json"))}
        rest_liste = [it for it in rest_liste if it["id"] in offen and it["id"] not in oom_neu]
        if not rest_liste:
            break
        if neu_fertig == 0 and not oom_neu:
            print(f"conjure3d ist ohne Fortschritt abgebrochen (Fehlercode {ret}) – kein weiterer Neustart.")
            break
        if oom_neu:
            print(f"Zu wenig Grafikspeicher (OOM), ausgelassen: {', '.join(sorted(oom_neu))}")
        print(f"conjure3d abgebrochen (Fehlercode {ret}), {neu_fertig} neue Modelle übernommen – starte neu …")

    # Einzel-Nachversuche: Jedes fehlende Gebäude bekommt einen eigenen, frischen conjure3d-Prozess. Ein Gebäude,
    # das nur wegen eines vorherigen OOM mitgerissen wurde, klappt so meist schon im ersten Nachversuch. Echte
    # Speicherfresser bekommen danach stufenweise sparsamere Einstellungen (512er-Form, zuletzt Profil draft).
    fehlend_items = [it for it in alle if not (models_root / f"{it['id']}.glb").exists()]
    gruende: dict[str, list[str]] = {}
    if fehlend_items and nachversuche:
        stufen: list[dict[str, Any]] = [
            {"name": f"{profil}, einzeln", "profil": profil, "pipeline": None, "chunk": max(chunk_norm, 1048576)},
        ]
        if profil != "draft":
            stufen.append({"name": f"{profil} mit Form-Auflösung 512", "profil": profil, "pipeline": "512", "chunk": 1048576, "spar": True})
            stufen.append({"name": "draft", "profil": "draft", "pipeline": None, "chunk": 1048576, "spar": True})
        print(f"\n=== Einzel-Nachversuche für {len(fehlend_items)} fehlende Gebäude ===")
        for item in fehlend_items:
            item_id = item["id"]
            gruende[item_id] = [f"{haupt['name']}: {failure_reason(conjure_out / item_id)}"]
            if (conjure_out / item_id / "cutout-error.json").exists():
                continue  # Freistellen klappt mit demselben Bild auch beim nächsten Mal nicht
            for stufe in stufen:
                print(f"--- {item_id}: Versuch '{stufe['name']}' ---")
                shutil.rmtree(conjure_out / item_id, ignore_errors=True)
                write_props([item])
                t0 = time.time()
                ret_n = subprocess.run(build_cmd(stufe), cwd=str(conjure_dir), env=env, check=False).returncode
                if not collect([item], time.time() - t0, stufe):
                    print(f"  {item_id}: geklappt mit '{stufe['name']}'")
                    break
                grund = failure_reason(conjure_out / item_id)
                if ret_n != 0 and grund.startswith("Absturz"):
                    grund += f" (Fehlercode {ret_n})"
                gruende[item_id].append(f"{stufe['name']}: {grund}")
                print(f"  {item_id}: '{stufe['name']}' fehlgeschlagen – {grund}")

    todo = alle
    fehlend = [it["id"] for it in todo if not (models_root / f"{it['id']}.glb").exists()]
    liste = models_root / "fehlend.txt"
    print(f"\n=== Zusammenfassung: {len(todo) - len(fehlend)} von {len(todo)} Modellen erzeugt ===")
    todo_ids = {it["id"] for it in todo}
    ersatz = [i for i, m in manifest["modelle"].items() if i in todo_ids and m.get("variante")]
    if ersatz:
        print("Mit sparsameren Einstellungen erzeugt (gröber, bei Bedarf anderes Favoritenbild wählen):")
        for i in ersatz:
            print(f"  {i}: {manifest['modelle'][i]['variante']}")
    if ret != 0:
        print(f"ACHTUNG: conjure3d ist mit Fehlercode {ret} abgebrochen. Denselben Befehl einfach neu starten –")
        print("fertige Modelle werden übernommen und nicht neu gerechnet.")
    if fehlend:
        zeilen = []
        for i in fehlend:
            g = gruende.get(i) or [failure_reason(conjure_out / i)]
            zeilen.append(f"{i}\t{' | '.join(g)}")
        liste.write_text("\n".join(zeilen) + "\n", encoding="utf-8")
        print(f"OHNE .glb ({len(fehlend)}):")
        for z in zeilen:
            print("  " + z.replace("\t", ": ", 1))
        print(f"Liste mit Gründen gespeichert in: {liste}")
        print("Bei 'Freistellen fehlgeschlagen' oder wenn auch 'draft' zu wenig Speicher hat: anderes Favoritenbild")
        print("(schlichter, weniger Kleinteile) wählen und neu versuchen mit:")
        print(f"  python scripts/ki-modelle/erzeugen.py --nur {','.join(fehlend)} --modus 3d --engine trellis2 "
              f"--profil {profil} --chunk-norm 1048576 --ueberschreiben --conjure-pfad {conjure_dir} --ausgabe {out_dir}")
    else:
        if liste.exists():
            liste.unlink()
        print("Alle Modelle wurden erzeugt.")


def generate_3d_spar3d(
    items: list[dict[str, Any]],
    cutouts: dict[str, Path],
    out_dir: Path,
    spar3d_path: Path,
    texture_size: int,
    overwrite: bool,
    manifest: dict[str, Any],
) -> None:
    models_root = out_dir / "modelle"
    models_root.mkdir(parents=True, exist_ok=True)
    run_py = spar3d_path.expanduser() / "run.py"
    if not run_py.exists():
        raise FileNotFoundError(
            f"SPAR3D run.py nicht gefunden unter {run_py}.\n"
            "Gib den richtigen Pfad mit --spar3d-pfad an (siehe docs/KI-MODELLE.md, Weg B)."
        )

    todo = [it for it in items if overwrite or not (models_root / f"{it['id']}.glb").exists()]
    if not todo:
        print(f"Alle {len(items)} .glb-Modelle sind bereits vorhanden (übersprungen).")
        return

    print(f"\n=== Schritt 2b: 3D-Modelle erzeugen mit Stability AI SPAR3D ({len(todo)} Gebäude) ===")
    tmp_out = out_dir / "_spar3d_tmp"
    tmp_out.mkdir(parents=True, exist_ok=True)

    for idx, item in enumerate(todo, start=1):
        item_id = item["id"]
        t0 = time.time()
        print(f"[{idx}/{len(todo)}] SPAR3D → {item_id} ({item['name']}, E{item['epoche']}) ...")
        sub_out = tmp_out / item_id
        if sub_out.exists():
            shutil.rmtree(sub_out)
        sub_out.mkdir(parents=True, exist_ok=True)

        cmd = [
            sys.executable,
            str(run_py),
            str(cutouts[item_id]),
            "--output-dir",
            str(sub_out),
            "--device",
            "cuda",
            "--texture-resolution",
            str(texture_size),
        ]
        subprocess.run(cmd, cwd=str(spar3d_path.expanduser()), check=True)

        found = list(sub_out.rglob("*.glb"))
        if not found:
            raise RuntimeError(f"SPAR3D hat keine .glb-Datei für '{item_id}' in {sub_out} erzeugt.")
        dst = models_root / f"{item_id}.glb"
        shutil.copy2(found[0], dst)
        elapsed = time.time() - t0
        size_mb = dst.stat().st_size / (1024 * 1024)
        print(f"    → {dst.name} ({size_mb:.2f} MB) fertig in {elapsed:.1f}s")

        manifest["modelle"][item_id] = {
            "name": item["name"],
            "epoche": item["epoche"],
            "engine": "spar3d",
            "lizenz": ENGINE_LICENSES["spar3d"],
            "vorlage": pick_source_image(out_dir, item_id).name,
            "erzeugtAm": datetime.now(timezone.utc).isoformat(),
            "dauerSek": round(elapsed, 1),
        }
        save_manifest(models_root / "manifest.json", manifest)


def load_manifest(path: Path) -> dict[str, Any]:
    if path.exists():
        with path.open("r", encoding="utf-8") as f:
            return json.load(f)
    return {"erstelltVon": "scripts/ki-modelle/erzeugen.py", "modelle": {}}


def save_manifest(path: Path, data: dict[str, Any]) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open("w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=2)


def build_parser() -> argparse.ArgumentParser:
    p = argparse.ArgumentParser(
        description="Erzeugt lokal Vorlagenbilder und PBR-3D-Modelle (.glb) aus gebaeude.json (RTX 3090)."
    )
    p.add_argument("--liste", type=Path, default=DEFAULT_LIST_PATH, help="Pfad zu gebaeude.json")
    p.add_argument("--ausgabe", type=Path, default=Path("./ki-ausgabe"), help="Ausgabeordner für Bilder & Roh-GLBs")
    p.add_argument("--nur", type=str, default=None, help="Komma-Liste von Modell-IDs, Platz-IDs oder Namen (z. B. campfire,bloomery,bakery)")
    p.add_argument("--ohne", type=str, default=None, help="Komma-Liste von Modell-IDs, die ausgelassen werden (z. B. ein Gebäude, das den Lauf abstürzen lässt)")
    p.add_argument("--epoche", type=str, default=None, help="Epochen-Filter (z. B. 1 oder 1-4 oder 1,4)")
    p.add_argument("--kette", type=str, default=None, help="Sektor-Filter (z. B. kern,eisen,nahrung)")
    p.add_argument("--kategorie", type=str, default=None, help="Kategorie-Filter (gebaeude,zone,wunder,turm)")
    p.add_argument("--status", choices=["vorhanden", "geplant"], default=None, help="Nur vorhandene oder geplante Gebäude")
    p.add_argument("--bauart", choices=["fest", "beweglich"], default=None, help="Nur feste oder bewegliche Gebäude (Grundkörper ohne bewegliches Teil)")
    p.add_argument("--mit-stufen", action="store_true", help="Auch optionale Stufen-Varianten (_s1/_s2/_s3) erzeugen")
    p.add_argument("--modus", choices=["bilder", "3d", "beides"], default="beides", help="Nur Bilder, nur 3D oder beides")
    p.add_argument("--varianten", type=int, default=3, help="Anzahl Bild-Vorschläge je Gebäude (Standard: 3)")
    p.add_argument("--seed", type=int, default=42, help="Basis-Zufallswert für reproduzierbare Bilder & 3D")
    p.add_argument("--bild-modell", choices=list(IMAGE_MODELS.keys()), default="z-image-turbo", help="Lokales Bild-Modell")
    p.add_argument("--engine", choices=["trellis2", "spar3d"], default="trellis2", help="3D-Engine (Standard: trellis2 via conjure3d)")
    p.add_argument("--conjure-pfad", type=Path, default=Path.home() / "ki-3d" / "conjure3d", help="Ordner des memgrafter/conjure3d-Repos (Weg A)")
    p.add_argument("--profil", choices=["draft", "clean", "best"], default="clean", help="conjure3d-Profil (Standard: clean; draft für schnelle Tests)")
    p.add_argument("--chunk-norm", type=int, default=0, help="conjure3d --chunk-norm (z. B. 1048576 spart ~1 GiB VRAM bei gleichen Bytes)")
    p.add_argument("--spar3d-pfad", type=Path, default=Path("C:/ki-3d/spar3d"), help="Ordner des SPAR3D-Repos (Weg B)")
    p.add_argument("--textur-groesse", type=int, default=2048, help="Roh-Texturgröße bei SPAR3D (Mac verkleinert später auf ≤1024 px)")
    p.add_argument(
        "--dreiecke",
        type=int,
        default=0,
        help="Dreiecke im fertigen Modell (conjure3d --decimation-target, Textur wird auf das kleine Modell gebacken). "
        "Für die Handy-Karte 12000 nehmen; 0 = Wert des Profils (clean: 500000)",
    )
    p.add_argument("--ohne-nachversuch", action="store_true", help="Fehlende Gebäude nach dem 3D-Lauf nicht einzeln mit sparsameren Einstellungen nachholen")
    p.add_argument("--ueberschreiben", action="store_true", help="Bereits vorhandene Dateien neu erzeugen")
    p.add_argument("--test", "--trockenlauf", dest="test", action="store_true", help="Nur Umgebung & Auswahl prüfen, nichts erzeugen")
    return p


def main() -> int:
    parser = build_parser()
    args = parser.parse_args()

    data = load_buildings(args.liste)
    items = filter_buildings(data, args)

    if args.test:
        check_environment(args)
        print(
            f"\ngebaeude.json geladen: {data.get('anzahl', len(data.get('gebaeude', [])))} Einträge insgesamt "
            f"({data.get('anzahlFest', '?')} fest, {data.get('anzahlBeweglich', '?')} beweglich)"
        )
        print(f"Ausgewählt durch Filter: {len(items)} Einträge")
        for it in items[:15]:
            bauart = it.get("bauart", "fest")
            teil = it.get("beweglichesTeil", {}).get("teilName")
            zusatz = f" → +{teil}" if teil else ""
            print(f"  - {it['id']:18s} | E{it['epoche']:<2d} | {bauart:9s} | {it['name']} ({it['ketteId']}){zusatz}")
        if len(items) > 15:
            print(f"  … und {len(items) - 15} weitere")
        return 0

    if not items:
        print("Keine passenden Gebäude gefunden. Prüfe --nur / --epoche / --kette.")
        return 1

    args.ausgabe.mkdir(parents=True, exist_ok=True)
    negative = str(data.get("stilRahmen", {}).get("negative", ""))

    if args.modus in ("bilder", "beides"):
        generate_images(
            items=items,
            out_dir=args.ausgabe,
            model_key=args.bild_modell,
            variants=args.varianten,
            seed=args.seed,
            negative_prompt=negative,
            overwrite=args.ueberschreiben,
        )

    if args.modus in ("3d", "beides"):
        manifest = load_manifest(args.ausgabe / "modelle" / "manifest.json")
        if args.engine == "trellis2":
            # conjure3d übernimmt BiRefNet-Freistellung + TRELLIS.2 + uvrast + trianglebvh selbst
            generate_3d_conjure3d(
                items=items,
                out_dir=args.ausgabe,
                conjure_path=args.conjure_pfad,
                profil=args.profil,
                seed=args.seed,
                chunk_norm=args.chunk_norm,
                overwrite=args.ueberschreiben,
                manifest=manifest,
                nachversuche=not args.ohne_nachversuch,
                dreiecke=args.dreiecke,
            )
        else:
            cutouts = remove_backgrounds_birefnet(items, args.ausgabe, overwrite=args.ueberschreiben)
            generate_3d_spar3d(
                items=items,
                cutouts=cutouts,
                out_dir=args.ausgabe,
                spar3d_path=args.spar3d_pfad,
                texture_size=args.textur_groesse,
                overwrite=args.ueberschreiben,
                manifest=manifest,
            )

    print(f"\nFertig! Ergebnisse liegen unter: {args.ausgabe.resolve()}")
    if args.modus == "bilder":
        print("Nächster Schritt: Schau dir auswahl.png je Gebäude an, kopiere das beste Bild nach favorit.png und starte mit --modus 3d.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
