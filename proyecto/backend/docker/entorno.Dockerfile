# syntax=docker/dockerfile:1
#
# 1 de 4 · El entorno: las herramientas con las que se compila y se prueba el backend, y
# nada del proyecto. Cambia cuando cambia una versión de herramienta, casi nunca.
FROM mcr.microsoft.com/dotnet/sdk:10.0
WORKDIR /fuentes/backend

# Las herramientas de dotnet que fija el proyecto (dotnet-ef para las migraciones).
COPY backend/dotnet-tools.json .
RUN dotnet tool restore
