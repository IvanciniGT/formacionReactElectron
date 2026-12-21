#!/usr/bin/env bash
# Fase 6 · Sube la imagen de ejecución al registro, de donde la coge Kubernetes.
#   REGISTRO=registro.ejemplo.es/apuestas VERSION=1.2.3 backend/fases/publicar.sh
# Una imagen «local» no se publica: lo que se despliega tiene que tener versión.
source "$(dirname "$0")/comun.sh"
: "${REGISTRO:?Indica el registro en REGISTRO}"
[ "${VERSION}" != "local" ] || { echo "Indica la versión en VERSION."; exit 1; }
docker tag "apuestas-backend:${VERSION}" "${REGISTRO}/apuestas-backend:${VERSION}"
docker push "${REGISTRO}/apuestas-backend:${VERSION}"
