#!/usr/bin/env bash
# Fase 2 · Pruebas unitarias, con su umbral de cobertura. No necesitan nada al lado.
#   backend/fases/probar-unitarias.sh --tag=@…   solo las de esos componentes
source "$(dirname "$0")/comun.sh"
construir pruebas
docker run --rm "apuestas-backend-pruebas:${VERSION}" unitarias "$@"
