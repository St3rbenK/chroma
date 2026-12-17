#!/usr/bin/env bash
# Packages the Chroma extension into dist/chroma-<version>.zip
# Includes only what the Chrome Web Store needs: manifest.json, _locales/, icons/ and src/.
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

if [[ ! -f manifest.json ]]; then
  echo "manifest.json not found in $ROOT" >&2
  exit 1
fi

VERSION="$(python3 -c 'import json; print(json.load(open("manifest.json"))["version"])')"
if [[ -z "$VERSION" ]]; then
  echo "Could not read the version from manifest.json" >&2
  exit 1
fi

python3 -c 'import json; json.load(open("manifest.json"))' || {
  echo "invalid manifest.json" >&2
  exit 1
}

mkdir -p dist
OUT="dist/chroma-${VERSION}.zip"
rm -f "$OUT"

zip -r -q "$OUT" manifest.json _locales icons src -x "*.DS_Store" -x "__MACOSX/*"

echo "Package created: $OUT"
echo "Contents:"
unzip -l "$OUT"
