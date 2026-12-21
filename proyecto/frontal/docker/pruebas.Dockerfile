# syntax=docker/dockerfile:1
#
# 3 de 4 · Las pruebas: sobre el código ya construido, las carpetas tests/ y el guion que
# las lanza. Construir esta imagen no pasa ninguna prueba: se pasan al ejecutarla,
#
#   docker run --rm apuestas-frontal-pruebas unitarias
#
# porque las de integración necesitan el backend al lado, y eso al construir no existe
# (lo pone compose.pruebas.yaml).
FROM codigo
WORKDIR /fuentes

# Otra vez la carpeta entera, ahora con los tests/. No pisa node_modules ni dist: no
# están en el contexto (.dockerignore).
COPY frontal/ frontal/
COPY frontal/docker/pruebas.sh /usr/local/bin/pruebas
RUN chmod +x /usr/local/bin/pruebas

ENTRYPOINT ["pruebas"]
CMD ["unitarias"]
