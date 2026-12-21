# syntax=docker/dockerfile:1
#
# 1 de 4 · El entorno: las herramientas con las que se construye y se prueba el frontal, y
# nada del proyecto. Cambia cuando cambia la versión de Node, casi nunca.
FROM node:24-bookworm-slim
WORKDIR /fuentes
