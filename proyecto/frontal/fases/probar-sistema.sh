#!/usr/bin/env bash
# Fase 4 · Pruebas de sistema: la consola de Electron entera, construida y arrancada en
# una pantalla virtual, contra el backend de verdad, que se levanta para ellas con su base
# de datos y se tira al acabar.
#
# Necesita la imagen del backend: backend/fases/empaquetar.sh.
# El simulador va parado: con las cuotas moviéndose solas, una apuesta puede llegar tarde.
#   frontal/fases/probar-sistema.sh --tag=@…   solo si el cambio toca a la consola
source "$(dirname "$0")/comun.sh"
construir pruebas
export SIMULADOR_ACTIVO=false
trap 'compose_de_pruebas down --volumes --remove-orphans' EXIT
compose_de_pruebas run --rm frontal-sistema sistema "$@"
