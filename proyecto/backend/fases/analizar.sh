#!/usr/bin/env bash
# Fase de calidad · Análisis estático en SonarQube, con la cobertura de las unitarias. Si
# el quality gate no se cumple, falla.
#
#   backend/fases/analizar.sh                    todo, en el SonarQube local
#   backend/fases/analizar.sh --tag=@…           solo esos componentes
#
# Va SIEMPRE al SonarQube local de ci/jenkins (lo levanta ci/jenkins/arrancar.sh, que deja
# su token en ci/jenkins/.env), aunque en la terminal haya SONAR_HOST_URL y SONAR_TOKEN de
# otro servidor: tenerlas definidas no es pedir que se use. Para otro servidor hay que
# decirlo: SONAR_DEL_ENTORNO=si, y entonces sí se usan esas dos variables.
#
# SonarQube Community guarda una sola rama por proyecto: en el pipeline esto es de develop.
source "$(dirname "$0")/comun.sh"

if [ "${SONAR_DEL_ENTORNO:-no}" != si ]; then
  # El análisis corre en un contenedor: el SonarQube local es, para él, un puerto de la máquina.
  export SONAR_HOST_URL="http://host.docker.internal:9000"
  SONAR_TOKEN="$(sed -n 's/^SONAR_TOKEN_LOCAL=//p' ci/jenkins/.env 2> /dev/null || true)"
  [ -n "${SONAR_TOKEN}" ] || { echo "No hay SonarQube local preparado: lanza ci/jenkins/arrancar.sh"; exit 1; }
fi
: "${SONAR_TOKEN:?Indica el token de SonarQube en SONAR_TOKEN}"
export SONAR_TOKEN

echo "Análisis en ${SONAR_HOST_URL}"
construir pruebas
# -e sin valor: la variable pasa al contenedor sin escribir el token en la orden.
# --add-host: en Linux «host.docker.internal» no existe si no se pide.
docker run --rm -e SONAR_TOKEN -e SONAR_HOST_URL --add-host=host.docker.internal:host-gateway \
  "apuestas-backend-pruebas:${VERSION}" sonar "$@"
