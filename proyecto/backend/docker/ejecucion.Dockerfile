# syntax=docker/dockerfile:1
#
# 4 de 4 · La ejecución: lo que se despliega. Solo el servidor ya publicado en la imagen
# de código, sobre el runtime; ni SDK, ni fuentes, ni pruebas.
FROM mcr.microsoft.com/dotnet/aspnet:10.0
WORKDIR /aplicacion
COPY --from=codigo /aplicacion .
# La imagen base ya trae un usuario sin privilegios y escucha en el 8080.
USER $APP_UID
EXPOSE 8080
ENTRYPOINT ["dotnet", "Apuestas.Servidor.dll"]
