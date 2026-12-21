#!/usr/bin/env bash
# Lo que ejecuta la imagen de pruebas. El tipo de prueba lo dice el nombre del proyecto,
# que es la convención de todo el backend:
#
#   X.Pruebas               unitarias    (con su umbral de cobertura)
#   X.Pruebas.Integracion   integración  necesitan PostgreSQL: CADENA_BBDD_PRUEBAS
#   X.Pruebas.Sistema       sistema      necesitan el servidor arrancado: URL_BACKEND
set -euo pipefail
cd /fuentes/backend

proyectos() { find . -name "*.$1.csproj" -not -path "*/artifacts/*" | sort; }

# Uno a uno y sin parar en el primero que falle: se quiere ver el resultado de todos.
probar() {
  local fallos=0
  for proyecto in $(proyectos "$1"); do
    echo "════ ${proyecto}"
    dotnet test "${proyecto}" --configuration Release --no-build || fallos=$((fallos + 1))
  done
  [ "${fallos}" -eq 0 ] || { echo "Proyectos de pruebas con fallos: ${fallos}"; exit 1; }
}

case "${1:-}" in
  compilar)
    for tipo in Pruebas Pruebas.Integracion Pruebas.Sistema; do
      for proyecto in $(proyectos "${tipo}"); do
        dotnet build "${proyecto}" --configuration Release
      done
    done
    ;;
  unitarias)   probar Pruebas ;;
  integracion) probar Pruebas.Integracion ;;
  sistema)
    echo "Esperando al servidor en ${URL_BACKEND}…"
    for _ in $(seq 1 60); do
      curl --silent --fail "${URL_BACKEND}/salud" > /dev/null && break
      sleep 2
    done
    probar Pruebas.Sistema
    ;;
  *) echo "Uso: pruebas unitarias | integracion | sistema"; exit 2 ;;
esac
