# Lokale KI-3D-Modelle (Windows-PC mit RTX 3090 → Mac)

Stand: Dezember 2026 (Runde 3, Phase 6.5, Schritt 1c; DINOv3 ohne Freigabe über die freie timm-Kopie, A6b).  
Ziel: Alle Gebäude, Zonen, Wunder und Türme über die **10 Epochen** entstehen **kostenlos und lokal** auf dem Windows-PC mit NVIDIA GeForce RTX 3090 (24 GB VRAM) – rechtssicher für ein veröffentlichtes (auch später kostenpflichtiges) Web-Spiel und eine App **in Deutschland/der EU**.

---

## 1. Kurzüberblick: Wie die Kette funktioniert

1. **Mac (`liste.ts`):** Erzeugt aus `src/data/map.ts` die Datei `scripts/ki-modelle/gebaeude.json` mit allen **215 Objekten** und einheitlichen Bild-Prompts (ein zentraler Stil-Rahmen für alle 10 Epochen).
2. **Windows-PC (`erzeugen.py` / `erzeugen.ps1`):**
   - **Schritt A (Text → Bild):** Erzeugt je Gebäude **3 Bild-Vorschläge** (`v1.png`, `v2.png`, `v3.png`) plus eine Übersicht (`auswahl.png`) mit **Z-Image-Turbo** (Apache 2.0, kein Konto nötig) oder **FLUX.2-klein-4B** (Apache 2.0, kein Konto nötig).
   - **Deine Auswahl:** Du schaust dir die 3 Vorschläge an und kopierst das schönste Bild als `favorit.png` (sonst wird automatisch `v1.png` genutzt).
   - **Schritt B (Freistellen → 3D):**
     - **Weg A (Empfehlung, beste Qualität):** Übergibt die ausgewählten Bilder per Unterprozess an das erprobte, kommerz-saubere Open-Source-Paket **`memgrafter/conjure3d`** (`trellis2/run.py`, MIT) unter **WSL2 (Ubuntu)**. Es stellt mit gepinntem **BiRefNet** (MIT) frei und erzeugt mit **Microsoft TRELLIS.2** (MIT) + **`uvrast`** (MIT) + **`trianglebvh`** (MIT) texturierte PBR-`.glb`-Modelle – garantiert ohne `nvdiffrast`, ohne `nvdiffrec`, ohne `cubvh` und ohne `RMBG-2.0`.
     - **Weg B (schneller & nativ unter Windows, ohne WSL2):** Stellt mit **BiRefNet** (MIT) frei und erzeugt `.glb`-Modelle über **Stability AI SPAR3D** (Community License, kostenlos bis 1 Mio. USD Jahresumsatz nach kostenloser Registrierung bei Stability AI).
3. **PC → Mac:** Du kopierst die fertigen `.glb`-Dateien auf den Mac (geteilter Netzwerkordner oder USB-Stick).
4. **Mac (`uebernehmen.ts`):** Richtet die Modelle sauber auf den Boden aus (`y = 0`), reduziert die Dreiecke auf handyfreundliche 6k–14k, komprimiert Geometrie (**Meshopt**) und Texturen (**WebP**, max. 1024 px, optional **KTX2**) mit `gltf-transform` und legt sie in `public/models/ki/` ab.

---

## 2. Werkzeug-Empfehlung & Lizenz-Prüfung (Deutschland / EU, kommerziell)

Geprüft wurden nicht nur die Haupt-Modelle, sondern auch ihre **Gewichte und alle kritischen Unter-Pakete** (Hintergrund-Entfernung, Rasterizer, BVH, Bild-Encoder). **Alles, was in der EU verboten, nicht-kommerziell oder rechtlich unklar ist, fliegt raus.**

### 2.1 Lokale Bild-Modelle (Text → Vorlagenbild)

| Werkzeug / Modell | Lizenz | EU & kommerziell erlaubt? | Konto / Gated? | VRAM (RTX 3090) & Dauer | Urteil |
|---|---|---|---|---|---|
| **`Tongyi-MAI/Z-Image-Turbo`** (6B) | **Apache 2.0** | **Ja**, uneingeschränkt (keine Umsatzgrenze, keine EU-Sperre) | **Nein (frei)** | ~16 GB, **~4 Sek./Bild** (8–9 Schritte) | **Empfehlung #1** – sehr realistisch, schnell, passt direkt in 24 GB |
| **`black-forest-labs/FLUX.2-klein-4B`** (4B) | **Apache 2.0** *(nur 4B!)* | **Ja**, uneingeschränkt | **Nein (frei)** | ~13–16 GB, **~3–6 Sek./Bild** | **Alternative #2** – extrem schnell (auch in `conjure3d` erprobt); *Achtung: 9B/dev sind nicht-kommerziell!* |
| **`black-forest-labs/FLUX.1-schnell`** (12B) | **Apache 2.0** | **Ja**, uneingeschränkt | Ja (kostenloses HF-Konto) | ~24–33 GB (CPU-Offload nötig), ~12–18 Sek. | Alternative #3 – sehr gut, aber langsamer & gated |
| **`stabilityai/stable-diffusion-xl-base-1.0`** (SDXL) | CreativeML Open RAIL++-M | **Ja** (Standard-Nutzungsbeschränkungen, keine EU-Sperre) | **Nein (frei)** | ~10 GB, ~5–8 Sek. | Fallback – bei Architektur schwächer als Z-Image-Turbo |
| `FLUX.1-dev`, `FLUX.2-dev`, `FLUX.2-klein-9B` | BFL Non-Commercial License | **NEIN** (nur nicht-kommerziell) | Ja | – | **AUSGESCHLOSSEN** |
| `Qwen-Image` (Basis-Varianten) | Qwen Research License | **NEIN** (nicht-kommerziell) | Nein | – | **AUSGESCHLOSSEN** |

### 2.2 Hintergrund-Entfernung (Vorbereitung für Bild → 3D)

| Werkzeug / Modell | Lizenz | EU & kommerziell erlaubt? | Konto / Gated? | Urteil |
|---|---|---|---|---|
| **`ZhengPeng7/BiRefNet`** (Code + Gewichte) | **MIT** | **Ja**, uneingeschränkt | **Nein (frei)** | **Empfehlung #1** – in `conjure3d` & Weg B genutzt, ersetzt `RMBG-2.0` |
| **`transparent-background`** (InSPyReNet) | **MIT** | **Ja**, uneingeschränkt | **Nein (frei)** | **Erlaubt** (in SPAR3D enthalten) |
| **`rembg`** (`isnet-general-use` / `u2net`) | **MIT / Apache 2.0** | **Ja**, uneingeschränkt | **Nein (frei)** | **Erlaubt** |
| **`briaai/RMBG-2.0`** *(Standard im Original-TRELLIS.2!)* | **CC BY-NC 4.0** | **NEIN** (streng nicht-kommerziell!) | Ja | **AUSGESCHLOSSEN** – `conjure3d` stoppt sofort, falls es in `HF_HOME` liegt! |

### 2.3 Lokale Bild-zu-3D-Modelle & wichtige Abhängigkeiten

