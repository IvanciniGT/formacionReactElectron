#!/usr/bin/env bash
# Lo que ejecuta la imagen de pruebas del frontal.
#
#   unitarias     el verify de cada paquete: tipos, lint, formato, pruebas con cobertura
#                 y, donde las hay, las de sistema contra el backend fake
#   integracion   el TCK del catálogo contra el backend de verdad: URL_BACKEND
set -euo pipefail
cd /fuentes

case "${1:-}" in
  unitarias)
    npm run verify --workspaces --if-present
    ;;
  integracion)
    echo "Esperando al backend en ${URL_BACKEND}…"
    for _ in $(seq 1 60); do
      node -e "fetch(process.argv[1] + '/salud').then(r => process.exit(r.ok ? 0 : 1), () => process.exit(1))" "${URL_BACKEND}" && break
      sleep 2
    done
    npm run integracion --workspace @apuestas-deportivas/catalogo-servicios-impl
    ;;
  *) echo "Uso: pruebas unitarias | integracion"; exit 2 ;;
esac
