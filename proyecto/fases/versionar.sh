#!/usr/bin/env bash
# Acepta versiones: para cada componente con algo pendiente en su CHANGELOG, calcula la
# versión que le toca, pasa sus entradas de Unreleased a «## [X.Y.Z] - fecha», lo deja todo
# en un commit y pone un tag por componente (Apuestas.RestApi/v1.2.0).
#
#   proyecto/fases/versionar.sh                        todos los que tengan algo pendiente
#   proyecto/fases/versionar.sh Apuestas.RestApi …     solo esos
#   proyecto/fases/versionar.sh --simular [nombres]    dice lo que haría, sin tocar nada
#
# Aceptar una versión es una decisión, no un paso automático: se hace en main, con lo que
# ya ha pasado todas sus pruebas. No sube nada: al acabar dice cómo subirlo.
#
# El commit lleva solo los CHANGELOG.md. Si hay otros cambios sin commitear, se quedan
# como están.
set -euo pipefail
aqui="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "${aqui}/.."

simular=no
if [ "${1:-}" = --simular ]; then simular=si; shift; fi
pedidos=("$@")

pedido() {
  [ "${#pedidos[@]}" -eq 0 ] && return 0
  for nombre in "${pedidos[@]}"; do [ "${nombre}" = "$1" ] && return 0; done
  return 1
}

ficheros=(); etiquetas=(); resumen=""
while IFS= read -r carpeta; do
  [ -f "${carpeta}/CHANGELOG.md" ] || continue
  version() { "${aqui}/version.sh" -C "${carpeta}" "$@"; }
  nombre="$(version nombre)"
  pedido "${nombre}" || continue
  [ "$(version nivel)" != nada ] || continue
  version comprobar > /dev/null
  anterior="$(version ultima)"; nueva="$(version calcular)"
  printf '%-34s %-9s → %s\n' "${nombre}" "${anterior:-ninguna}" "${nueva}"
  if [ "${simular}" = no ]; then
    version formalizar "${nueva}" > /dev/null
    ficheros+=("${carpeta}/CHANGELOG.md")
  fi
  etiquetas+=("${nombre}/v${nueva}")
  resumen="${resumen}${resumen:+, }${nombre} ${nueva}"
done < <("${aqui}/versiones.sh" --carpetas)

if [ "${#etiquetas[@]}" -eq 0 ]; then echo "Nada pendiente: no hay ninguna versión que aceptar."; exit 0; fi
if [ "${simular}" = si ]; then echo "(simulado: no se ha tocado nada)"; exit 0; fi

git add -- "${ficheros[@]}"
git commit --quiet --message "Versiones: ${resumen}" -- "${ficheros[@]}"
for etiqueta in "${etiquetas[@]}"; do
  git tag --annotate "${etiqueta}" --message "${etiqueta}"
done
echo
echo "Hecho: un commit y ${#etiquetas[@]} tags. Para subirlo:"
echo "  git push --follow-tags"
