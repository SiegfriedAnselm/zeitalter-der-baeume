<#
.SYNOPSIS
  PowerShell-Helfer für die lokale KI-3D-Pipeline auf dem Windows-PC (RTX 3090).
  Leitet bei -Engine trellis2 (Standard, Weg A) automatisch an WSL2 (Ubuntu) mit
  ~/ki-3d/venv-bilder + memgrafter/conjure3d weiter, oder startet bei -Engine spar3d / -Nativ
  direkt die Windows-Python-Umgebung (C:\ki-3d\.venv).

.EXAMPLE
  .\scripts\ki-modelle\erzeugen.ps1 -Test
.EXAMPLE
  .\scripts\ki-modelle\erzeugen.ps1 -Nur campfire,bloomery,bakery -Modus bilder -Varianten 3
.EXAMPLE
  .\scripts\ki-modelle\erzeugen.ps1 -Nur campfire,bloomery,bakery -Modus 3d -Engine trellis2 -Profil clean
.EXAMPLE
  .\scripts\ki-modelle\erzeugen.ps1 -Nur campfire,bloomery,bakery -Modus 3d -Engine spar3d
.EXAMPLE
  .\scripts\ki-modelle\erzeugen.ps1 -Epoche 1-4 -Bauart fest -Modus bilder -Varianten 3
#>

param(
    [string]$Nur = "",
    [string]$Epoche = "",
    [string]$Kette = "",
    [string]$Kategorie = "",
    [ValidateSet("", "vorhanden", "geplant")]
    [string]$Status = "",
    [ValidateSet("", "fest", "beweglich")]
    [string]$Bauart = "",
    [ValidateSet("bilder", "3d", "beides")]
    [string]$Modus = "beides",
    [int]$Varianten = 3,
    [int]$Seed = 42,
    [ValidateSet("z-image-turbo", "flux2-klein", "flux1-schnell", "sdxl")]
    [string]$BildModell = "z-image-turbo",
    [ValidateSet("trellis2", "spar3d")]
    [string]$Engine = "trellis2",
    [ValidateSet("draft", "clean", "best")]
    [string]$Profil = "clean",
    [int]$ChunkNorm = 0,
    [string]$Ausgabe = "C:\ki-ausgabe",
    [string]$ConjurePfad = "~/ki-3d/conjure3d",
    [string]$Spar3dPfad = "C:\ki-3d\spar3d",
    [string]$WindowsVenv = "C:\ki-3d\.venv\Scripts\python.exe",
    [string]$WslDistro = "Ubuntu-24.04",
    [switch]$MitStufen,
    [switch]$Ueberschreiben,
    [switch]$Test,
    [switch]$Nativ
)

$ErrorActionPreference = "Stop"
$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$PyScript = Join-Path $ScriptDir "erzeugen.py"

function Convert-WinToWslPath([string]$WinPath) {
    $full = [System.IO.Path]::GetFullPath($WinPath)
    $drive = $full.Substring(0, 1).ToLower()
    $rest = $full.Substring(2).Replace("\", "/")
    return "/mnt/$drive$rest"
}

$useWsl = (-not $Nativ) -and ($Engine -eq "trellis2") -and (Get-Command wsl -ErrorAction SilentlyContinue)

$pyArgs = @()
if ($Nur) { $pyArgs += @("--nur", $Nur) }
if ($Epoche) { $pyArgs += @("--epoche", $Epoche) }
if ($Kette) { $pyArgs += @("--kette", $Kette) }
if ($Kategorie) { $pyArgs += @("--kategorie", $Kategorie) }
if ($Status) { $pyArgs += @("--status", $Status) }
if ($Bauart) { $pyArgs += @("--bauart", $Bauart) }
$pyArgs += @("--modus", $Modus, "--varianten", "$Varianten", "--seed", "$Seed", "--bild-modell", $BildModell, "--engine", $Engine)
if ($MitStufen) { $pyArgs += "--mit-stufen" }
if ($Ueberschreiben) { $pyArgs += "--ueberschreiben" }
if ($Test) { $pyArgs += "--test" }

if ($useWsl) {
    $wslScript = Convert-WinToWslPath $PyScript
    $wslOut = Convert-WinToWslPath $Ausgabe
    $pyArgs += @("--ausgabe", $wslOut, "--conjure-pfad", $ConjurePfad, "--profil", $Profil)
    if ($ChunkNorm -gt 0) { $pyArgs += @("--chunk-norm", "$ChunkNorm") }
    $escaped = ($pyArgs | ForEach-Object { "'" + ($_ -replace "'", "'\''") + "'" }) -join " "
    $bashCmd = "if [ -f ~/ki-3d/venv-bilder/bin/activate ]; then source ~/ki-3d/venv-bilder/bin/activate; fi && python3 '$wslScript' $escaped"
    Write-Host "Starte in WSL2 ($WslDistro)..." -ForegroundColor Cyan
    & wsl -d $WslDistro -- bash -lc $bashCmd
    exit $LASTEXITCODE
}
else {
    $pythonExe = if (Test-Path $WindowsVenv) { $WindowsVenv } else { "python" }
    $pyArgs += @("--ausgabe", $Ausgabe, "--spar3d-pfad", $Spar3dPfad)
    Write-Host "Starte nativ unter Windows mit $pythonExe..." -ForegroundColor Cyan
    & $pythonExe $PyScript @pyArgs
    exit $LASTEXITCODE
}
