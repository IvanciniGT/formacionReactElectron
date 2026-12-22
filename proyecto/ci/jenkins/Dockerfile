# syntax=docker/dockerfile:1
#
# El Jenkins del proyecto, ya configurado: con sus plugins, su usuario y su trabajo, sin
# asistente de instalación ni nada que pulsar. Todo lo que tiene está escrito aquí al lado
# (plugins.txt y jenkins.yaml), así que se puede tirar y volver a crear igual.
FROM jenkins/jenkins:lts-jdk21

# Jenkins no compila ni prueba: llama a las fases, y las fases trabajan en contenedores.
# Así que lo único que necesita además de git es el CLIENTE de Docker (con bake y
# compose); el motor es el de la máquina, que le llega por su socket.
USER root
COPY --from=docker:cli /usr/local/bin/docker /usr/local/bin/docker
COPY --from=docker:cli /usr/local/libexec/docker/cli-plugins /usr/local/libexec/docker/cli-plugins
# El repositorio llega montado y es de otro usuario: que git no lo rechace por eso.
RUN git config --system --add safe.directory '*'

COPY plugins.txt /usr/share/jenkins/ref/plugins.txt
RUN jenkins-plugin-cli --plugin-file /usr/share/jenkins/ref/plugins.txt
COPY jenkins.yaml /usr/share/jenkins/ref/jenkins.yaml

# Sin asistente: la configuración es la de jenkins.yaml. Y con permiso para clonar de una
# carpeta local, que es de donde coge el repositorio.
ENV CASC_JENKINS_CONFIG=/usr/share/jenkins/ref/jenkins.yaml \
    JAVA_OPTS="-Djenkins.install.runSetupWizard=false -Dhudson.plugins.git.GitSCM.ALLOW_LOCAL_CHECKOUT=true"
# Se queda como root: es quien puede hablar con el socket de Docker de la máquina. Vale
# para un Jenkins de formación en local; en uno de verdad, un agente aparte con su grupo.
