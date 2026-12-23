#!/bin/sh
# La versión de un componente, del backend o del frontal. Sale de su CHANGELOG.md y de los
# tags de git: nadie la escribe a mano.
#
#   proyecto/fases/version.sh [-C carpeta] <orden>
#
#   nombre            cómo se llama el componente: Apuestas.RestApi, boleto-estado…
#   comprobar         que su CHANGELOG.md tiene el formato que este guion entiende
#   ultima            la última versión aceptada (su tag), o nada si no hay ninguna
#   nivel             major, minor, patch o nada, según lo que haya en Unreleased
#   calcular          la versión que toca ahora: la última más lo que dice Unreleased
#   notas SECCION     las entradas de una sección (X.Y.Z o Unreleased)
#   formalizar X.Y.Z  las entradas de Unreleased pasan a «## [X.Y.Z] - fecha»
#
# El componente es la carpeta desde la que se lanza, o la que diga -C: la que tiene el
# CHANGELOG.md. Para aceptar versiones (formalizar y poner el tag), fases/versionar.sh.
#
# Los tags llevan delante el nombre del componente, porque aquí viven todos en un mismo
# repositorio y cada uno tiene su versión:
#
#   Apuestas.RestApi/v1.2.0        boleto-estado/v0.1.1
#
# El día que un componente vuelva a tener repositorio propio, su tag será v1.2.0 a secas,
# que es lo que entiende el .gitlab/version.sh que lleva cada uno del backend.
#
# Qué sube cada cambio (Keep a Changelog + SemVer):
#   Removed, o una entrada con **BREAKING**   MAJOR   (en 0.x, MINOR)
#   Added, Changed, Deprecated                MINOR   (en 0.x, PATCH)
#   Fixed, Security                           PATCH
#
# En 0.x todo baja un escalón: una 0.x todavía no promete nada, y SemVer deja que rompa
# sin pasar a 1.0.
#
# Sin ninguna versión aceptada todavía, la primera es la inicial: el VersionPrefix del
# .csproj en el backend, 0.1.0 en el frontal. Esa la decide una persona.
#
# Solo sh, awk, sed y git: corre igual en local, en un hook y en una imagen.
set -eu

if [ "${1:-}" = "-C" ]; then
    cd "${2:?uso: version.sh -C carpeta orden}"
    shift 2
fi

CHANGELOG=CHANGELOG.md
CATEGORIAS="Added Changed Deprecated Removed Fixed Security"

fallo() {
    echo "version.sh: $1" >&2
    exit 1
}

# El nombre es el mismo que usan las etiquetas de las pruebas (fases/etiquetas-de-cambios.sh):
# el del paquete npm sin el ámbito, o Dominio.Componente por su carpeta en el backend.
nombre() {
    if [ -f package.json ]; then
        sed -n 's/^ *"name": *"\(@[^/]*\/\)\{0,1\}\([^"]*\)".*/\2/p' package.json | head -1
    else
        echo "$(basename "$(dirname "$PWD")").$(basename "$PWD")"
    fi
}

inicial() {
    if [ -f package.json ]; then
        echo "0.1.0"
    else
        proyecto="src/$(nombre)/$(nombre).csproj"
        [ -f "$proyecto" ] || fallo "no encuentro $proyecto para saber la versión inicial."
        sed -n 's:.*<VersionPrefix>\(.*\)</VersionPrefix>.*:\1:p' "$proyecto" | head -1
    fi
}

ultima() {
    prefijo="$(nombre)/v"
    git tag --list "${prefijo}*" | sed "s|^${prefijo}||" | grep -E '^[0-9]+\.[0-9]+\.[0-9]+$' \
        | sort -t. -k1,1n -k2,2n -k3,3n | tail -1
}

# Las líneas de una sección, sin su título. Lee de la entrada estándar.
seccion() {
    awk -v titulo="## [$1]" '
        index($0, titulo) == 1 { dentro = 1; next }
        dentro && /^## \[/      { exit }
        dentro                  { print }
    '
}

