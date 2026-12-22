
# Backend

Jugadores
Apuestas
    Boletos

  openapi
  REST                          c#                           c#                           SQL
  API >      Controlador     > API    >       Servicio  > API      >      Repositorio  >  API    >       BBDD (postgres)     

                Lógica de                       Lógica de                   Gestionar la                Persiste los datos
                exposición                      Negocio                     persistencia
                del servicio                                                de los datos
                vía un protocolo
                determinado                                         >      Dominio
                                                                            Lógica de dominio
                                                Parte de las validaciones que requiere el servicio, las pide a dominio

    Luego hay otro tema... INVARIANTES (de negocio y de dominio) Muchas veces las juntamos, por no complicar el sistema aún más.
        - Un boleto tiene que tener al menos una apuesta -> INVARIANTE DE DOMINIO
        - Nuestros boletos de apuestas no pueden tener más de 5 apuestas -> INVARIANTE DE NEGOCIO... que mi negocio (mi empresa) ha decidido ... y el día de mañana puede cambiar a nivel de mi empresa!
        - Formato del DNI. Invariante de DOMINIO

        Y porque a esto le llavamos INVARIANTES? Porque aplican a todos los componentes (capas) del sistema.


    Necesito el componente APLICACION:
    - Integra:
        - Controladores (REST, SOAP, Websocket)
        - Servicios de aplicación
        - Repositorios
        - Dominio   
        - Invariantes
    - Y es lo que ejecuto, lo que arranco.

Qué servicios REST va a llevar nuestra aplciación?
- Apuestas?
- Jugadores?
    ^^^
    Estos 2 van en mi app fijo al menos?
    - Quizás para un despliegue en desarrollo puedo juntarlos
    - En producción interesa juntarlos? JUNTARLOS TIENE UN PROBLEMA: 
      - Puedo escalarlos independientemente? Puedo tene 3 servidores ejecutando la parte de apuestas y solo 2 la de jugadores? NO
      - Si cambio de uno tengo que desplegar los dos... BIEN... pero esto es un problema menor

Quizás incluso tendré:
- App desarrollo (cargue todos los servicios juntos)
  - Tener un componente adicional: Carga de datos de prueba
  - Un componente adicional que simula altas de usuarios y apuestas con el tiempo.
- Varias app producción (independientes con servicios separados)

Quiero crear un boleto de apuesta. Todo boleto tiene que tener al menos una selección, un importe y un jugador(beneficiario) asociado.
Esto es lógica de negocio? NO. Es mi negocio quien decide esto? O es por definición de lo que es UN BOLETO DE APUESTA, en mi negocio y en todos los negocios de apuestas del mundo? LOGICA DE DOMINIO. Logica de APUESTAS! En general, fuera de mi negocio. Cualquier negocio de apuestas debe regirse por estas reglas.
En vuestro mundo hay lógica de dominio? SI... hay mucha regulación.


EJEMPLO: BOLETOS                    NEGOCIO!

        ControladorRest             crearApuesta(DatosDeCreaciónDeAlBoleto datos): Boleto            Se guardan en BBDD
            HTTP                            Esto puede generar Excepciones?
                                            - Boleto duplicado
                                            - Datos inválidos:
                    400  <-                   - eventos...mercados...   InvalidDataForApuestaException
                                              - Jugador inválido
                    403  <-                   - UsuarioNoAutorizadoException
                                              - Puede crearla?
        ControladorSoap                 
                                              Donde uso esos datos es en la lógica de negocio para validar y procesar la apuesta antes de persistirla en la BBDD.
        ControladorWebsocket
         Lógica de cómo recibo los 
         datos del usuario (IDENTIFICACION/AUTENTICACION)
                    MensajeJSON de tipo Error  <-                   - UsuarioNoAutorizadoException
         Si no es capaz de recibir / leer datos del usuario:
            -> 401: Unauthorized - El usuario no ha sido autenticado correctamente.

Para crear una apuesta un jugador:
    - Desde un frontal el jugador (Mobile, Web)
    - En un local físico, a través de un operador humano



Token de seguridad emitido por un sistema de autenticación externo: jwt (OAuth)
    A backend.. le llega el token.
    Controlador.. que hace?
    - Leer el token.. y lo pasa a quién? Al servidor de autenticación para validar su validez.
    - Eso no se puede hacer ya con el token? Verificar si es válido?
       - Principal              Es Federico
       - Datos accesorios:      Email
       - Firma                  Te lo juro por mi primo
       - Expiración             Esta información es válida hasta el mes que viene


    Cuando el servidor de autenticación emite el token, mete:
    - Principal y datos de usuario
    - Fecha de emisión
    - Huella de todos esos datos
    - Firma de la huella
    - Algoritmo de huella que se usa.


