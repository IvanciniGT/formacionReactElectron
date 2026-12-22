#!/usr/bin/env bash
# Lo que ejecuta la imagen de pruebas.
#
#   pruebas unitarias | integracion | sistema | sonar  [--tag=@Componente ...]
#
# El TIPO de prueba lo dice el nombre del proyecto, que es la convención del backend:
#
#   X.Pruebas               unitarias    (con su umbral de cobertura)
#   X.Pruebas.Integracion   integración  necesitan PostgreSQL: CADENA_BBDD_PRUEBAS
#   X.Pruebas.Sistema       sistema      necesitan el servidor arrancado: URL_BACKEND
#
# Y a QUÉ COMPONENTES ejercita lo dicen sus etiquetas: el Etiquetas.cs de cada proyecto y
# las @etiquetas de los .feature. Con --tag se pasan solo las pruebas que llevan alguna de
# las etiquetas pedidas: las que puede haber roto un cambio en esos componentes.
set -euo pipefail
cd /fuentes/backend

tipo="${1:-}"; shift || true
etiquetas=()
for argumento in "$@"; do
  case "${argumento}" in
    --tag=@*) etiquetas+=("${argumento#--tag=@}") ;;
    *) echo "No entiendo «${argumento}». Las etiquetas van así: --tag=@Apuestas.Dominio"; exit 2 ;;
  esac
done

proyectos() { find . -name "*.$1.csproj" -not -path "*/artifacts/*" | sort; }

# ¿Lleva este proyecto alguna de las etiquetas pedidas? Los que no llevan ninguna ni se
# lanzan: no hay nada suyo que pasar, y su cobertura saldría a cero.
lleva_etiqueta() {
  local carpeta; carpeta="$(dirname "$1")"
  for etiqueta in "${etiquetas[@]}"; do
    grep --quiet --fixed-strings "\"Category\", \"${etiqueta}\"" "${carpeta}/Etiquetas.cs" 2> /dev/null && return 0
    grep --quiet --recursive --include='*.feature' --extended-regexp "@${etiqueta//./\\.}( |\$)" "${carpeta}" && return 0
  done
  return 1
}

# Uno a uno y sin parar en el primero que falle: se quiere ver el resultado de todos.
probar() {
  local fallos=0 lanzados=0 filtro=()
  if [ "${#etiquetas[@]}" -gt 0 ]; then
    local condiciones; condiciones="$(printf 'Category=%s|' "${etiquetas[@]}")"
    filtro=(--filter "${condiciones%|}")
  fi
  for proyecto in $(proyectos "$1"); do
    if [ "${#etiquetas[@]}" -gt 0 ] && ! lleva_etiqueta "${proyecto}"; then continue; fi
    echo "════ ${proyecto}"
    lanzados=$((lanzados + 1))
    dotnet test "${proyecto}" --configuration Release --no-build "${filtro[@]}" || fallos=$((fallos + 1))
  done
  [ "${lanzados}" -gt 0 ] || echo "Ninguna prueba de este tipo lleva esas etiquetas: nada que pasar."
  [ "${fallos}" -eq 0 ] || { echo "Proyectos de pruebas con fallos: ${fallos}"; exit 1; }
}

# El análisis en SonarQube, un proyecto de Sonar por componente (su clave está en el
# .gitlab-ci.yml del componente, que es quien la decide). El scanner de .NET envuelve una
# compilación: begin, compilar, pruebas (para la cobertura), end. El quality gate se
# espera: si no se cumple, esto falla.
analizar() {
  : "${SONAR_TOKEN:?Falta SONAR_TOKEN}" "${SONAR_HOST_URL:?Falta SONAR_HOST_URL}"
  local analizados=0 fallos=0
  for ci in $(find . -mindepth 3 -maxdepth 3 -name .gitlab-ci.yml | sort); do
    local carpeta componente clave
    carpeta="$(dirname "${ci}")"
    componente="$(echo "${carpeta#./}" | tr / .)"          # Apuestas/Dominio → Apuestas.Dominio
    if [ "${#etiquetas[@]}" -gt 0 ] && [[ " ${etiquetas[*]} " != *" ${componente} "* ]]; then continue; fi
    clave="$(sed -n 's/^ *SONAR_PROJECT_KEY: *//p' "${ci}")"
    # Un componente que todavía es solo el andamiaje no tiene nada que analizar, y el
    # scanner lo da por error.
    if [ -z "$(find "${carpeta}/src" -name '*.cs' -not -path '*/artifacts/*' -print -quit 2> /dev/null)" ]; then
      echo "──── ${componente}: sin código todavía, no se analiza"; continue
    fi
    echo "════ ${componente} → ${clave}"
    analizados=$((analizados + 1))
    (
      cd "${carpeta}"
      dotnet-sonarscanner begin \
        /k:"${clave}" \
        /d:sonar.host.url="${SONAR_HOST_URL}" \
        /d:sonar.token="${SONAR_TOKEN}" \
        /d:sonar.cs.opencover.reportsPaths="artifacts/cobertura/*/coverage.opencover.xml" \
        /d:sonar.exclusions="artifacts/**" \
        /d:sonar.issue.ignore.multicriteria=todo-cs,todo-xml,nombres \
        /d:sonar.issue.ignore.multicriteria.todo-cs.ruleKey=csharpsquid:S1135 \
        /d:sonar.issue.ignore.multicriteria.todo-cs.resourceKey="**/*" \
        /d:sonar.issue.ignore.multicriteria.todo-xml.ruleKey=xml:S1135 \
        /d:sonar.issue.ignore.multicriteria.todo-xml.resourceKey="**/*" \
        /d:sonar.issue.ignore.multicriteria.nombres.ruleKey=csharpsquid:S927 \
        /d:sonar.issue.ignore.multicriteria.nombres.resourceKey="**/*" \
        /d:sonar.qualitygate.wait=true
      # Entera y desde cero: el scanner solo ve lo que se compila entre begin y end.
      dotnet build ./*.slnx --configuration Release --no-incremental
      for proyecto in $(find tests -name "*.Pruebas.csproj" 2> /dev/null | sort); do
        dotnet test "${proyecto}" --configuration Release --no-build
      done
      dotnet-sonarscanner end /d:sonar.token="${SONAR_TOKEN}"
    ) || { fallos=$((fallos + 1)); echo "✗ ${componente}: el análisis ha fallado"; }
  done
  # Sin parar en el primero, como las pruebas: se quiere el resultado de todos.
  [ "${fallos}" -eq 0 ] || { echo "Componentes con el análisis fallido: ${fallos}"; exit 1; }
  [ "${analizados}" -gt 0 ] || echo "Ningún componente con esas etiquetas: nada que analizar."
}

case "${tipo}" in
  sonar) analizar ;;
  compilar)
    for sufijo in Pruebas Pruebas.Integracion Pruebas.Sistema; do
      for proyecto in $(proyectos "${sufijo}"); do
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
  *) echo "Uso: pruebas unitarias | integracion | sistema | sonar  [--tag=@Componente ...]"; exit 2 ;;
esac
