// La cadena de imágenes del backend: cada una se construye sobre la anterior.
//
//   entorno ─► codigo ─┬─► pruebas
//                      └─► ejecucion
//
// Cada imagen tiene su Dockerfile; lo que las encadena es «contexts»: le dice a Docker que
// el «FROM entorno» o el «--from=codigo» de un fichero es el resultado de otro objetivo de
// aquí, y él los construye en orden y sin repetir lo que no ha cambiado.
//
// Se lanza desde proyecto/ (las rutas son relativas a donde se ejecuta), y lo normal es
// hacerlo con los guiones de backend/fases/.

variable "VERSION" { default = "local" }
variable "CON_DATOS_DE_PRUEBA" { default = "true" }
variable "CON_SIMULADOR" { default = "true" }
variable "VERSION_CONTRATO" { default = "" }

group "default" { targets = ["ejecucion"] }

target "entorno" {
  context    = "."
  dockerfile = "backend/docker/entorno.Dockerfile"
  tags       = ["apuestas-backend-entorno:${VERSION}"]
}

target "codigo" {
  context    = "."
  dockerfile = "backend/docker/codigo.Dockerfile"
  contexts   = { entorno = "target:entorno" }
  args = {
    CON_DATOS_DE_PRUEBA = CON_DATOS_DE_PRUEBA
    CON_SIMULADOR       = CON_SIMULADOR
    VERSION_CONTRATO    = VERSION_CONTRATO
  }
  tags = ["apuestas-backend-codigo:${VERSION}"]
}

target "pruebas" {
  context    = "."
  dockerfile = "backend/docker/pruebas.Dockerfile"
  contexts   = { codigo = "target:codigo" }
  tags       = ["apuestas-backend-pruebas:${VERSION}"]
}

target "ejecucion" {
  context    = "."
  dockerfile = "backend/docker/ejecucion.Dockerfile"
  contexts   = { codigo = "target:codigo" }
  tags       = ["apuestas-backend:${VERSION}"]
}
