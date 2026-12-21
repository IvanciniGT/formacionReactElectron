# syntax=docker/dockerfile:1
#
# 2 de 4 · El código: los fuentes del backend compilados y el servidor publicado en
# /aplicacion. Sin pruebas: de aquí salen, cada una por su lado, la imagen de pruebas y la
# de ejecución, y así lo que se prueba es lo mismo que se entrega.
#
# «entorno» no es una imagen de un registro: es la de entorno.Dockerfile, que
# docker-bake.hcl pone con ese nombre.
FROM entorno
# Los datos de prueba y el simulador son componentes aparte que se añaden, o no, al
# compilar: una imagen hecha sin ellos no lleva ni una línea de su código.
ARG CON_DATOS_DE_PRUEBA=false
ARG CON_SIMULADOR=false
WORKDIR /fuentes

COPY --exclude=**/tests backend/ backend/
# Los datos de prueba son los del TCK del frontal: por eso el contexto es proyecto/.
COPY frontal/Apuestas/CatalogoServiciosApiPruebas/datos/catalogo.json frontal/Apuestas/CatalogoServiciosApiPruebas/datos/catalogo.json

# Sin generar el contrato: eso es cosa de la compilación de desarrollo, que lo deja en
# contratos/ para el frontal. Aquí solo haría falta para tirarlo.
RUN dotnet publish backend/Apuestas/Servidor/src/Apuestas.Servidor/Apuestas.Servidor.csproj \
        --configuration Release --output /aplicacion \
        -p:ConDatosDePrueba=${CON_DATOS_DE_PRUEBA} -p:ConSimulador=${CON_SIMULADOR} \
        -p:OpenApiGenerateDocuments=false
