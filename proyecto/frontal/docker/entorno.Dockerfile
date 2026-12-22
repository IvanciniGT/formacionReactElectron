# syntax=docker/dockerfile:1
#
# 1 de 4 · El entorno: las herramientas con las que se construye y se prueba el frontal, y
# nada del proyecto. Cambia cuando cambia la versión de Node, casi nunca.
FROM node:24-bookworm-slim

# Lo que necesita la consola de Electron para arrancar en Linux, que es como se prueba
# aquí: las bibliotecas de Chromium (las pide el binario de Electron, que baja npm) y una
# pantalla de mentira (xvfb), porque en un contenedor no hay ninguna. La aplicación web no
# usa nada de esto.
RUN apt-get update \
 && apt-get install --yes --no-install-recommends \
      xvfb xauth \
      libgtk-3-0 libnss3 libnspr4 libasound2 libgbm1 libdrm2 libxkbcommon0 \
      libatk1.0-0 libatk-bridge2.0-0 libcups2 libxcomposite1 libxdamage1 \
      libxfixes3 libxrandr2 libxss1 libxtst6 libpango-1.0-0 libcairo2 \
      fonts-liberation \
 && rm -rf /var/lib/apt/lists/*

WORKDIR /fuentes
