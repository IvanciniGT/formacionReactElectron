# Lo que comparten las fases del frontal. No se ejecuta: lo cargan las demás con «source».
set -euo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")/../.."     # proyecto/: el contexto de las imágenes

export VERSION="${VERSION:-local}"

construir() { docker buildx bake --file frontal/docker/docker-bake.hcl "$@"; }

# Las pruebas que necesitan servicios van en un proyecto de compose aparte y sin puertos
# publicados: no chocan con el sistema que se tenga arrancado ni le tocan los datos.
compose_de_pruebas() {
  docker compose --project-name apuestas-pruebas-frontal \
    --file compose.yaml --file compose.pruebas.yaml "$@"
}
