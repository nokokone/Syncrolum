#!/usr/bin/env bash
# Script Bash (Git Bash / WSL / Linux / macOS) : regénère l'archive ZIP du
# projet Syncrolum. Exclut node_modules, .next, .turbo, coverage.
#
# Usage :
#   ./scripts/create-zip.sh [chemin/du/zip.zip]

set -euo pipefail

OUT="${1:-syncrolum-complete.zip}"
cd "$(dirname "$0")/.."

if [ -f "$OUT" ]; then
  echo "Removing existing $OUT"
  rm -f "$OUT"
fi

# Use git ls-files when available (respects .gitignore automatically), else fall
# back to find.
if command -v git >/dev/null 2>&1 && git rev-parse --git-dir >/dev/null 2>&1; then
  git ls-files -oc --exclude-standard | zip "$OUT" -@
else
  find . \
    -path './node_modules' -prune -o \
    -path './frontend/node_modules' -prune -o \
    -path './frontend/.next' -prune -o \
    -path './.turbo' -prune -o \
    -path './.vercel' -prune -o \
    -path './coverage' -prune -o \
    -path "./$OUT" -prune -o \
    -type f -print \
    | zip "$OUT" -@
fi

echo "✅ ZIP created: $(pwd)/$OUT ($(du -h "$OUT" | cut -f1))"