# Un epígrafe mal escrito o una entrada en dos líneas no se puede clasificar: se contaría
# mal sin avisar. Mejor pararse.
comprobar() {
    [ -f "$CHANGELOG" ] || fallo "falta $CHANGELOG en $PWD."
    grep -qx '## \[Unreleased\]' "$CHANGELOG" || fallo "$CHANGELOG no tiene la sección ## [Unreleased]."
    seccion Unreleased < "$CHANGELOG" | awk -v validas="$CATEGORIAS" '
        BEGIN { n = split(validas, v, " "); for (i = 1; i <= n; i++) ok[v[i]] = 1 }
        /^### / {
            categoria = substr($0, 5)
            if (!(categoria in ok)) { print "epígrafe desconocido: " $0 " (valen: " validas ")"; mal = 1 }
            next
        }
        /^- / { if (categoria == "") { print "entrada fuera de epígrafe: " $0; mal = 1 }; next }
        /^[[:space:]]*$/ { next }
        { print "cada entrada es una línea que empieza por \"- \": " $0; mal = 1 }
        END { exit mal }
    ' >&2 || fallo "$CHANGELOG no tiene el formato esperado (ver arriba)."
    echo "$CHANGELOG correcto."
}

nivel() {
    [ -f "$CHANGELOG" ] || fallo "falta $CHANGELOG en $PWD."
    seccion Unreleased < "$CHANGELOG" | awk '
        /^### / { categoria = $2; next }
        /^- /   {
            if (categoria == "Removed" || index($0, "**BREAKING**")) n = 3
            else if (categoria == "Added" || categoria == "Changed" || categoria == "Deprecated") { if (n < 2) n = 2 }
            else if (categoria == "Fixed" || categoria == "Security") { if (n < 1) n = 1 }
        }
        END { print (n == 3 ? "major" : n == 2 ? "minor" : n == 1 ? "patch" : "nada") }
    '
}

calcular() {
    base="$(ultima)"
    [ -n "$base" ] || { inicial; return; }
    echo "$base" | awk -F. -v nv="$(nivel)" '{
        ma = $1; mi = $2; pa = $3
        if (ma == 0) { if (nv == "major") nv = "minor"; else if (nv == "minor") nv = "patch" }
        if (nv == "major")      { ma++; mi = 0; pa = 0 }
        else if (nv == "minor") { mi++; pa = 0 }
        else if (nv == "patch") { pa++ }
        print ma "." mi "." pa
    }'
}

notas() {
    seccion "$1" < "$CHANGELOG" | sed '/./,$!d'
}

# Unreleased se queda vacío y sus entradas pasan, con sus epígrafes, a una sección nueva
# justo debajo: lo más reciente, arriba.
formalizar() {
    version="$1"
    comprobar > /dev/null
    [ "$(nivel)" != nada ] || fallo "Unreleased está vacío: no hay nada que pasar a [$version]."
    grep -q "^## \[$version\]" "$CHANGELOG" && fallo "$CHANGELOG ya tiene la sección [$version]."
    tmp="$(mktemp)"
    awk -v version="$version" -v fecha="$(date +%Y-%m-%d)" '
        function cerrar() { print ""; print "## [" version "] - " fecha; printf "%s", cuerpo }
        $0 == "## [Unreleased]"  { print; dentro = 1; next }
        dentro && /^## \[/       { cerrar(); print ""; dentro = 0; hecho = 1 }
        dentro                   { cuerpo = cuerpo $0 "\n"; next }
        { print }
        END { if (dentro && !hecho) cerrar() }
    ' "$CHANGELOG" > "$tmp"
    # Sin líneas en blanco repetidas ni al final: las deja el hueco de Unreleased.
    awk 'NF { for (; blancos > 0; blancos--) print ""; print; next } { if (blancos < 1) blancos++ }' "$tmp" > "$CHANGELOG"
    rm -f "$tmp"
    echo "$(nombre): las entradas de Unreleased pasan a [$version]."
}

orden="${1:-}"
[ $# -gt 0 ] && shift
case "$orden" in
    nombre)       nombre ;;
    comprobar)    comprobar ;;
    ultima)       ultima ;;
    nivel)        nivel ;;
    calcular)     calcular ;;
    notas)        notas "${1:?uso: version.sh notas X.Y.Z|Unreleased}" ;;
    formalizar)   formalizar "${1:?uso: version.sh formalizar X.Y.Z}" ;;
    *)            sed -n '2,36s/^# \{0,1\}//p' "$0"; exit 1 ;;
esac
