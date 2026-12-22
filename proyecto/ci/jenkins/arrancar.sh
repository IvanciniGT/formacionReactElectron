#!/usr/bin/env bash
# Levanta la integración continua local (Jenkins y SonarQube) y la deja lista para usar.
#
# Un SonarQube recién creado no tiene token con el que analizar y obliga a cambiar la
# clave de admin. Esto lo hace una vez: cambia la clave, crea un token de análisis y lo
# guarda en .env, de donde lo cogen Jenkins y las fases (*/fases/analizar.sh). Se puede
# lanzar las veces que haga falta: si el token guardado sigue valiendo, no toca nada.
#
#   SONAR_CLAVE   la clave que se le pone a admin (por defecto, Formacion-2026!)
set -euo pipefail
cd "$(dirname "$0")"

SONAR="http://localhost:${PUERTO_SONAR:-9000}"
CLAVE="${SONAR_CLAVE:-Formacion-2026!}"
compose() { docker compose "$@"; }

compose up --detach --build sonarqube bbdd-sonarqube

echo "Esperando a SonarQube en ${SONAR} (la primera vez tarda un par de minutos)…"
for _ in $(seq 1 120); do
  curl --silent --max-time 3 "${SONAR}/api/system/status" | grep --quiet '"status":"UP"' && break
  sleep 3
done
curl --silent --max-time 3 "${SONAR}/api/system/status" | grep --quiet '"status":"UP"' \
  || { compose logs --tail 30 sonarqube; echo "SonarQube no ha arrancado."; exit 1; }

token="$(sed -n 's/^SONAR_TOKEN_LOCAL=//p' .env 2> /dev/null || true)"
vale() { [ -n "${token}" ] && curl --silent --user "${token}:" "${SONAR}/api/authentication/validate" | grep --quiet '"valid":true'; }

if ! vale; then
  # La clave de fábrica solo existe la primera vez; si ya se cambió, esto no hace nada.
  curl --silent --output /dev/null --user "admin:admin" --request POST "${SONAR}/api/users/change_password" \
    --data-urlencode "login=admin" --data-urlencode "previousPassword=admin" --data-urlencode "password=${CLAVE}"
  # Un token solo se ve al crearlo: si había uno con este nombre, se sustituye.
  curl --silent --output /dev/null --user "admin:${CLAVE}" --request POST "${SONAR}/api/user_tokens/revoke" --data-urlencode "name=integracion-continua"
  token="$(curl --silent --user "admin:${CLAVE}" --request POST "${SONAR}/api/user_tokens/generate" \
      --data-urlencode "name=integracion-continua" --data-urlencode "type=GLOBAL_ANALYSIS_TOKEN" \
    | sed -n 's/.*"token":"\([^"]*\)".*/\1/p')"
  [ -n "${token}" ] || { echo "No he podido crear el token: ¿es «${CLAVE}» la clave de admin? (SONAR_CLAVE)"; exit 1; }
  ( umask 077; echo "SONAR_TOKEN_LOCAL=${token}" > .env )
  echo "Token de análisis creado y guardado en ci/jenkins/.env"
fi

# Jenkins después: arranca ya con el token.
compose up --detach --build jenkins

echo
echo "  Jenkins     http://localhost:${PUERTO_JENKINS:-8081}   admin / ${JENKINS_CLAVE:-admin}"
echo "  SonarQube   ${SONAR}   admin / ${CLAVE}"
