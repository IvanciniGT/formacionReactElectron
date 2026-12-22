# syntax=docker/dockerfile:1
#
# 1 de 4 · El entorno: las herramientas con las que se compila y se prueba el backend, y
# nada del proyecto. Cambia cuando cambia una versión de herramienta, casi nunca.
FROM mcr.microsoft.com/dotnet/sdk:10.0
WORKDIR /fuentes/backend

# Las herramientas de dotnet que fija el proyecto (dotnet-ef para las migraciones).
COPY backend/dotnet-tools.json .
RUN dotnet tool restore

# El scanner de SonarQube para .NET, fuera del proyecto: es una herramienta del entorno, no
# algo que el código necesite para compilar. Se trae él solo el Java que necesita.
RUN dotnet tool install dotnet-sonarscanner --version 12.0.0 --tool-path /opt/herramientas
ENV PATH="${PATH}:/opt/herramientas"
