#!/usr/bin/env bash
# Setup für die Cloud-Umgebung „Zeitalter der Bäume“
# (Repo SiegfriedAnselm/zeitalter-der-baeume, Seitenleisten-Sektion „Trees of War“)
set -euo pipefail

# 1) Node 24 – dieselbe Version wie im GitHub-Pages-Workflow
if ! node --version 2>/dev/null | grep -q '^v24\.'; then
  curl -fsSL https://deb.nodesource.com/setup_24.x | sudo -E bash -
  sudo apt-get install -y nodejs
fi

# 2) Abhängigkeiten exakt nach package-lock.json
npm ci

# 3) Chromium für die Puppeteer-Skripte (shots, icons, pwa-check)
if ! command -v chromium >/dev/null && ! command -v chromium-browser >/dev/null; then
  sudo apt-get update
  sudo apt-get install -y chromium || sudo apt-get install -y chromium-browser
fi

# 4) Kurzer Gesundheitscheck: Typprüfung und Tests
npm run typecheck
npm test
