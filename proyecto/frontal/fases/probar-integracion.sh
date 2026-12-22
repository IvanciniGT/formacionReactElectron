#!/usr/bin/env bash
# Fase 3 · Pruebas de integración: los servicios del frontal (el TCK del catálogo y el de
# boletos) contra el backend de verdad, y la consola contra el disco. El backend se
# levanta para ellas con su base de datos y se tira al acabar.
#
# Necesita la imagen del backend: backend/fases/empaquetar.sh. Aquí no se construye, que
# cada bloque construye lo suyo.
# El simulador va parado: con las cuotas moviéndose solas no hay resultado que esperar.
#   frontal/fases/probar-integracion.sh --tag=@…   solo las de esos componentes
source "$(dirname "$0")/comun.sh"
construir pruebas
export SIMULADOR_ACTIVO=false
trap 'compose_de_pruebas down --volumes --remove-orphans' EXIT
compose_de_pruebas run --rm frontal-integracion integracion "$@"
