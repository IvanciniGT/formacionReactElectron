#!/usr/bin/env bash
# Lo que ejecuta la imagen de pruebas del frontal.
#
#   pruebas unitarias | integracion | sistema | sonar  [--tag=@paquete ...]
#
#   unitarias     el verify de cada paquete: tipos, lint, formato, pruebas con cobertura
#                 y, donde las hay, las de sistema contra el backend fake
#   integracion   cada paquete con lo que tiene al lado de verdad: los servicios contra el
#                 backend de URL_BACKEND, la consola contra el disco
#   sistema       la consola de Electron entera, arrancada en una pantalla virtual, contra
#                 el backend de URL_BACKEND
#   sonar         el análisis en SonarQube de los paquetes que tienen el script «sonar»:
#                 SONAR_TOKEN y SONAR_HOST_URL. Antes mide la cobertura, que es lo que sube
#
# La etiqueta de un paquete es su nombre sin el ámbito: @boleto-estado es
# @apuestas-deportivas/boleto-estado. Con --tag se pasan solo las pruebas de esos paquetes:
# las que puede haber roto un cambio en ellos.
set -euo pipefail
cd /fuentes

AMBITO="@apuestas-deportivas"

# Las pruebas de integración que hay, y los paquetes que intervienen en cada una: el que
# las lanza (el primero) y los que integra.
INTEGRACIONES=(
  "catalogo-servicios-impl catalogo-servicios-api catalogo-servicios-api-pruebas catalogo-modelos-servidor"
  "boleto-servicios-impl boleto-servicios-api api-modelos-servidor"
  "app-consola resguardos-servicios-api"
)

# Las de sistema, igual. La consola junta casi todo el frontal: un cambio en cualquiera de
# esos paquetes puede romperla.
SISTEMAS=(
  "app-consola resguardos-estado resguardos-servicios-api boleto-estado boleto-servicios-impl boleto-servicios-api boleto-componentes catalogo-estado-bueno catalogo-servicios-impl catalogo-servicios-api catalogo-componentes"
)

tipo="${1:-}"; shift || true
etiquetas=()
for argumento in "$@"; do
  case "${argumento}" in
    --tag=@*) etiquetas+=("${argumento#--tag=@}") ;;
    *) echo "No entiendo «${argumento}». Las etiquetas van así: --tag=@boleto-estado"; exit 2 ;;
  esac
done

pedida() {
  [ "${#etiquetas[@]}" -eq 0 ] && return 0
  for etiqueta in "${etiquetas[@]}"; do
    for paquete in "$@"; do [ "${etiqueta}" = "${paquete}" ] && return 0; done
  done
  return 1
}

esperar_al_backend() {
  echo "Esperando al backend en ${URL_BACKEND}…"
  for _ in $(seq 1 60); do
    node -e "fetch(process.argv[1] + '/salud').then(r => process.exit(r.ok ? 0 : 1), () => process.exit(1))" "${URL_BACKEND}" && return 0
    sleep 2
  done
  echo "El backend no ha respondido."; return 1
}

# Lanza el script npm de cada grupo de una tabla cuyo paquete (o alguno de los que
# integra) esté entre las etiquetas pedidas.
#   pasar <script npm> <orden que lo envuelve, o «env»> <grupo>...
pasar() {
  local guion="$1" envoltorio="$2"; shift 2
  local lanzadas=0 grupo
  for grupo in "$@"; do
    read -r -a paquetes <<< "${grupo}"
    pedida "${paquetes[@]}" || continue
    [ "${lanzadas}" -gt 0 ] || esperar_al_backend
    lanzadas=$((lanzadas + 1))
    echo "════ ${paquetes[0]}"
    # shellcheck disable=SC2086  # el envoltorio son varias palabras, a propósito
    ${envoltorio} npm run "${guion}" --workspace "${AMBITO}/${paquetes[0]}"
  done
  [ "${lanzadas}" -gt 0 ] || echo "Ninguna prueba de ese tipo lleva esas etiquetas: nada que pasar."
}

case "${tipo}" in
  unitarias)
    if [ "${#etiquetas[@]}" -eq 0 ]; then
      npm run verify --workspaces --if-present
    else
      paquetes=()
      for etiqueta in "${etiquetas[@]}"; do paquetes+=(--workspace "${AMBITO}/${etiqueta}"); done
      npm run verify "${paquetes[@]}" --if-present
    fi
    ;;
  integracion)
    pasar integracion env "${INTEGRACIONES[@]}"
    ;;
  sistema)
    # Electron necesita una pantalla: xvfb-run le pone una de mentira y la quita al acabar.
    pasar sistema "xvfb-run --auto-servernum" "${SISTEMAS[@]}"
    ;;
  sonar)
    : "${SONAR_TOKEN:?Falta SONAR_TOKEN}"
    # Solo los paquetes que tienen el script «sonar» y, si se piden etiquetas, que estén
    # entre ellas. Uno a uno, porque antes de analizar cada uno se mide su cobertura.
    con_sonar='
      let texto = "";
      process.stdin.on("data", (d) => (texto += d)).on("end", () => {
        const pedidos = process.argv.slice(1);
        const paquetes = JSON.parse(texto)
          .filter((p) => p.scripts && p.scripts.sonar)
          .filter((p) => pedidos.length === 0 || pedidos.includes(p.name.replace(/^@[^/]+\//, "")));
        console.log(paquetes.map((p) => p.location).join("\n"));
      });'
    for carpeta in $(npm query .workspace | node -e "${con_sonar}" "${etiquetas[@]}"); do
      echo "════ ${carpeta}"
      # Si la cobertura no llega al mínimo, aquí no se corta: eso lo juzgan las unitarias.
      # Esta fase sube lo que hay, y es el quality gate de Sonar el que decide. Lo que sí
      # hace falta es el informe.
      (
        cd "${carpeta}"
        npm run cobertura || echo "(la cobertura no llega al mínimo; se analiza igualmente)"
        [ -f artifacts/cobertura/lcov.info ] || { echo "No hay informe de cobertura."; exit 1; }
        npm run sonar
      )
    done
    ;;
  *) echo "Uso: pruebas unitarias | integracion | sistema | sonar  [--tag=@paquete ...]"; exit 2 ;;
esac
