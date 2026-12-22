#!/usr/bin/env bash
# De unos ficheros cambiados, las etiquetas de los componentes que tocan.
#
#   git diff --name-only A...B | proyecto/fases/etiquetas-de-cambios.sh backend|frontal
#
# Lee las rutas (relativas a la raíz del repositorio) y escribe una sola línea:
#
#   NADA                              ningún cambio es de ese bloque
#   TODO                              hay cambios que no son de un componente concreto
#                                     (imágenes, fases, compose, dependencias…): todo
#   --tag=@Uno --tag=@Otro            los componentes tocados
#
# Un componente es una carpeta: backend/<Dominio>/<Componente> se llama Dominio.Componente,
# y un paquete del frontal se llama como dice su package.json, sin el ámbito.
set -euo pipefail
bloque="${1:?Indica el bloque: backend o frontal}"
raiz="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"

todo=no
etiquetas=""
apuntar() { case " ${etiquetas} " in *" $1 "*) ;; *) etiquetas="${etiquetas} $1" ;; esac; }

paquete_de() {   # el nombre del paquete npm de una carpeta, sin el ámbito
  sed -n 's/^ *"name": *"@[^/]*\/\([^"]*\)".*/\1/p' "${raiz}/$1/package.json" 2> /dev/null | head -1 || true
}

while IFS= read -r ruta; do
  case "${bloque}:${ruta}" in
    backend:proyecto/backend/docker/* | backend:proyecto/backend/fases/* )
      todo=si ;;
    backend:proyecto/backend/*/*/*)
      resto="${ruta#proyecto/backend/}"; dominio="${resto%%/*}"; resto="${resto#*/}"
      apuntar "${dominio}.${resto%%/*}" ;;
    # Lo demás del backend (la solución, las herramientas) no es de ningún componente.
    backend:proyecto/backend/*)
      todo=si ;;
    # Los datos de prueba del servidor son los del TCK del frontal.
    backend:proyecto/frontal/Apuestas/CatalogoServiciosApiPruebas/datos/*)
      apuntar "Apuestas.DatosDePrueba" ;;

    frontal:proyecto/frontal/docker/* | frontal:proyecto/frontal/fases/* | frontal:proyecto/package.json | frontal:proyecto/package-lock.json )
      todo=si ;;
    frontal:proyecto/frontal/*/*/* | frontal:proyecto/contratos/*/*/*)
      carpeta="$(echo "${ruta}" | cut -d/ -f1-4)"
      paquete="$(paquete_de "${carpeta}")"
      # Sin package.json no es un paquete (el contrato OpenAPI): lo usan varios, todo.
      if [ -n "${paquete}" ]; then apuntar "${paquete}"; else todo=si; fi ;;

    # Lo que es de los dos: cómo se arranca y se prueba el sistema.
    *:proyecto/compose*.yaml | *:proyecto/.dockerignore | *:proyecto/fases/* )
      todo=si ;;
  esac
done

if [ "${todo}" = si ]; then echo "TODO"
elif [ -z "${etiquetas}" ]; then echo "NADA"
else
  salida=""
  for etiqueta in ${etiquetas}; do salida="${salida} --tag=@${etiqueta}"; done
  echo "${salida# }"
fi
