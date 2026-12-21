# syntax=docker/dockerfile:1
#
# 4 de 4 · La ejecución: lo que se despliega. Los ficheros estáticos de la aplicación y un
# nginx que los sirve; ni Node, ni fuentes, ni pruebas.
#
# La variante sin privilegios: no corre como root y escucha en el 8080.
FROM nginxinc/nginx-unprivileged:1.29-alpine
# Dónde está el backend se dice al ARRANCAR, no al construir: la misma imagen vale para
# cualquier entorno. nginx rellena la plantilla con esta variable.
ENV URL_BACKEND=http://backend:8080
COPY frontal/docker/nginx.conf.template /etc/nginx/templates/default.conf.template
COPY --from=codigo /fuentes/frontal/Apuestas/AppWeb/dist /usr/share/nginx/html
EXPOSE 8080