| Werkzeug / Komponente | Lizenz | EU & kommerziell erlaubt? | Konto / Gated? | VRAM & Dauer (RTX 3090) | Urteil |
|---|---|---|---|---|---|
| **`memgrafter/conjure3d` + `microsoft/TRELLIS.2-4B`** *(gepannter kommerz-sauberer Stack)* | `conjure3d`, `TRELLIS.2-4B`, `TRELLIS-image-large`-Decoder, `BiRefNet`, `CuMesh` *(gepatcht ohne `cubvh`)*, `FlexGEMM`, `o-voxel`, `utils3d`, **`uvrast`** (`memgrafter/uvrast`), **`trianglebvh`** (`memgrafter/trianglebvh`): alle **MIT** · `DINOv3`: **Meta DINOv3 License** | **Ja** (Spiele erlaubt; Meta DINOv3 verbietet nur Militär/Waffen/Überwachung/ITAR, keine EU-Sperre, keine Umsatzgrenze) | Nein *(Meta `DINOv3` über die freie timm-Kopie, A6b; die Freigabe auf Hugging Face ist optional)* | `draft`: 5–7 GB (~35–45 s) · `clean`: 16–24 GB (**~50–180 s**, Median ~108 s) | **Empfehlung #1 (Qualität)** – beste Geometrie & volle PBR-Texturen; prüft beim Start selbst, dass nichts Verbotenes installiert ist |
| **Stability AI `SPAR3D`** (`stable-point-aware-3d`) *(inkl. `texture_baker`, `xatlas` MIT, `DINOv2` Apache 2.0, `transparent-background` MIT)* | **Stability AI Community License** | **Ja mit Bedingungen:** kostenlos bis **1 Mio. USD Jahresumsatz** (weltweit inkl. EU), **kostenlose Registrierung bei Stability AI** für kommerzielle Nutzung erforderlich, Hinweis *„Powered by Stability AI“* in Credits | Ja *(kostenloser HF-Klick + kostenlose Registrierung bei Stability AI)* | ~10,5 GB, **~1–3 Sek./Modell** | **Empfehlung #2 (einfach & schnell)** – kein `nvdiffrast`/`nvdiffrec`, läuft nativ unter Windows; etwas weichere Details als TRELLIS.2 |
| **Stability AI `SF3D`** (`stable-fast-3d`) | **Stability AI Community License** | Wie SPAR3D (< 1 Mio. USD + Registrierung) | Ja | ~7 GB, ~1 Sek. | Vorgänger von SPAR3D – SPAR3D ist sichtbar besser |
| **NVIDIA `nvdiffrast`** *(Standard-Textur-Baker in Original-TRELLIS.2)* | NVIDIA Source Code License (1-Way Commercial) | **NEIN** (nur nicht-kommerzielle Forschung/Evaluierung) | – | – | **AUSGESCHLOSSEN** – `conjure3d` ersetzt es durch **`uvrast` (MIT)** |
| **NVIDIA `nvdiffrec`** (`JeffreyXiang/nvdiffrec`, `--nvdiffrec` in Original-TRELLIS.2 `setup.sh`) | NVIDIA-eigene Non-Commercial-Lizenz | **NEIN** (nur nicht-kommerzielle Forschung/Evaluierung) | – | – | **AUSGESCHLOSSEN** – wird von `o_voxel.postprocess.to_glb` **nicht** gebraucht (nur Preview/Demo); `conjure3d` blockiert `nvdiffrec_render` beim Start! |
| **CuMesh-Untermodul `cubvh`** *(im Original-`CuMesh` enthalten!)* | NVIDIA Non-Commercial (`LICENSE_NVIDIA`) | **NEIN** (nicht-kommerziell) | – | – | **AUSGESCHLOSSEN** – `conjure3d` baut `CuMesh` per Patch ohne `cubvh` und nutzt **`trianglebvh` (MIT)** |
| **Tencent `Hunyuan3D 2.0 / 2.1 / 2.5`** | Tencent Hunyuan Community License | **NEIN – EU, UK und Südkorea ausdrücklich ausgeschlossen!** | Nein | – | **AUSGESCHLOSSEN (EU-Sperre)** |
| **Microsoft `TRELLIS` (v1) im Standard-Setup** | Kern MIT, aber nutzt `nvdiffrast` + `diff-gaussian-rasterization` (Inria NC) | **NEIN** im Standard-Setup | Nein | – | **AUSGESCHLOSSEN** (nimm Weg A mit `conjure3d`/TRELLIS.2) |
| **StepFun `Step1X-3D`** | Repo Apache 2.0, aber `custom_rasterizer` aus Hunyuan3D 2.0 übernommen | **Grauzone** wegen Hunyuan3D-Code-Herkunft + 27–29 GB VRAM | Nein | ~27–29 GB (zu knapp für 24 GB) | **AUSGESCHLOSSEN** (Lizenz-Grauzone & VRAM) |
| **`TripoSG` / `Direct3D-S2`** | **MIT** | **Ja**, uneingeschränkt | Nein | ~12–16 GB | Nur graue Geometrie ohne PBR-Textur |
| **`InstantMesh` / `TripoSR`** | **Apache 2.0 / MIT** | **Ja**, uneingeschränkt | **Nein (frei)** | ~8–12 GB, ~2–15 Sek. | Veraltete Qualität (2024), kein echtes PBR |

