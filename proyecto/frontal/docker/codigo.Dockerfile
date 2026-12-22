# syntax=docker/dockerfile:1
#
# 2 de 4 · El código: los paquetes del frontal con sus dependencias y construidos, y la
# aplicación web lista en frontal/Apuestas/AppWeb/dist. Sin pruebas: de aquí salen, cada
# una por su lado, la imagen de pruebas y la de ejecución.
#
# «entorno» no es una imagen de un registro: es la de entorno.Dockerfile, que
# docker-bake.hcl pone con ese nombre.
FROM entorno
WORKDIR /fuentes

# Las dependencias primero y solas: mientras no cambie ningún package.json, Docker
# reutiliza esta capa y no vuelve a bajar nada. npm necesita ver el package.json de cada
# paquete, que es lo único que se copia aquí.
COPY package.json package-lock.json ./
COPY --parents contratos/*/*/package.json frontal/*/*/package.json ./
COPY frontal/Comun/Configuracion/bin frontal/Comun/Configuracion/bin
RUN npm ci
# Electron no baja su binario al instalarse: lo deja para la primera vez que se usa. Se
# baja aquí, para que quede en la capa de las dependencias y las pruebas no necesiten red.
RUN node node_modules/electron/install.js

# El contrato es lo único que el frontal coge del backend: de él salen sus tipos.
COPY contratos/ contratos/
COPY --exclude=**/tests frontal/ frontal/
RUN npm run build
