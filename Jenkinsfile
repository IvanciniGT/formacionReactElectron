// El proceso de integración y entrega. Jenkins aquí no compila ni prueba nada: llama, en
// orden y según la rama, a los mismos guiones de fase que usa quien desarrolla en su
// máquina (proyecto/*/fases/). Todo el trabajo ocurre dentro de contenedores, así que el
// agente solo necesita git y Docker.
//
// Es el esquema de ramas del curso, puesto en un proyecto «multibranch»: cada paso hacia
// producción exige un tipo de prueba más.
//
//   rama de trabajo      unitarias de lo que cambia respecto a develop
//   pull request         unitarias + integración: es ya el resultado de juntarse
//   develop              unitarias + integración + calidad (SonarQube)
//   release*             además, sistema; y se empaqueta la candidata
//   main                 además, se publican las imágenes
//
// La aceptación del cliente, que es lo que deja pasar de release a main, no es una etapa:
// es el merge a main, que no hace Jenkins.
//
// Variables del agente: SONAR_TOKEN (sin él la etapa de calidad se salta) y SONAR_HOST_URL;
// para publicar, REGISTRO y la sesión de Docker iniciada.
def ramaEstable() { env.BRANCH_NAME == 'main' || env.BRANCH_NAME.startsWith('release') }
def seJunta()     { env.BRANCH_NAME == 'develop' || ramaEstable() || env.CHANGE_ID }

pipeline {
  agent any

  options {
    timestamps()
    disableConcurrentBuilds()
  }

  environment {
    VERSION = "${env.BRANCH_NAME == 'main' ? (env.TAG_NAME ?: env.BUILD_NUMBER) : 'ci-' + env.BUILD_NUMBER}"
  }

  stages {
    // Informativa: qué componentes tienen cambios sin aceptar y qué versión les tocaría.
    // Aceptarlas (fases/versionar.sh) es una decisión de una persona, no de este pipeline.
    stage('Versiones') {
      steps {
        sh 'git fetch --quiet --tags origin || true'
        sh 'proyecto/fases/versiones.sh --pendientes'
      }
    }

    stage('Unitarias') {
      steps {
        // Jenkins solo se trae la rama que construye; para comparar hacen falta las demás.
        sh 'git fetch --quiet origin "+refs/heads/*:refs/remotes/origin/*"'
        sh 'proyecto/fases/probar-cambios.sh "$(proyecto/fases/rango-de-ci.sh)" unitarias'
      }
    }

    stage('Integración') {
      when { expression { seJunta() } }
      steps {
        sh 'proyecto/fases/probar-cambios.sh "$(proyecto/fases/rango-de-ci.sh)" integracion'
      }
    }

    stage('Calidad') {
      // Solo develop: SonarQube Community guarda una rama por proyecto.
      when { allOf { branch 'develop'; expression { env.SONAR_TOKEN } } }
      steps {
        sh 'proyecto/fases/probar-cambios.sh "$(proyecto/fases/rango-de-ci.sh)" analizar'
      }
    }

    stage('Sistema') {
      when { expression { ramaEstable() } }
      steps {
        // Antes de entregar, enteras: aquí no se selecciona por lo que ha cambiado.
        sh 'proyecto/backend/fases/probar-sistema.sh'
        // La consola de Electron, arrancada contra el servidor que acaba de pasar las suyas
        // (su imagen la ha dejado construida la fase anterior).
        sh 'proyecto/frontal/fases/probar-sistema.sh'
      }
    }

    stage('Empaquetar') {
      when { expression { ramaEstable() } }
      steps {
        // Lo que se entrega no lleva ni los datos de prueba ni el simulador.
        sh 'CON_DATOS_DE_PRUEBA=false CON_SIMULADOR=false proyecto/backend/fases/empaquetar.sh'
        sh 'proyecto/frontal/fases/empaquetar.sh'
      }
    }

    stage('Publicar') {
      when { branch 'main' }
      steps {
        sh 'proyecto/backend/fases/publicar.sh'
        sh 'proyecto/frontal/fases/publicar.sh'
      }
    }
  }

  post {
    always {
      // Cada ejecución etiqueta sus imágenes con su número: se quitan al acabar, o el disco
      // del agente se llena. Las capas siguen en la caché, así que la siguiente no tarda más.
      sh 'docker image ls --quiet --filter "reference=apuestas-*:$VERSION" | sort -u | xargs -r docker image rm --force || true'
    }
  }
}