Servidor de autenticación y otra cosa quién hace la validación del JWT.
- Servidor de Autenticación: Google, Auth0, Okta, Keycloak, EntraId. A lo mejor lo emito yo internamente
- Otra cosa es parsear el JWT y ver si es bueno. Esto lo hago yo en mi app. <- Lo que pasa es que como es JWT sigue un estandar..todo lenguaje ya tiene librerias que se encargan de ello.

Y OJO! porque aún así, también contactamos muchas veces con el servidor de autenticación, pero para otra cosa: Contacto con él para ver si el token SIGUE SIENDO VALIDO. Puede haber sido REVOCADO! Por ejemplo: Logout!

Esto, normalmente lo tratamos como AoP (Aspect Oriented Programming), separando la lógica de validación de tokens de la lógica principal de la aplicación.
Esto es lógica TRANSVERSAL a la app. Y casi todo framework me da utilidades para ello.
Y se hace en automático.
Por ejemplo, aplicamos un FILTER en nuestro framework web que intercepta todas las peticiones y valida el JWT antes de que llegue al controlador.




Seguridad:
    Autorización y Roles


La autenticación, es responsabildiad de otro componente... El de autenticación.


                                                                                                                                CONTROLADOR
    crearApuesta                                                                                                                (HTTP / REST)   App frontal Web 
        - Validar los datos de la apuesta (No haya números negativos, que no haya ya una apuesta igual...)   -> EXCEPTION            400
        - Pedir autorización para ver si quién hace la petición puede crear la apuesta (Roles, Autorización) -> EXCEPTION            403
        - Persistir la información de la apuesta: Repositorio                                                -> EXCEPTION            500
        - Mandar un evento a un Servicio de eventos: "MandarEmailAUsuario" (Cola de Kafka)                   -> EXCEPTION            200             Su apuesta ha sido creada.
                                                                                                                                   v               En estos momentos no En el json            podemos  
                                                                                                                                   manda           mandarle su boleto vía email.
                                                                                                                                   un campo        Más adelante lo intentamos.
                                                           {JSON...}

                                                    Puedo hacerlo.. pero genera un ALTO ACOPLAMIENTO
                                                    Básicamente, este servicio está metiéndose en un charco... 
                                                    Tomando decisiones que no le competen.

Servicio de Autorización:
    Me autorizas esta operación?
        - Alta de Apuesta
        - Jugador: Federico
        - Datos de apuesta: Madrid vs Barça: 3x1
        - Quién lo pide: Menchu

Cuando interesa ir creando componentes indepdientes? Siempre? NO... Cuando las cosas sea o puedan llegar a ser lo sificientemente complejas como para que compense hacerlo.
Si voy a reusar funcionalidad, puede ser interesnte llevarlo a un componente propio. DRY: Don't Repeat Yourself

Pero ojo, no toda duplicidad es DRY. Y a veces nos pasamos de listos y generamos ACOPLAMIENTO!. Ejemplo:

    const cuatro_espacios = "    "

FUERA: 
                                                                                            function imprimirBoleto(datosBoleto):
                                                                                                print( cuatro_espacios + datosBoleto.jugador )
                                                                                                print( cuatro_espacios + datosBoleto.datosApuesta )
                                                                                                print( cuatro_espacios + datosBoleto.quienLoPide )

                                                                                            function imprimirDatosDeJugador(datosJugador):
                                                                                                print( cuatro_espacios + datosJugador.nombre )
                                                                                                print( cuatro_espacios + datosJugador.email )
                                                                                                print( cuatro_espacios + datosJugador.telefono )

    function imprimirLineaDeDatos(linea):
        print( cuatro_espacios + linea )

    function imprimirLineaDeDatos(linea, numero_de_espacios):
        print( " " * numero_de_espacios + linea )

    function imprimirBoleto(datosBoleto):
        imprimirLineaDeDatos("Jugador: " + datosBoleto.jugador)                     \
        imprimirLineaDeDatos("Datos de apuesta: " + datosBoleto.datosApuesta)        > Todo esto va en relación entre si. Depende todo del mismo ACTOR del sistema
        imprimirLineaDeDatos("Quién lo pide: " + datosBoleto.quienLoPide)           /

    function imprimirDatosDeJugador(datosJugador):
        imprimirLineaDeDatos("Nombre: " + datosJugador.nombre)              \
        imprimirLineaDeDatos("Email: " + datosJugador.email)                 >   esto quizás lo define/consume otra persona/actor/perfil
        imprimirLineaDeDatos("Teléfono: " + datosJugador.telefono)          /


