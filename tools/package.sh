#!/usr/bin/env bash
# Empacota a extensão Chroma em dist/chroma-<versão>.zip
# Inclui apenas o necessário para a Chrome Web Store: manifest.json, icons/ e src/.
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

if [[ ! -f manifest.json ]]; then
  echo "manifest.json não encontrado em $ROOT" >&2
  exit 1
fi

VERSION="$(python3 -c 'import json; print(json.load(open("manifest.json"))["version"])')"
if [[ -z "$VERSION" ]]; then
  echo "Não foi possível ler a versão do manifest.json" >&2
  exit 1
fi

python3 -c 'import json; json.load(open("manifest.json"))' || {
  echo "manifest.json inválido" >&2
  exit 1
}

mkdir -p dist
OUT="dist/chroma-${VERSION}.zip"
rm -f "$OUT"

zip -r -q "$OUT" manifest.json icons src -x "*.DS_Store" -x "__MACOSX/*"

echo "Pacote gerado: $OUT"
echo "Conteúdo:"
unzip -l "$OUT"
