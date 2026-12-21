# syntax=docker/dockerfile:1
#
# 3 de 4 · Las pruebas: sobre el código ya compilado, los proyectos de pruebas y el guion
# que las lanza. Construir esta imagen no pasa ninguna prueba: se pasan al ejecutarla,
#
#   docker run --rm apuestas-backend-pruebas unitarias
#
# porque las de integración y las de sistema necesitan al lado una base de datos o el
# servidor, y eso al construir no existe (lo pone compose.pruebas.yaml).
FROM codigo
WORKDIR /fuentes

# Otra vez la carpeta entera, ahora con los tests/. Los fuentes son los mismos ficheros
# con la misma fecha, así que lo ya compilado sigue valiendo.
COPY backend/ backend/
COPY backend/docker/pruebas.sh /usr/local/bin/pruebas
RUN chmod +x /usr/local/bin/pruebas && pruebas compilar

ENTRYPOINT ["pruebas"]
CMD ["unitarias"]