COIHESION CIRCUSTANCIAL: Como las 2 funciones usan HOY 4 espacios para imprimir, parece que están cohesionadas por la circunstancia actual. Pero si mañana cambia la cantidad de espacios para una función y no para la otra, esta cohesión se rompe.
    NO HAY REGLA LOGICA QUE DIGA QUE AMBAS FUNCIONES SE DEBEN COMPORTAR DE LA MISMA FORMA... Casualmenmte hoy ambas se imprimen con 4 espacios.
    Una función única genera ACOPLAMIENTO entre la forma de imprimirse de ambas funciones!


La pregunta es: Puede cambiar la forma en que se imprimen los datos de una función con respecto a la otra función.
A lo mejor el día de mañana decido que los datos de un jugador los quiero con 6 espacios y los de una apuesta con 4 espacios.


El día de mañana, me dicen que las notificaciones YA NO VAN VIA EMAIL... sino vía SMS o WHATSAPP.
Sien el servicio de alta de apuestas está enviando directamente un email, o mandandao un mensaje a un kafka que diga: MANDAR EMAIL
tendré que cambiar ese código cuando me digan que ahora es SMS o WHATSAPP. Tiene sentido?
Esto es un monolito. Un cambio aquí implica tocar 500 cosas allá!

    MandarEmailAUsuario -> ApuestaCreada
    Habrá alguién (Un componente) Que miré que apuestas se han creado.. y actúe en consecuencia...
    Mandando correos, mandando sms...

        Si lo hago así, cuando NEGOCIO el día de mañana diga que ya o hay más emails y ahora hay SMS... tengo que cambiar la función: crearApuesta? NO

Monto un coche.
- Quiero que al apretar el pedal se mande una señal eléctrica al servo de los frenos? NO -> ALTO ACOPLAMIENTO ENTRE COMPONENTES

        PEDAL  -> Mensaje: INTENCION DE FRENAR <---    SERVO
                                               <---    Hay que encender luces de freno
        RADAR ACTIVO -> INTENCION DE FRENAR 
                        (hemos detectado objeto cercano)


ServicioApuestas       API         ServicioDeEventos
                     Contrato

Una cosa es dependencia y otra cosa es ACOPLAMIENTO
            ^^^^^^^^^^^
            CONTRATOS GENERICOS
            IDEAL!

En nuestro caso:
    COLA DE EVENTOS:
    - Tipo de evento            APUESTA_CREADA
    - 4 datos del evento        Id de la apuesta


ServicioApuestas       API         ServicioDeEmails
                    APUESTA_CREADA
                    Id de la apuesta
                                        Email del usuario
                                        Contenido del email
                                        Asunto del email


ServicioApuestas       API         ServicioDeNotificación
                    APUESTA_CREADA
                    Id de la apuesta
                    tipo: Email | SMS | WhatsApp

---

Tenemos muchos componentes en el backend.. igual será en el frontal.
Tenemos pruebas que hemos ido definiendo en cada componente. Pruebas unitarias, de integración y end-to-end.

Cómo trabajamos a partir de aquí? Operativa en el día a día.

En devops me hablan de 3 grandes fases:
- Test      -> Proceso de Integración Continua
- Release   -> Proceso de Entrega Continua
- Deploy    -> Proceso de Despliegue Continuo


Escenario típico: 
- Cambio un componente bien porque he cambiado cosa internas o porque le he añadido funcionalidad.
- PRUEBAS (Manuales/Automatizadas)!
- Si trabajo con pull requests, genero pull request. TODO LO HACEIS VIA PULL REQUEST?
- PRUEBAS (Manuales/Automatizadas)!
-

---

Qué tipos de pruebas necesito ejecutar? Unitarias + Integración (+ Sistema)
Las de sistema necesitamos ejecutarlas para subir de dev a release (main)

Me va a compensar al medio plazo automatizar esas pruebas? SI, CLARAMENTE
El problema no es solo automatizar las pruebas... CUANTO TARDAN ESAS PRUEBAS EN EJECUTARSE?
Cuanto tarda una bateria de pruebas unitarias y de integración de un sistema de un sistema ? HORAS... Acabaremos con no menos de 3000-5000 pruebas ejecutándose cada vez que hacemos un cambio. Y llevan horas.

Si yo he cambiado el componente RepositorioPostgres... Necesito hacer las pruebas unitarias del Controlador o del servicio? NO, SOLO LAS DEL REPOSITORIO.

Necesitaré hacer pruebas de integración del Controlador o del servicio? ALGUNAS!
 ImplServicio -> RepositorioPostgres? SI
 ImplControlador -> ImplServicio?     NO

