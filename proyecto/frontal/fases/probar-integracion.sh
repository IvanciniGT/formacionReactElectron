#!/usr/bin/env bash
# Fase 3 · Pruebas de integración: el TCK del catálogo contra el backend de verdad, que se
# levanta para ellas con su base de datos y se tira al acabar.
#
# Necesita la imagen del backend: backend/fases/empaquetar.sh. Aquí no se construye, que
# cada bloque construye lo suyo.
# El simulador va parado: con las cuotas moviéndose solas no hay resultado que esperar.
source "$(dirname "$0")/comun.sh"
construir pruebas
export SIMULADOR_ACTIVO=false
trap 'compose_de_pruebas down --volumes --remove-orphans' EXIT
compose_de_pruebas run --rm frontal-integracion