> **Wichtig zu Konten & Registrierung:**
> - Für die **Bild-Erzeugung (`Z-Image-Turbo` / `FLUX.2-klein-4B`)** brauchst du **gar kein Konto**.
> - Für **Weg A (`conjure3d` / TRELLIS.2)** brauchst du die Meta-**DINOv3**-Gewichte: am einfachsten über die freie Kopie ohne Freigabe (A6b, kein Konto nötig), sonst über die Freigabe auf Hugging Face (A6a).
> - Für **Weg B (`SPAR3D`)** brauchst du ein kostenloses Hugging-Face-Konto (Modell-Download) **und** eine kostenlose kommerzielle Registrierung bei Stability AI (unter [stability.ai/community-license](https://stability.ai/community-license)). Beides machst du selbst.

---

## 3. Voraussetzungen auf dem Windows-PC

- **Betriebssystem:** Windows 10 (ab Version 2004) oder Windows 11 (64-Bit)
- **Grafikkarte:** NVIDIA GeForce RTX 3090 (24 GB VRAM) mit aktuellem **Windows-NVIDIA-Treiber** (für Weg A mit CUDA 13: aktueller Treiber von Ende 2025/2026)
- **Freier Festplattenspeicher:**
  - **Weg A (`conjure3d` + Bild-Modell):** mindestens **70–80 GB frei** (`conjure3d`-venv ~6 GB, Quellen ~1,4 GB, HF-Cache 3D ~17 GB, lokale Gewichtskopie ~14 GB, Bild-Modell ~16 GB + Sicherheitsreserve ≥ 20 GB, die `setup.sh` aktiv prüft!)
  - **Weg B (`SPAR3D` + Bild-Modell):** mindestens **35 GB frei**
- **Arbeitsspeicher (RAM):** mindestens 32 GB empfohlen (bei 16 GB in WSL2 ggf. größere Swap-Datei in `%USERPROFILE%\.wslconfig`)
- **Software:** Git für Windows ([git-scm.com](https://git-scm.com/download/win)), PowerShell (in Windows vorinstalliert)

---

## 4. Installation Schritt für Schritt

Es gibt **zwei saubere Wege**. Empfehlung für die **beste Modell-Qualität** ist **Weg A (`conjure3d` + TRELLIS.2 unter WSL2 Ubuntu)**. Wenn du es schneller, leichter und direkt nativ unter Windows ausprobieren willst, nimm **Weg B (`SPAR3D`)**.

---

### Weg A (Empfohlen – beste Qualität): WSL2 (Ubuntu) + Z-Image-Turbo + `conjure3d` (TRELLIS.2)

> **Hinweis aus `conjure3d`:** `conjure3d` unterstützt **nur Linux mit NVIDIA-GPU und CUDA Toolkit 13.x** (getestet auf RTX 3090 / 3090 Ti mit 24 GB VRAM). Unter Windows läuft das über **WSL2 (Ubuntu)**, das deine Windows-RTX-3090 direkt mitnutzt.  
> Die Bild-Erzeugung (`~/ki-3d/venv-bilder`) und die 3D-Umgebung (`$T2_VENV` von `conjure3d`) liegen bewusst in **zwei getrennten venvs**, damit `conjure3d`'s strenge Paket-Prüfung (`requirements.txt`) nie gestört wird.

#### Schritt A1: WSL2 mit Ubuntu einrichten (einmalig in Windows PowerShell als Administrator)
Startmenü → **PowerShell** → Rechtsklick → **Als Administrator ausführen**:

```powershell
wsl --install -d Ubuntu-24.04
```

PC einmal neu starten (falls verlangt), danach die App **Ubuntu 24.04** öffnen und Benutzernamen + Passwort festlegen.

#### Schritt A2: Prüfen, ob Ubuntu deine RTX 3090 sieht
In **Ubuntu 24.04**:

```bash
nvidia-smi
```

Du solltest **NVIDIA GeForce RTX 3090** und **24576 MiB** sehen. *(Keinen Linux-Grafiktreiber installieren – der Windows-NVIDIA-Treiber stellt die GPU bereit!)*

#### Schritt A3: System-Werkzeuge, CUDA Toolkit 13, `uv` und Rust (`cargo`) in Ubuntu installieren
`conjure3d/trellis2/setup.sh` kompiliert drei CUDA-Erweiterungen (`FlexGEMM`, `CuMesh` ohne `cubvh`, `o-voxel`) und die MIT-Rust-Bibliothek `trianglebvh`. Dafür braucht Ubuntu `g++`, `uv`, Rust (`cargo`) und das **CUDA Toolkit 13.x** (nur das Toolkit, **nicht** den Linux-Treiber!):

```bash
# Basis-Werkzeuge (git, g++, ninja, curl)
sudo apt update && sudo apt install -y git build-essential g++ ninja-build curl libgl1 libglib2.0-0

# uv (schneller Python-Manager)
curl -LsSf https://astral.sh/uv/install.sh | sh

# Rust / cargo (für trianglebvh, MIT-Ersatz für cubvh)
curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh -s -- -y

source ~/.bashrc
source "$HOME/.cargo/env"
```

**CUDA Toolkit 13.x für WSL-Ubuntu installieren** (offizielles NVIDIA-WSL-Repo, installiert nur `nvcc`/Toolkit unter `/usr/local/cuda`, überschreibt **nicht** den Windows-Treiber):

```bash
wget https://developer.download.nvidia.com/compute/cuda/repos/wsl-ubuntu/x86_64/cuda-keyring_1.1-1_all.deb
sudo dpkg -i cuda-keyring_1.1-1_all.deb
sudo apt update
sudo apt install -y cuda-toolkit-13-0
```

Kurz prüfen (sollte `release 13.x` anzeigen):

```bash
/usr/local/cuda/bin/nvcc --version
```

#### Schritt A4: Getrennte Bild-Umgebung anlegen (`Z-Image-Turbo` / `FLUX.2-klein-4B`, ohne Konto)
Diese kleine Python-Umgebung erzeugt nur deine Vorlagenbilder (Apache 2.0, kein Konto nötig):

```bash
mkdir -p ~/ki-3d && cd ~/ki-3d
uv venv --python 3.11 venv-bilder
source ~/ki-3d/venv-bilder/bin/activate
uv pip install torch torchvision --index-url https://download.pytorch.org/whl/cu128
uv pip install git+https://github.com/huggingface/diffusers.git transformers accelerate safetensors pillow huggingface_hub
deactivate
```

*(Falls du erst einmal nur Bilder testen willst, kannst du damit sofort zu Abschnitt 6, Schritt 1 springen – noch bevor `conjure3d` gebaut wird!)*

#### Schritt A5: `conjure3d` (erprobter kommerz-sauberer TRELLIS.2-Stack) einrichten
Genaue Befehle aus `memgrafter/conjure3d` (`README.md` und `trellis2/setup.sh`):

```bash
cd ~/ki-3d
git clone https://github.com/memgrafter/conjure3d.git
cd conjure3d
cp config.example.env config.env
```

Öffne `config.env` nur, falls du andere Pfade als `$HOME/i23d/...` möchtest (die Vorgaben aus `config.example.env` mit `$HOME/i23d/venv-t2`, `$HOME/i23d/src`, `$HOME/i23d/weights`, `$HOME/i23d/hf` und `CUDA_HOME=/usr/local/cuda` passen direkt für WSL2!).

Vorab-Prüfung ausführen (`tools/preflight.py` zeigt für jeden Punkt `PASS`, `WARN` oder `FAIL` – behebe alle `FAIL`-Zeilen, bevor es weitergeht):

```bash
source config.env
python3 -I tools/preflight.py
```

Jetzt die komplette 3D-Umgebung bauen (klont die gepinnten Commits von TRELLIS.2, BiRefNet, FlexGEMM, CuMesh **ohne `cubvh`**, installiert **`uvrast` (MIT)** aus `memgrafter/uvrast`, baut **`trianglebvh` (MIT)** mit Rust, wendet die Patches an und prüft automatisch, dass weder `nvdiffrast` noch `nvdiffrec_render` importierbar sind – dauert einmalig ca. **20–30 Minuten**):

```bash
setsid -w bash trellis2/setup.sh env
```

#### Schritt A6: DINOv3-Gewichte holen (einmalig, kostenlos)
TRELLIS.2 nutzt Meta **DINOv3 ViT-L/16** als Bild-Encoder (für Spiele erlaubt). Es gibt zwei gleichwertige Wege zu denselben Gewichten. **Nimm A6a, wenn deine Hugging-Face-Freigabe schon da ist, sonst A6b.**

##### A6a: Über Hugging Face (Freigabe nötig)
1. Öffne [huggingface.co/facebook/dinov3-vitl16-pretrain-lvd1689m](https://huggingface.co/facebook/dinov3-vitl16-pretrain-lvd1689m) mit deinem kostenlosen Hugging-Face-Konto, lies die DINOv3-Lizenz und klicke auf **„Agree and access repository“**. *(Meta gibt das von Hand frei – das kann Tage dauern.)*
2. Erzeuge unter [huggingface.co/settings/tokens](https://huggingface.co/settings/tokens) ein **Read**-Token.
3. In Ubuntu anmelden und die gepinnten Gewichte herunterladen (~16,6 GB Download + lokale SHA-256-geprüfte Kopie; lädt **kein** `RMBG-2.0`):

```bash
cd ~/ki-3d/conjure3d
source config.env
$T2_VENV/bin/hf auth login
setsid -w bash trellis2/setup.sh weights
python3 -I tools/preflight.py   # jetzt sollte es keine FAIL-Zeilen mehr geben!
```

##### A6b: Ohne Freigabe – freie Kopie derselben Gewichte (empfohlen, keine Wartezeit)
Metas Freigabe (auf Hugging Face wie über Metas eigenes Formular) wird von Hand geprüft und kann Tage dauern. Dieselben DINOv3-ViT-L/16-Gewichte liegen aber **frei, ohne Freigabe** auf Hugging Face: [`timm/vit_large_patch16_dinov3.lvd1689m`](https://huggingface.co/timm/vit_large_patch16_dinov3.lvd1689m) (vom timm-Team von Hugging Face, mit Metas DINOv3-Lizenz; das Weitergeben erlaubt die Lizenz ausdrücklich). Das Projekt-Skript `scripts/ki-modelle/dinov3_lokal.py` holt sie, wandelt sie in den Ordner um, den `conjure3d` erwartet, und prüft das Ergebnis. `conjure3d` selbst bleibt unverändert, alle Sperren gegen `nvdiffrast`, `cubvh` und `RMBG-2.0` bleiben aktiv.

1. **Projekt auf dem PC:** Das Projekt muss schon auf dem PC liegen – hol es vorher wie in **Abschnitt 5** nach `C:\Projekte\zeitalter-der-baeume` (in Ubuntu: `/mnt/c/Projekte/zeitalter-der-baeume`).
2. **Holen, umwandeln und prüfen** (im `conjure3d`-venv aus A5; ~1,2 GB Download, dann wenige Minuten auf der CPU; **kein Konto, kein Token**):

```bash
cd ~/ki-3d/conjure3d
source config.env
$T2_VENV/bin/python -I /mnt/c/Projekte/zeitalter-der-baeume/scripts/ki-modelle/dinov3_lokal.py umwandeln
```

   Das Skript lädt die Datei zu einer festen Revision und prüft ihre SHA-256-Prüfsumme, wandelt die Gewichte wie Hugging Faces eigenes Umwandlungs-Skript (`transformers`, Apache 2.0) um, vergleicht die Ausgabe an einem Testbild mit Metas Referenzwerten und legt `config.json`, `model.safetensors` und Metas `LICENSE.md` dort ab, wo `hf download` sie hingelegt hätte. Die Prüfsummen landen in `$T2_WEIGHTS/dinov3-lokal.json`.

   *Falls doch eine E-Mail von Meta kommt:* Den Link für `dinov3_vitl16_pretrain_lvd1689m-8aa4cbdd.pth` mit `wget -O dinov3_vitl16_pretrain_lvd1689m-8aa4cbdd.pth "<LINK>"` laden und dasselbe Skript mit `umwandeln --pth <pfad-zur-datei>` starten. Das Ergebnis ist gleich; nötig ist das nicht.

3. **Übrige Gewichte laden** (statt `setup.sh weights`; TRELLIS.2, TRELLIS-image-large und BiRefNet sind nicht gated und MIT):

```bash
$T2_VENV/bin/python -I /mnt/c/Projekte/zeitalter-der-baeume/scripts/ki-modelle/dinov3_lokal.py gewichte
python3 -I tools/preflight.py   # jetzt sollte es keine FAIL-Zeilen mehr geben!
```

Danach läuft `erzeugen.py --modus 3d` wie gewohnt: Sobald `dinov3-lokal.json` existiert, startet es `conjure3d` über `dinov3_lokal.py lauf`. Dieser Lader setzt nur bei den drei DINOv3-Dateien die lokalen Prüfsummen ein (die Umwandlung kann bei `config.json` andere Bytes liefern als die Hugging-Face-Datei, die Gewichte sind dieselben); alle anderen Dateien bleiben SHA-256-gepinnt wie in `conjure3d`. `erzeugen.py --test` zeigt unter „DINOv3“, welcher Weg aktiv ist.

> **Ausweichweg, falls A6b auf dem PC scheitert:** Weg B (**SPAR3D**, unten) braucht gar kein DINOv3 – es nutzt DINOv2 (Apache 2.0). Die Freigabe für `stabilityai/stable-point-aware-3d` auf Hugging Face erfolgt automatisch nach dem Ausfüllen des Formulars (keine Wartezeit). Ergebnis: etwas weichere Details als TRELLIS.2, dafür sofort startklar. Beide Wege liefern `.glb`-Dateien im selben Ordner, die Übernahme auf dem Mac (Abschnitt 10) ist gleich.

---

### Weg B (Einfacher, nativ unter Windows, ohne WSL2): PowerShell + Z-Image-Turbo + SPAR3D

Wenn du kein WSL2 und kein CUDA-13-Kompilieren möchtest oder blitzschnell (1–3 Sek. pro 3D-Modell) starten willst:

#### Schritt B1: Voraussetzungen (einmalig)
1. **Python 3.11** (64-Bit) von [python.org](https://www.python.org/downloads/windows/) installieren (**Häkchen bei „Add python.exe to PATH“ setzen!**).
2. **Visual Studio Build Tools 2022** von [visualstudio.microsoft.com/visual-cpp-build-tools/](https://visualstudio.microsoft.com/visual-cpp-build-tools/) installieren → dort den Haken **„Desktopentwicklung mit C++“** setzen (für SPAR3D `texture_baker`).
3. **CUDA Toolkit 12.4** von NVIDIA (falls `nvcc --version` in PowerShell nicht gefunden wird).

#### Schritt B2: Umgebung & Pakete installieren (PowerShell)

```powershell
mkdir C:\ki-3d
cd C:\ki-3d
python -m venv .venv
.\.venv\Scripts\Activate.ps1

pip install --upgrade pip setuptools==69.5.1 wheel
pip install torch torchvision --index-url https://download.pytorch.org/whl/cu124

# Pakete für Bild-Erzeugung (Z-Image-Turbo / FLUX.2-klein) UND BiRefNet (MIT)
pip install git+https://github.com/huggingface/diffusers.git transformers accelerate safetensors pillow timm einops kornia huggingface_hub

# SPAR3D (Stability AI Community License, kein nvdiffrast)
git clone https://github.com/Stability-AI/stable-point-aware-3d.git spar3d
cd spar3d
pip install -r requirements.txt
```

#### Schritt B3: Einmalige kostenlose Freischaltung & Registrierung für SPAR3D
1. **Hugging Face (Download):** Auf [huggingface.co/stabilityai/stable-point-aware-3d](https://huggingface.co/stabilityai/stable-point-aware-3d) mit deinem eigenen kostenlosen HF-Konto anmelden und zustimmen.
2. **Stability AI (kommerzielle Lizenz < 1 Mio. USD Umsatz/Jahr):** Für die kommerzielle Nutzung in einem veröffentlichten Spiel verlangt die Stability AI Community License eine einmalige **kostenlose Registrierung** unter [stability.ai/community-license](https://stability.ai/community-license) sowie den Hinweis *„Powered by Stability AI“* in den Credits. Beides erledigst du selbst.
3. Read-Token von Hugging Face in PowerShell hinterlegen:

```powershell
hf auth login
```

---

## 5. Projekt-Skripte auf den PC holen & Testen

Kopiere den Ordner `scripts/ki-modelle/` aus dem Projekt auf deinen Windows-PC (oder klone das Git-Repo auf dem PC, z. B. nach `C:\Projekte\zeitalter-der-baeume`).

### Funktions-Test (ohne schwere Downloads)
Prüfe zuerst, ob GPU, Python, `gebaeude.json` und `conjure3d` (bzw. `SPAR3D`) gefunden werden:

**In Windows PowerShell (über den Wrapper):**
```powershell
cd C:\Projekte\zeitalter-der-baeume
.\scripts\ki-modelle\erzeugen.ps1 -Test
```

**Oder direkt in WSL2 (Ubuntu):**
```bash
source ~/ki-3d/venv-bilder/bin/activate
python /mnt/c/Projekte/zeitalter-der-baeume/scripts/ki-modelle/erzeugen.py --test --conjure-pfad ~/ki-3d/conjure3d
```

Erwartete Ausgabe:
- `CUDA verfügbar: True (NVIDIA GeForce RTX 3090, 24.0 GB VRAM)`
- `gebaeude.json geladen: 215 Einträge insgesamt`
- Bei Weg A: `conjure3d gefunden: .../conjure3d/trellis2/run.py` + `T2_VENV gefunden: .../venv-t2/bin/python`

---

## 6. Erste Probe: Die 3 Test-Gebäude erzeugen

Die ersten 3 **rein festen** Gebäude zum Testen von Qualität, Look und Workflow sind:
1. **Lagerfeuer** (`campfire`, Epoche 1 – Urzeit, klein / offene Feuerstelle)
2. **Rennofen** (`bloomery`, Epoche 4 – Eisenzeit/Antike, Werkstatt-Ofen)
3. **Bäckerei** (`bakery`, Epoche 4 – Eisenzeit/Antike, vollwertiges Gebäude mit Dach & Kuppel-Backofen – ersetzt die frühere Probe `mill`, weil die Mühle ein separates bewegliches Wasserrad bekommt)

### Schritt 1: Erst nur die 3×3 Bild-Vorschläge erzeugen (~45 Sekunden, **kein Konto nötig!**)

**In Windows PowerShell:**
```powershell
.\scripts\ki-modelle\erzeugen.ps1 -Nur campfire,bloomery,bakery -Modus bilder -Varianten 3
```

*(Oder direkt in WSL2 / Ubuntu:)*
```bash
source ~/ki-3d/venv-bilder/bin/activate
python /mnt/c/Projekte/zeitalter-der-baeume/scripts/ki-modelle/erzeugen.py \
  --nur campfire,bloomery,bakery \
  --modus bilder \
  --varianten 3 \
  --ausgabe /mnt/c/ki-ausgabe
```

### Schritt 2: Das beste Bild je Gebäude auswählen
Öffne im Windows-Explorer den Ordner `C:\ki-ausgabe\bilder\`:
- In jedem Unterordner (`campfire\`, `bloomery\`, `bakery\`) liegen `v1.png`, `v2.png`, `v3.png` und ein Übersichtsbild **`auswahl.png`** (alle 3 nebeneinander).
- Kopiere deinen Favoriten (z. B. `v2.png`) im selben Ordner nach **`favorit.png`**.
- Gefällt keines der 3 Bilder? Starte den Befehl mit `-Varianten 6` oder ändere den Prompt in `gebaeude.json` / `stil.ts`.

### Schritt 3: Aus deinen Favoriten die 3D-Modelle (`.glb`) erzeugen

**Mit Weg A (`conjure3d` / TRELLIS.2 unter WSL2 – Empfehlung):**
```powershell
.\scripts\ki-modelle\erzeugen.ps1 -Nur campfire,bloomery,bakery -Modus 3d -Engine trellis2 -Profil clean
```

*(Oder direkt in WSL2 / Ubuntu – für eine extra schnelle erste Form-Probe kannst du statt `--profil clean` auch `--profil draft` nehmen, ~40 s je Modell statt ~110 s:)*
```bash
source ~/ki-3d/venv-bilder/bin/activate
python /mnt/c/Projekte/zeitalter-der-baeume/scripts/ki-modelle/erzeugen.py \
  --nur campfire,bloomery,bakery \
  --modus 3d \
  --engine trellis2 \
  --profil clean \
  --conjure-pfad ~/ki-3d/conjure3d \
  --ausgabe /mnt/c/ki-ausgabe
```

**Oder mit Weg B (`SPAR3D` nativ unter Windows PowerShell):**
```powershell
.\scripts\ki-modelle\erzeugen.ps1 -Nur campfire,bloomery,bakery -Modus 3d -Engine spar3d -Spar3dPfad C:\ki-3d\spar3d
```

Danach liegen unter `C:\ki-ausgabe\modelle\`:
- `campfire.glb`
- `bloomery.glb`
- `bakery.glb`
- `manifest.json` (Protokoll: Engine, Profil, Lizenz, Vorlage, Zeitstempel)

*(Tipp: Schau dir bei Weg A auch `C:\ki-ausgabe\freigestellt\<id>.png` an – dort siehst du das von BiRefNet freigestellte Bild. Die `.glb`-Dateien kannst du unter Windows direkt im **3D-Viewer** oder lokal im Browser unter [gltf-viewer.donmccurdy.com](https://gltf-viewer.donmccurdy.com/) ansehen!)*

---

## 7. Weitere Filter & Stapel-Erzeugung (später für alle Epochen)

Bereits erzeugte Bilder und `.glb`-Dateien werden **automatisch übersprungen** (Du kannst jederzeit abbrechen und später neu starten!).

```bash
# Nur alle Gebäude aus Epoche 1 (Urzeit) – erst Bilder:
python erzeugen.py --epoche 1 --modus bilder --varianten 3

# Alle schon im Spiel vorhandenen festen Gebäude aus Epoche 1 bis 4 in 3D umwandeln (TRELLIS.2 über conjure3d):
python erzeugen.py --epoche 1-4 --status vorhanden --bauart fest --modus 3d --engine trellis2 --profil clean

# Nur die beweglichen Grundkörper (ohne Rad/Flügel/Geschütz) anzeigen oder erzeugen:
python erzeugen.py --bauart beweglich --test

# Schneller Form-Entwurf (~40 s/Objekt) mit --profil draft:
python erzeugen.py --nur campfire,bloomery,bakery --modus 3d --engine trellis2 --profil draft

# Einen ganzen Sektor (z. B. Eisen, Gold & Maschinen):
python erzeugen.py --kette eisen --modus beides

# Anderes Bild-Modell nutzen (beide Apache 2.0, ohne Konto):
python erzeugen.py --nur campfire --modus bilder --bild-modell flux2-klein

# Vorhandene Dateien bewusst neu erzeugen:
python erzeugen.py --nur bakery --modus 3d --ueberschreiben
```

---

## 7b. Einteilung aller 215 Objekte: Fest (193) vs. Beweglich (22)

KI-3D-Generatoren (`TRELLIS.2` / `SPAR3D`) liefern immer **ein einzelnes, verschmolzenes 3D-Mesh**. Damit sich Räder, Flügel, Pumpenarme, Turm-Geschütze oder schwebende Magie-Teile in Three.js sauber drehen und bewegen können, ist jedes der **215 Objekte** in `scripts/ki-modelle/stil.ts` und `scripts/ki-modelle/gebaeude.json` mit `bauart: "fest"` oder `bauart: "beweglich"` markiert:

- **Feste Objekte (193):** Laufen 1:1 komplett als ein Stück durch die KI-Pipeline. Reine Licht- und Partikel-Effekte (Rauch aus Schornsteinen/Öfen, Flackerfeuer, leuchtende Fenster nachts) setzt Three.js direkt oben drauf – dafür muss das 3D-Modell nicht geteilt werden.
- **Bewegliche Objekte (22):** Ihre Prompts in `stil.ts` erzeugen bewusst **nur den festen Grundkörper** (mit sauberer Wand, Achsstumpf oder Drehpodest, **ohne** angeklebtes Rad/Flügel/Geschütz). Das bewegliche Teil wird in Three.js separat eingehängt und animiert – 6 Gebäude teilen sich z. B. ein einziges sauberes PBR-Wasserrad (`part_waterwheel`).

### Bewegliche Objekte (22 von 215)

| Epoche | ID | Gebäude | Bewegliches Teil | Bewegung | Anbaupunkt | Teil-Quelle |
|---|---|---|---|---|---|---|
| E4 | `mill` | Mühle | Wasserrad (`part_waterwheel`) | Rotation um Seitenachse | Seitenwand mit hölzerner Wasserzulauf-Rinne | Three.js-PBR |
| E4 | `tw_ballista` | Ballistenturm | Drehbare Balliste (`part_ballista`) | Ausrichtung auf Ziel (Y-Achse) | Dachplattform-Drehpodest | KI separat |
| E4 | `waterwheel` | Wasserrad | Wasserrad (`part_waterwheel`) | Rotation im Mühlkanal | Mittige Achslager im Steinkanal | Three.js-PBR |
| E5 | `hammerworks` | Hammerwerk | Wasserrad + Schwanzhammer (`part_waterwheel`) | Rad-Rotation & Hammer-Schlag | Seitenwand mit Antriebswelle | Three.js-PBR |
| E5 | `b_windmill` | Windmühle | Windmühlenflügel (`part_windmill_sails`) | Rotation der Flügelwelle | Vorderer Hauben-Achsstumpf | Three.js-PBR |
| E5 | `fullingmill` | Walkmühle | Wasserrad (`part_waterwheel`) | Rotation um Seitenachse | Seitenwand mit Achsstumpf | Three.js-PBR |
| E5 | `tw_trebuchet` | Trebuchet-Turm | Trebuchet-Gestell & Wurfarm (`part_trebuchet`) | Drehung & Wurfarm-Schwung | Bastionsdach-Drehring | KI separat |
| E6 | `blastfurnace` | Hochofen | Gebläse-Wasserrad (`part_waterwheel`) | Rotation am Gebläse-Anbau | Seitenwand des Gebläsehauses | Three.js-PBR |
| E6 | `coalpit` | Kohlemine | Förderturm-Seilscheibe (`part_pulley_wheel`) | Rotation der Seilscheibe | Oberes Förderturm-Achslager | Three.js-PBR |
| E6 | `papermill` | Papiermühle | Wasserrad (`part_waterwheel`) | Rotation um Seitenachse | Seitenwand mit Achsstumpf | Three.js-PBR |
| E6 | `observatory` | Sternwarte | Drehbare Sternwarten-Kuppel mit Fernrohr (`part_observatory_dome`) | Langsame 360°-Drehung (Y-Achse) | Oberer Ringkranz des Turms | Three.js-PBR |
| E6 | `pumpworks` | Pumpwerk | Balancier-Hebel & Pumpengestänge (`part_pump_beam`) | Auf- und Ab-Wippen | Oberes Mauerlager am Giebel | Three.js-PBR |
| E7 | `cementworks` | Zementwerk | Drehrohrofen-Trommel (`part_rotary_kiln`) | Rotation um Längsachse | Gemauerte Stützpfeiler | Three.js-PBR |
| E7 | `mixingplant` | Mischanlage | Rotierende Mischtrommel (`part_mixer_drum`) | Rotation um Trommelachse | Offenes Stahlgerüst | Three.js-PBR |
| E7 | `tw_mortar` | Mörserturm | Drehbarer Mörser auf Lafette (`part_mortar`) | Ausrichtung auf Ziel (Y-Achse) | Mittlerer Geschützring der Redoute | KI separat |
| E8 | `oilrig` | Ölpumpe | Pferdekopf-Pumpenarm (`part_pumpjack_beam`) | Auf- und Ab-Wippen | Zentrales Stahlgestell-Lager | Three.js-PBR |
| E8 | `w_tower` | Turm der Winde (Wunder) | Windturbinen-Rotor (`part_wind_turbine`) | Kontinuierliche Rotor-Drehung | Oberer Naben-Ring | Three.js-PBR |
| E9 | `w_elevator` | Weltraumlift (Wunder) | Aufzugs-Kapsel (Climber) & Seil (`part_elevator_climber`) | Auf- und Abfahrt entlang des Seils | Zentrale Startring-Führung | Three.js-PBR |
| E9 | `tw_laser` | Laserturm | Drehbarer Laser-Kopf (`part_laser_turret`) | Drehung & Ausrichtung auf Ziel | Oberer Turm-Drehring | KI separat |
| E10 | `artifactsmith` | Artefaktschmiede | Schwebender Goldring (`part_floating_ring`) | Rotation & Schweben über Kristall-Amboss | Über dem zentralen Kristall-Amboss | Three.js-PBR |
| E10 | `runeworks` | Runenwerkstatt | Schwebender Kristall-Obelisk (`part_floating_crystal`) | Schweben & langsame Rotation | Über dem Runenkreis im Hof | Three.js-PBR |
| E10 | `leywell` | Ley-Brunnen | Kreisende Runen-Monolithen (`part_floating_monoliths`) | Umkreisen & Schweben über Brunnenbecken | Ring über dem Brunnenbecken | Three.js-PBR |

### Feste Objekte (193 von 215)

- **Epoche 1 – Urzeit (20):** Werkzeuglager (`toolstore`), Holzfällerplatz (`lumberjack`), Holzlager (`woodstore`), Kaserne (`b_barracks`), Lager der Krieger (`b_camp`), Schießhaus (`b_range`), Rathaus (`b_townhall`), Lagerfeuer (`campfire`), Hauptgebäude (`hall`), Wohnhaus (`house`), Sammelplatz (`gatherer`), Vorratsgrube (`granary`), Jagdgrund (`hunter`), Steinsammler (`stonecollector`), Steinlager (`stonestore`), Schilfsammler (`reedcutter`), Schilflager (`reedstore`), Holzturm (`tw_wood`), Waffenkammer (`armory_store`), Werkplatz (`workbench`)
- **Epoche 2 – Jungsteinzeit (20):** Köhlerei (`charcoal`), Förster (`forester`), Sägewerk (`sawmill`), Ahnenfeuer (`ancestorfire`), Heilerhütte (`b_hospital`), Lagerhaus (`b_warehouse`), Feld (`field`), Steinofen (`oven`), Brunnen (`well`), Brennofen (`brickkiln`), Lehmgrube (`claypit`), Steinmetz (`mason`), Töpferei (`potworks`), Steinbruch (`quarry`), Fischer (`fisher`), Seilerei (`ropery`), Pferch (`pen`), Gerberei (`tannery`), Rüstmacher (`armorer`), Spitzenmacher (`tipmaker`)
- **Epoche 3 – Bronzezeit (23):** Kupfermine (`coppermine`), Gießerei (`foundry`), Metalllager (`metalstore`), Schmelze (`smelter`), Zinnmine (`tinmine`), Leimsiederei (`glueworks`), Plattenwerk (`platemill`), Stall (`b_stable`), Bibliothek (`library`), Schreiber (`scribe`), Pökelei (`pickling`), Salzsiederei (`saltworks`), Flachsfeld (`flaxfield`), Webstube (`linenweaver`), Schafhirte (`shepherd`), Weberei (`weaver`), Bogenturm (`tw_bow`), Scheune (`barn`), Viehweide (`cattle`), Hühnerhof (`chickens`), Ochsenzucht (`oxpasture`), Bogenbauer (`bowyer`), Pfeilmacher (`fletcher`)
- **Epoche 4 – Eisenzeit (Antike) (32):** Rennofen (`bloomery`), Wagnerei (`cartwright`), Schmiede (`forge`), Goldmine (`goldmine`), Goldwäsche (`goldpan`), Eisenmine (`ironmine`), Münzprägung (`mint`), Wegebau (`roadworks`), Zeugschmiede (`toolsmith`), Schatzkammer (`treasury`), Bleimine (`leadmine`), Bleihütte (`leadsmelter`), Zimmerei (`carpentry`), Kriegsschmiede (`b_smithy`), Werkstatt (`b_workshop`), Pilgerweg (`pilgrims`), Priesterhaus (`priests`), Schrein (`shrine`), Tempel (`temple`), Lyzeum (`university`), Bäckerei (`bakery`), Siederei (`potashworks`), Räucherei (`smokehouse`), Bildhauer (`artists`), Festplatz (`festivals`), Marmorbruch (`marblequarry`), Marmorlager (`marblestore`), Steinschleiferei (`polisher`), Volksbildung (`schools`), Theater (`theater`), Pyramide (`w_pyramid`), Waffenschmiede (`weaponsmith`)
- **Epoche 5 – Mittelalter (20):** Stahlschmiede (`steelworks`), Gestüt (`stud`), Glockengießerei (`bellfoundry`), Stahllager (`steelstore`), Kathedrale (Wunder) (`w_cathedral`), Böttcherei (`cooperage`), Pechsiederei (`pitchworks`), Belagerungswerkstatt (`siegeworks`), Apotheke (`apothecary`), Haferfeld (`oatfield`), Kalkofen (`limekiln`), Mörtelmischer (`mortarmixer`), Färbergarten (`dyegarden`), Färberei (`dyeworks`), Kloster mit Skriptorium (`monastery`), Pergamenterei (`parchmentworks`), Schäferei (`sheepfarm`), Feuerturm (`tw_fire`), Bogner (`bowmaker`), Plattnerei (`platery`)
- **Epoche 6 – Renaissance (14):** Dom (Wunder) (`w_dome`), Tintenküche (`inkworks`), Brauerei (`brewery`), Glashütte (`glassworks`), Schleiferei (`lensgrinder`), Druckerei (`printer`), Kanonenturm (`tw_cannon`), Werft (`shipyard`), Kanonengießerei (`cannonfoundry`), Büchsenmacherei (`gunsmith`), Pulvermagazin (`magazinestore`), Pulvermühle (`powdermill`), Salpetersiederei (`saltpeterworks`), Schwefelgrube (`sulfurpit`)
- **Epoche 7 – Industrialisierung (15):** Förderband (`conveyor`), Depot (`depotstore`), Maschinenbau (`factory`), Lokwerk (`locoworks`), Kessel (`steamengine`), Palast (Wunder) (`w_palace`), Bessemer-Werk (`bessemer`), Kokerei (`cokery`), Walzwerk (`rollingmill`), Konservenfabrik (`cannery`), Chemiefabrik (`chemfactory`), Steinbrecher (`gravelcrusher`), Munitionsfabrik (`ammofactory`), Waffenfabrik (`armsfactory`), Ballonhalle (`balloonhall`)
- **Epoche 8 – Moderne (14):** Motorenwerk (`engineworks`), Fahrzeugwerk (`vehicleworks`), Kabelwerk (`cableworks`), Elektronikwerk (`electronicsworks`), Elektrowerk (`electroworks`), Kraftwerk (`powerplant`), Drahtzieherei (`wiredrawing`), Chemiewerk (`chemworks`), Kühlhaus (`coldstore`), Pharmawerk (`pharmaworks`), Reifenwerk (`tireworks`), Raffinerie (`refinery`), Teslaturm (`tw_tesla`), Tanklager (`tankstore`)
- **Epoche 9 – Zukunft (19):** Nanolabor (`nanolab`), Recyclinganlage (`recycling`), Roboterwerk (`robotworks`), Akkufabrik (`batteryworks`), Chipfabrik (`chipfab`), Lithiummine (`lithiummine`), Optikwerk (`opticsworks`), Reinraum (`siliconworks`), Fusionsreaktor (`fusion`), Solarwerk (`solarworks`), KI-Labor (`ailab`), Rechenzentrum (`datacenter`), Ethikrat (`ethicscouncil`), Sandgrube (`sandpit`), Reinlager (`cleanstore`), Treibstoffwerk (`rocketfuel`), Rüstungswerk (`armorworks`), Drohnenwerk (`droneworks`), Raketenwerk (`rocketworks`)
- **Epoche 10 – Zeitalter der Magie und des Glaubens (16):** Bannschmiede (`banesmith`), Kristallzüchterei (`crystalfarm`), Manaquelle (`manaspring`), Kathedrale (`sanctum`), Golemwerk (`golemworks`), Alchemistenlabor (`alchemylab`), Kräutergarten (`herbgarden`), Schattenkessel (`shadowcauldron`), Verfallsgrube (`decaypit`), Akademie (`academy`), Ältestenrat (`elderscouncil`), Höllenschlund (`hellmaw`), Lichtkammer (`lightchamber`), Ritualkreis (`ritualcircle`), Himmelspforte (Wunder) (`w_heavengate`), Höllentor (Wunder) (`w_hellgate`)

---

## 8. Dauer & Speicherplatz auf der RTX 3090

Die Werte für `TRELLIS.2 (conjure3d)` basieren auf echten Messwerten von `conjure3d` auf RTX 3090 / 3090 Ti (24 GB):

| Schritt | Dauer je Gebäude | 3 Probe-Gebäude | Epoche 1–4 (~98 Objekte) | Alle 215 Objekte |
|---|---|---|---|---|
| **3 Bilder (`Z-Image-Turbo`)** | ~12–15 Sek. | ~45 Sek. | ~22 Min. | ~50 Min. |
| **3D `TRELLIS.2` (`--profil draft`)** | ~35–45 Sek. (+ ~45 s Start) | ~3 Min. | ~1,1 Std. | ~2,5 Std. |
| **3D `TRELLIS.2` (`--profil clean`, Standard)** | ~50–180 Sek. (Median ~108 s + ~45 s Start) | ~6 Min. | ~3 Std. | ~6,5 Std. |
| **3D `SPAR3D` (Weg B)** | ~2–4 Sek. | ~15 Sek. | ~6 Min. | ~15 Min. |
| **Mac-Optimierung (`gltf-transform`)** | ~2–5 Sek. | ~10 Sek. | ~5 Min. | ~12 Min. |

> **Wichtiger Hinweis aus `conjure3d` zu Feuer/Glas/Wasser:** Flammen, Glas und Wasser werden von Bild-zu-3D-Modellen manchmal flach oder blass dargestellt (z. B. die Flamme beim Lagerfeuer). Das Holz-/Stein-Bett des Lagerfeuers kommt trotzdem realistisch heraus – die animierte Flamme und das warme Flackerlicht ergänzt später ohnehin unsere Three.js-Szene!

- **Speicherplatz Roh-Daten (PC):** ca. 20–50 MB je Roh-`.glb` (`clean` mit 4096 px PNG-Texturen; alle 215 Objekte ≈ 5–10 GB Rohdaten).
- **Speicherplatz nach Mac-Optimierung (`public/models/ki/`):** ca. **150–350 KB je Gebäude** (Meshopt + WebP ≤ 1024 px) → eine ganze Epoche mit 20–30 Gebäuden liegt bei **~4–8 MB** (weit unter dem 15-MB-Budget!).

---

## 9. Übergabe der fertigen Modelle vom PC zum Mac

**Wichtig:** Die großen Roh-Bilder und unkomprimierten Roh-GLBs gehören **nicht** in Git! Nur die vom Mac komprimierten Modelle landen später in `public/models/`.

Zwei bequeme Wege:
1. **Geteilter Ordner im Heimnetz (am bequemsten):**
   - Auf dem Mac: *Systemeinstellungen → Allgemein → Teilen → Dateifreigabe* einschalten und z. B. den Ordner `ki-transfer` freigeben.
   - Auf dem PC: Im Explorer `\\<Mac-Name>.local\ki-transfer` öffnen (oder als Netzlaufwerk `Z:` verbinden) und `C:\ki-ausgabe\modelle\*.glb` sowie `manifest.json` hineinkopieren.
2. **USB-Stick (Fallback):**
   - Ordner `C:\ki-ausgabe\modelle\` auf USB-Stick kopieren und am Mac in `.tmp/ki-roh/` ablegen (`.tmp/` ist in `.gitignore`).

---

## 10. Übernahme & Komprimierung auf dem Mac (`gltf-transform`)

Sobald die Roh-`.glb`-Dateien auf dem Mac liegen (z. B. in `.tmp/ki-roh/`):

```bash
# Erst als Test nach .tmp/ki-test/ (ändert noch nichts im Spiel):
npx tsx scripts/ki-modelle/uebernehmen.ts --quelle .tmp/ki-roh --ziel .tmp/ki-test

# Für den echten Einbau nach public/models/ki/:
npx tsx scripts/ki-modelle/uebernehmen.ts --quelle .tmp/ki-roh --ziel public/models/ki

# Optional kleinere Texturen (512 px) für besonders schlanke Epochen-Pakete:
npx tsx scripts/ki-modelle/uebernehmen.ts --quelle .tmp/ki-roh --ziel public/models/ki --max-tex 512

# Optional KTX2-Texturen (erfordert installiertes 'toktx' / KTX-Software auf dem Mac):
npx tsx scripts/ki-modelle/uebernehmen.ts --quelle .tmp/ki-roh --ziel public/models/ki --textur ktx2
```

Das Skript:
- zentriert jedes Modell auf `(0, 0)` und stellt es exakt auf den Boden (`y = 0`),
- vereinfacht die Dreiecke auf das Ziel aus `gebaeude.json` (6.000–14.000 Dreiecke je nach Größe bzw. den Wert aus dem PC-Manifest),
- verkleinert Texturen auf max. **512 px** und komprimiert sie als **WebP** (Qualität 78, direkt von Three.js & allen Mobilbrowsern ohne Extra-Decoder ladbar!) oder optional **KTX2**,
- packt die Geometrie mit **Meshopt** (`EXT_meshopt_compression`, 12/8/11-Bit Quantisierung),
- erzeugt für jedes übernommene Modell automatisch das passende **LOD1** unter `<ziel>/lod/<id>.glb` (~4.000 Dreiecke, ~24 KB, optional abschaltbar per `--ohne-lod`),
- gibt eine übersichtliche Tabelle (Vorher, LOD0, LOD1, Dreiecke, Status) aus.

### Was das Spiel daraus macht (seit 0.14.2, erweitert in Phase 6.5)

- `uebernehmen.ts` schreibt zusätzlich `public/models/ki/modelle.json` mit allen Modellen im Zielordner sowie `"lod": "lod/"`.
- **Nachoptimierung & LOD1-Neuaufbau (`scripts/ki-modelle/optimieren.ts`):**
  ```bash
  # Alle Modelle in public/models/ki/ nachoptimieren (Meshopt 12/8/11-Bit, UV-treu) und LOD1 unter lod/ neu erzeugen:
  npx tsx scripts/ki-modelle/optimieren.ts --quelle public/models/ki --ziel public/models/ki
  ```
  - **LOD0 (`public/models/ki/<id>.glb`):** 100 % UV-treu mit 512 px WebP + Meshopt (Ø 338 KB, alle 215 Modelle zusammen 71,0 MB statt 129,0 MB; jede einzelne Epoche samt Grundlage klar unter 15 MB).
  - **LOD1 (`public/models/ki/lod/<id>.glb`):** Bäckt die BaseColor-Textur mit 3×3-Gutter-Filter linear in `COLOR_0`, übernimmt die echte Durchschnitts-Rauheit/Metalligkeit, verschweißt UV-Naht-Vertices nach Position zu einem wasserdichten Netz und vereinfacht mit `MeshoptSimplifier.simplifyWithAttributes` (ohne `simplifySloppy`) auf ~3.900 Dreiecke (Ø 24 KB, alle 215 Modelle zusammen 5,11 MB).
- Die Karte (`src/map3d/ki.ts`, `src/map3d/main.ts`) lädt nur gebaute Plätze, priorisiert nach Sichtfeld und Kamera-Nähe (Rest im Leerlauf) und wählt LOD0/LOD1 nach **projizierter Bildschirmgröße**: in den Ansichten **Kern** und **Stadt** sowie im nahen Vordergrund der **Ring**-Ansicht stehen alle sichtbaren Gebäude in LOD0; nur wirklich kleine/ferne Gebäude im Hintergrund der Ring-Ansicht sowie der **Sparmodus (`?spar=1`)** nutzen LOD1. **Fehlt ein LOD1**, fällt `ki.ts` automatisch und nahtlos auf **LOD0** zurück. Im Sparmodus werden alle geladenen LOD1-Gebäude je räumlichem Chunk in ein gemeinsames Material zusammengefasst.
- Steht ein Modell falsch herum oder wirkt zu groß/klein, in `modelle.json` beim Modell z. B. `{ "drehung": 90, "groesse": 0.85 }` eintragen. Diese Werte bleiben beim nächsten Übernehmen und Optimieren erhalten.
- Stufen-Varianten heißen `<id>_s2.glb` / `<id>_s3.glb` und werden ab der passenden Stufe genommen.
- Zum Vergleich ohne KI-Modelle: `karte.html?ki=0`.

---

## 11. Typische Fehler & schnelle Lösungen

| Problem | Ursache | Lösung |
|---|---|---|
| `OUT OF GPU MEMORY` / `CUDA out of memory` bei `conjure3d` | Anderes Programm (Spiel, Browser mit Hardwarebeschleunigung) belegt VRAM, oder ein sehr detailreiches Objekt knackt 24 GB | Browser/Spiele schließen; zuerst `--chunk-norm` testen (`--chunk-norm 1048576` spart ~1 GiB bei identischen Bytes) oder `--profil draft` wählen. Seit 16.12. holt `erzeugen.py` fehlende Gebäude nach dem Lauf automatisch einzeln nach: frischer Prozess, dann Form-Auflösung 512, zuletzt `draft` (abschalten mit `--ohne-nachversuch`). Die Gründe je Gebäude stehen in `modelle/fehlend.txt`. |
| `401 Unauthorized` / `GatedRepoError` | Hugging-Face-Freischaltung für `DINOv3` (Weg A) oder `SPAR3D` (Weg B) fehlt noch | Weg A: statt zu warten DINOv3 über die freie Kopie holen (A6b). Weg B: auf der Hugging-Face-Modellseite *„Agree and access“* klicken, dann `hf auth login`. |
| `STOP: … hat SHA-256 …, erwartet …` bzw. `beginnt mit …, nicht mit 8aa4cbdd` bei `dinov3_lokal.py` | Download abgebrochen (bzw. Meta-Link abgelaufen) | Datei im Hugging-Face-Cache bzw. die Meta-Datei löschen und `umwandeln` neu starten. |
| `STOP: … wurde für DINOv3-Stand … erstellt` bei `dinov3_lokal.py` | `conjure3d` wurde aktualisiert und pinnt einen neuen DINOv3-Stand | `dinov3_lokal.py umwandeln` erneut ausführen. |
| `STOP: under 20 GB free` bei `setup.sh` | Zu wenig freier Speicher auf der WSL2-Festplatte | Platz schaffen oder in `conjure3d/config.env` Pfade auf eine größere Platte legen. |
| `RAM GUARD` stoppt `setup.sh env` | Paralleles CUDA-Kompilieren braucht kurzzeitig viel RAM | In `config.env` `export MAX_JOBS=1` setzen und `setsid -w bash trellis2/setup.sh env` erneut starten (davor ggf. unfertiges `$T2_VENV` löschen). |
| `STOP: nvdiffrast or nvdiffrec can be imported` | Verbotenes NVIDIA-Paket im `conjure3d`-venv | `conjure3d`-venv nie von Hand verändern; immer sauber mit `trellis2/setup.sh env` neu aufbauen. |
| `torch.cuda.is_available() == False` | CPU-PyTorch installiert oder Windows-NVIDIA-Treiber veraltet | Aktuellen Windows-NVIDIA-Treiber installieren; für Bild-venv PyTorch mit `--index-url https://download.pytorch.org/whl/cu128` installieren. |
| `ExecutionPolicy` Fehler in PowerShell | Windows blockiert lokale `.ps1`-Skripte | Einmalig `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned` ausführen. |
| Gebäude hat unsaubere Rückseite / schwebende Teile | Vorlagenbild war zu frontal oder hatte starken Boden-Schatten | Anderen Bild-Vorschlag (`v2`/`v3`) wählen oder anderen `--seed` testen (verschiedene Seeds erzeugen bei TRELLIS.2 deutlich verschiedene Rückseiten!). |
| Modelle nach `uebernehmen.ts` viel zu groß (100k–300k Dreiecke, mehrere MB, Status `GROSS`/`TRIS >`) | conjure3d backt die Textur bei `clean` auf 500 000 Dreiecke; das zerstückelte UV-Layout lässt sich danach nicht sauber verkleinern (Nähte blockieren, Erzwingen verschmiert die Textur) | Auf dem PC mit `--dreiecke 12000` neu erzeugen: dann backt conjure3d die Textur direkt auf das kleine Modell (16.12.2026). |
| `toktx not found` bei `--textur ktx2` auf dem Mac | Khronos KTX-Software nicht installiert | Standard `--textur webp` nutzen (läuft sofort!) oder `KTX-Software` von [github.com/KhronosGroup/KTX-Software/releases](https://github.com/KhronosGroup/KTX-Software/releases) installieren. |

---

## 12. Quellen & Lizenz-Nachweise

- Tongyi-MAI `Z-Image-Turbo` (Apache 2.0): https://huggingface.co/Tongyi-MAI/Z-Image-Turbo
- Black Forest Labs `FLUX.2-klein-4B` (Apache 2.0): https://huggingface.co/black-forest-labs/FLUX.2-klein-4B
- `memgrafter/conjure3d` (MIT, inkl. `trellis2/setup.sh`, `trellis2/run.py`, Patches & Lizenz-Audit): https://github.com/memgrafter/conjure3d
- `memgrafter/uvrast` (MIT-Ersatz für `nvdiffrast`): https://github.com/memgrafter/uvrast
- `memgrafter/trianglebvh` (MIT-Ersatz für `cubvh`): https://github.com/memgrafter/trianglebvh
- `ZhengPeng7/BiRefNet` (MIT): https://github.com/ZhengPeng7/BiRefNet und https://huggingface.co/ZhengPeng7/BiRefNet
- Microsoft `TRELLIS.2` (MIT): https://github.com/microsoft/TRELLIS.2
- Meta `DINOv3` Lizenz & Modellseite: https://huggingface.co/facebook/dinov3-vitl16-pretrain-lvd1689m
- Freie DINOv3-Kopie (DINOv3 License): https://huggingface.co/timm/vit_large_patch16_dinov3.lvd1689m
- Meta `DINOv3` eigener Download (Formular) & Code: https://ai.meta.com/resources/models-and-libraries/dinov3-downloads/ und https://github.com/facebookresearch/dinov3
- Umwandlung Meta → transformers (Apache 2.0, Vorlage für `dinov3_lokal.py`): https://github.com/huggingface/transformers/blob/main/src/transformers/models/dinov3_vit/convert_dinov3_vit_to_hf.py
- Stability AI `SPAR3D` & Community License: https://github.com/Stability-AI/stable-point-aware-3d und https://stability.ai/community-license
- Tencent `Hunyuan3D 2.1` Lizenz (EU-Ausschluss): https://huggingface.co/tencent/Hunyuan3D-2.1
- `glTF-Transform` (MIT): https://gltf-transform.dev/