Y haciendo eso selectivamente consigo reducir los tiempos de pruebas una brutalidad.
No basta con crear pruebas automatizadas.. hay que determinar cuándo deben ejecutarse esas pruebas: SUITES DE PRUEBAS!

Todo framework de pruebas permite definir suites de pruebas, que son conjuntos de pruebas que se ejecutan juntas bajo determinadas condiciones. Esto nos permite ejecutar solo las pruebas relevantes según los cambios realizados.

Esto hacerlo todo de forma manual es un SINSENTIDO. Me paso la vida.
Pero automatizándolo, es trivial.
Lo que no es trivial es montar la automatización. Pero si que me compensará si lo consigo -> INVERSION! NO HAY QUE TENERLE MIEDO A pasarse una semana montando todos estos procedimientos, especialmente en sistemas a largo plazo!


> Qué podemos hacer para aligerar/autoamtizar todo esto?

Lo primero. Dónde compilamos el código? En qué máquina? De qué máquina sale el código compilado BUENO!


---

> Jenkins

Jenkins NO SABE HACER LA "O" CON UN CANUTO!
Jenkins NO COMPILA, NO HACE PRUEBAS, NO NADA!
Solamente orquesta trabajos.
Los trabajos (de compilación, de pruebas...) deben haber sido AUTOMATIZADOS DE ANTEMANO POR OTRAS HERRAMIENTAS.
Jenkins solo llama a esas herramientas!

Jenkins automatiza PROCESOS. Pero esos procesos están compuestos de TAREAS!
Para autoamtizar un PROCESO (CI/CD) necesito tener todas las TAREAS que componen ese proceso AUTOMATIZADAS previamente.

