#!/usr/bin/env bash
# Fase 3 · Pruebas de integración de los repositorios, contra un PostgreSQL de verdad que
# se levanta para ellas y se tira al acabar.
#   backend/fases/probar-integracion.sh --tag=@…   solo las de esos componentes
source "$(dirname "$0")/comun.sh"
construir pruebas
trap 'compose_de_pruebas down --volumes --remove-orphans' EXIT
compose_de_pruebas run --rm backend-integracion integracion "$@"
