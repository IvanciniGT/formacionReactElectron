# Lo que comparten las fases del backend. No se ejecuta: lo cargan las demás con «source».
set -euo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")/../.."     # proyecto/: el contexto de las imágenes

export VERSION="${VERSION:-local}"

# La versión del contrato que lleva el servidor es la del openapi.json que hay en el
# repositorio: es el que la imagen implementa. Dentro de la imagen no se puede calcular
# (no hay git ni CHANGELOG), así que se le pasa al compilar.
VERSION_CONTRATO="$(sed -n 's/^ *"version": *"\([^"]*\)".*/\1/p' contratos/Apuestas/Api/openapi.json | head -1)"
export VERSION_CONTRATO

construir() { docker buildx bake --file backend/docker/docker-bake.hcl "$@"; }

# Las pruebas que necesitan servicios van en un proyecto de compose aparte y sin puertos
# publicados: no chocan con el sistema que se tenga arrancado ni le tocan los datos.
compose_de_pruebas() {
  docker compose --project-name apuestas-pruebas-backend \
    --file compose.yaml --file compose.pruebas.yaml "$@"
}