En nuestro caso, necesitaremos COMPILAR EL PROYECTO (Backend c#, frontal ts/React), NECESITARE EMPAQUETARLO...

- Como se compila el código del backend?    dotnet build ...
- Cómo se compila el código del frontend?   npm run build ...

dotnet o npm son las herramienats que compilan. Jenkins ejecuta esos comandos.

Jenkins se instala en un Servidor (o varios). Eso era antes... Hoy en día es mejor usar la palabra: ENTORNO
Jenkins se instala en un ENTORNO: Servidor físico, Virtual, CONTENEDOR!

Otra cosa es dónde ejecuta los trabajos. Antiguamente los trabajos (dotnet build, npm run test...) los podía ejecutar en el propio servidor donde estaba instalado Jenkins (CAGADA) o en WORKERS (servidores adicionales dedicados a ejecutar los trabajos).
Lo normal hoy en día, es que esos trabajos se ejecuten dentro de CONTENEDORES, de manera aislada del servidor donde está instalado Jenkins.

Por que NO QUEREMOS QUE SE EJECUTEN EN WORKERS hoy en día?
El problema es que en esos WORKERS necesito tener instalado todo lo necesario para compilar y ejecutar los trabajos: SDKs, librerías, herramientas, etc:
- .net en la versión que manejemos en el proyecto
- Node.js en la versión que manejemos en el proyecto
- ...

Y.. no puede pasar que tengamos varios NodeJs para proyectos distintos? SI.. FOLLON.. ya necesito andar con workers paralelos.. o multiconfiguraciones...

La forma GUAY, Y SOPORTADA NATIVAMENTE (SALE GRATIS en €€ y en tiempo) es usar CONTENEDORES para ejecutar los trabajos.
Con una ventaja adicional, Los desarrolladores, testers y JENKINS, trabajan todos con el mismo entorno de ejecución, evitando problemas de compatibilidad y configuraciones distintas entre máquinas.

Queremos generar IMAGENES DE CONTENEDOR:
- Una con el código del proyecto COMPILADO, listo para ejecutarse, que tenga la versión de las librerías y herramientas y frameworks necesarias para su ejecución.
  Esa imagen la usaremos para qué? 
  - Para ejecutar las pruebas!
  - Para desplegar en nuestro entorno de ejecución
- Otra imagen, partiendo de la anterior, con el código de pruebas COMPILADO y listo para ejecutarse.

Esa imagen la puede usar desarrollo/testing en sus entornos locales... o la puede usar jenkins para solicitar la ejecución de pruebas, o la puede usar producción para desplegar la aplicación.

Y lo normal es que monte unos scripts SIMPLONES para las distintas fases del proyecto. Normalmente ya los tengo:
- npm run build
- npm run test
- npm run integration-test
- npm run e2e-test
- npm run package

Lo que pasa que en otra tecnología se llaman distinto:
- dotnet build
# Solo ejecuto unitarias
- dotnet test --no-build
- dotnet test --integration --no-build
- dotnet test --e2e --no-build
- dotnet publish

OYE.. creo 4 scripts tristones .sh/.cmd que todo el mundo pueda ejecutar facilito!

En los ficheros de pruebas, puedo hacer algo tan simple como añadirles TAGS: Por nombre de componente:
- Los ficheros de pruebas unitarias del componente RepositoryPostgresql tendrán un TAG específico : @RepositoryPostgresql
- Los ficheros de pruebas de integración, tendrán tags para los componentes que integren:
  - Por ejemplo, si integran RepositoryPostgresql y ServiceUser, tendrán los tags: @RepositoryPostgresql @ServiceUser
- Los ficheros de pruebas de sistema exactamente igual.. tags de todos los componentes que intervienen en la prueba.

Y cuando ejecuto las pruebas ejecuto las pruebas asociadas a determinados tags.

    ./probar-unitarias.sh   --tag=@RepositoryPostgresql
    ./probar-integracion.sh --tag=@RepositoryPostgresql
    ./probar-sistema.sh     --tag=@RepositoryPostgresql

Y eso lo ejecuto yo en local y eso lo ejecuta Jenkins.
Así cuando mando algo a Jenkins (GIT), tendré muchas más probabilidades de que si en local me funciona en el Jenkins también.
Y NO ME PASO LA VIDA ESPERANDO A QUE LAS PRUEBAS SE EJECUTEN.

Pero el poder ejecutarlo en local tiene otra ventaja enorme!
- GIT HOOKs!
  Esto SI ES ALGO QUE SOPORTA GIT NATIVAMENTE.
  Puedo forzar a que previo commit: Se ejecute un prettier, para normalizar la apariencia del código.
  Puedo forzar que antes de un merge a desarrollo se ejecuten las pruebas unitarias y las de integración... y si no no deje continuar con el merge.
  Incluso, lo primero que compile el código.

Esto fuerza PROCEDIMIENTO.,
Puedo ejecutar una tarea adicional dentro de los .sh.... que es CALCULAR COBERTURA DEL CODIGO. Por ejemplo en JS puedo usar nyc o jest --coverage. Y si no llego a cobertura, que el código no suba a rama dev.
ESTO ES IDEAL. Al principio NOS JODE. En 2 semanas estamos acostumbrasdos, y le empiezo a sacar el gusto.

---

> Qué es una pull request? Qué aporta? 

Es algo que soporta GIT? NO. En git no existe nada ni parecido al concepto de Pull Request.
Algunos servidores de alojamiento de remotos de gitofrecen esta funcionaldiad... bajo distintos nombre: Pull Request (GitHub), Merge Request (GitLab), Code Review (Bitbucket)

Qué aporta? Un procedimiento BUROCRATICO para revisar cambios antes de integrarlos en una rama... 

> Qué os aporta, en vuestro caso concreto de uso?

Control / Revisión / Procedimiento MANUAL!

Y por qué lo hago? Porque no me fio del trabajo de mi equipo de desarrollo o de mis procedimientos de trabajo, y necesito revisarlo antes de aceptar sus cambios.
Dicho de otra forma.. 

Si me fiase de lo que hace mi equipo de desarrollo, necesitaría yo someter a un procedimiento de revisión MANUAL (que va a introducir DEMORAS SIGNIFICATIVAS y carga de trabajo adicional para todo el mundo) cada cambio que se haga?

> Cuándo aporta crear una pull request.

En 2 escenarios:
- Cuando no tengo los trabajos AUTOMATIZADOS (Revisión, control, procedimiento)
- Cuando tengo un equipo de trabajo que no controlo... (200 tios desde INDIA, 120 de CHINA, 67 de RUSIA, 4 de pakistan y 98 de USA)... cada uno de su padre y de su madre. => PROYECTO OPENSOURCE POR INTERNET. Cualquier proyecto Opensource por internet se gestiona via Pull Request. IMPRESCINDIBLE... Porque NO ME FIO DE NADIE. Es gente que no conozco.

En una empresa, para un proyecto, suelo tener control del equipo de desarrollo.
Quizás haya alguno más novatillo.. le reviso... Si tengo que revisar a todo el mundo... tendría que preguntar acerca del proceso de selección que tenemos.

---

Necesitamos:
- Automatizar todo lo que pueda -> IMPONER PROCEDIMIENTOS
- Obtener CONFIANZA EN EL DESARROLLO:
  - PRUEBAS AUTOMATIZADAS + ANALISIS DE COBERTURA DE LAS PRUEBAS
     ^^
     Pruebas dinámicas
     Pruebas estáticas -> SonarQube, Lint...

---