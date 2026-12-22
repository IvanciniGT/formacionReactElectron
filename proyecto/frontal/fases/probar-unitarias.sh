#!/usr/bin/env bash
# Fase 2 · El verify de cada paquete: tipos, lint, formato y pruebas con cobertura. No
# necesita nada al lado (las de sistema de los paquetes van contra el backend fake).
#   frontal/fases/probar-unitarias.sh --tag=@…   solo las de esos componentes
source "$(dirname "$0")/comun.sh"
construir pruebas
docker run --rm "apuestas-frontal-pruebas:${VERSION}" unitarias "$@"
