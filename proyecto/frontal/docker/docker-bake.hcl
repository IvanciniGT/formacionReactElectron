// La cadena de imágenes del frontal: cada una se construye sobre la anterior.
//
//   entorno ─► codigo ─┬─► pruebas
//                      └─► ejecucion
//
// Cada imagen tiene su Dockerfile; lo que las encadena es «contexts»: le dice a Docker que
// el «FROM entorno» o el «--from=codigo» de un fichero es el resultado de otro objetivo de
// aquí, y él los construye en orden y sin repetir lo que no ha cambiado.
//
// Se lanza desde proyecto/ (las rutas son relativas a donde se ejecuta), y lo normal es
// hacerlo con los guiones de frontal/fases/.

variable "VERSION" { default = "local" }

group "default" { targets = ["ejecucion"] }

target "entorno" {
  context    = "."
  dockerfile = "frontal/docker/entorno.Dockerfile"
  tags       = ["apuestas-frontal-entorno:${VERSION}"]
}

target "codigo" {
  context    = "."
  dockerfile = "frontal/docker/codigo.Dockerfile"
  contexts   = { entorno = "target:entorno" }
  tags       = ["apuestas-frontal-codigo:${VERSION}"]
}

target "pruebas" {
  context    = "."
  dockerfile = "frontal/docker/pruebas.Dockerfile"
  contexts   = { codigo = "target:codigo" }
  tags       = ["apuestas-frontal-pruebas:${VERSION}"]
}

target "ejecucion" {
  context    = "."
  dockerfile = "frontal/docker/ejecucion.Dockerfile"
  contexts   = { codigo = "target:codigo" }
  tags       = ["apuestas-frontal:${VERSION}"]
}
