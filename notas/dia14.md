
# Qué nos ofrece Electron?

Es un framework / librería que nos permite crear aplicaciones que parezcan de escritorio (y que tengan comportamientos de app de escritorio **1 ) utilizando tecnologías web como HTML, CSS y JavaScript.

NOTA **1:
- En una web, puedo acceder a variables de entorno donde el corre el proceso del navegador? NO
- Puedo hacer uso de un fichero local? c:\Usuarios\Documentos\datos.txt ? NO
- Puedo mandar algo a la impresora? NO

Estas funcionalidades son ofrecidas por el Sistema Operativo. Dentro de una web, JS se ejecuta en un entorno totalmente aislado del sistema operativo.

En cambio si puede interactur con muchos recursos físicos del hierro (PC)... por ejemplo puede hacer uso de una GPU.

Ya dijimos que JS es un lenguaje compilado o interpretado? INTERPRETADO... Eso implica que cuando quiero ejecutar código JS necesito tener en el entorno donde sea que se ejecute el código, el intérprete de JS disponible. Dentro de los navegadores web, viene embebido un intérprete de JS que se encarga de ejecutar el código.

Lo que pasa es que también es posible ejecutar código JS fuera de un navegador.. para ello solo necesito un interprete que sepa interpretar código JS fuera de un navegador: Node.js.

## Qué aporta Node.JS?

Es SOLO un interprete de JS igual que el que existe dentro navegador? NO

NodeJS es un intérprete de JS... pero además trae 2 cosas adicionales:
- Funcionalidades internas que permiten interactuar con el sistema operativo, como acceder al sistema de archivos, variables de entorno, procesos, etc.
- API que me permite llamar a esas funciones. (librerías/módulos)

        MiAppJS
    -------------------------------
        Módulos propios de NodeJS
    -------------------------------
        NodeJS
    -------------------------------
        Sistema Operativo
    -------------------------------

Por ejemplo, puedo acceder a las variables del entorno donde está corriendo el proceso de NodeJS:

```javascript
console.log(process.env);
// process es un objeto global que representa el proceso de NodeJS en ejecución
// Y ese objeto está definido por el API de un módulo interno de NodeJS llamado 'process'
```

Por ejemplo, puedo leer el contenido de un archivo:

```javascript
const fs = require('fs');
const contenido = fs.readFileSync('c:\\Usuarios\\Documentos\\datos.txt', 'utf-8');
console.log(contenido);
// fs es un módulo interno de NodeJS que permite interactuar con el sistema de archivos
```

Node es quién me permite ejecutar apps de JavaScript fuera del navegador, interactuando con el sistema operativo y utilizando módulos internos para acceder a funcionalidades avanzadas.

## Qué caracteriza a una app de Electron?

Necesito electrón para montar una app que ruede dentro de un HOST LOCAL? NO
De hecho hemos creado en el curso muchas apps que NO USAN ELECTRON pero si que se ejecutan a nivel local.. incluso haciendo uso de funciones de SO.

En un proceso a nivel de sistema operativo, tenemos 3 canales de comunicación fijos (luego puedo abrir más):
- stdin (entrada estándar)
- stdout (salida estándar)
- stderr (salida de errores estándar)

Pero a priori, no tengo un entorno gráfico: VENTANAS, BOTONES...
Hay muchos lenguajes, que vienen con librerías que permiten crear interfaces gráficas de usuario (GUI) directamente. C++, vb, Java (Swing, JavaFX), Python (Tkinter, PyQt), etc.

En lugar de esto, nosotros podemos definir una GUI usando HTML/CSS/JS... ya lo hacemos con las webs.
Y quiero usar esto mismo para definir una app de escritorio (que se ejecute localmente), pero con GUI (interfaz gráfica de usuario).

Lo que pasa es que en una app web, los recursos / componentes de la GUI son provisionados por el navegador, no por el sistema operativo directamente.

Electrón nos ofrece una forma de crear aplicaciones de escritorio usando tecnologías web (HTML/CSS/JS), proporcionando un entorno gráfico y acceso a funcionalidades del sistema operativo que normalmente no están disponibles en un navegador.

Y para ello nos proporciona un navegador EMBEBIDO dentro de nuestra app, donde corremos el HTML: CHROMIUM.

CHROMIUM es un navegador opensource y gratuito... de google.
De chromium salen (se usa como base para el desarrollo) de múltiples navegadores: 
- Google Chrome
- Microsoft Edge
- Opera
- Brave
- Safari

Firefox no esta basado en Chromium, utiliza su propio motor llamado Gecko.

Lo que pasa... es que dentro del navegador me pueden cargar cualquier cosa. Desde el navegador no puedo dar acceso (por seguridad) a funcionalidades críticas del sistema operativo, como el sistema de archivos, la red local, o la ejecución de procesos nativos.

Cómo resuelve el trabajo electrón para que yo tenga una app con GUI (bonit y en HTML-> dentro de un navegador embebido) y al mismo tiempo pueda acceder a funcionalidades críticas del sistema operativo?

CREANDO 2 PROCESOS INDEPENDIENTES de SO:
- Proceso principal, donde corre un programa NODE.JS (Este SI tiene acceso a funcionalidades críticas del sistema operativo, como el sistema de archivos, la red local, o la ejecución de procesos nativos) 
- N Procesos de CHROMIUM (Cada uno corre un navegador embebido, donde se ejecuta el HTML/CSS/JS de la GUI. Estos procesos NO tienen acceso directo a funcionalidades críticas del sistema operativo, por seguridad) 

Y lo que nos permite es comunicar "facilmente" esos procesos.

Habilitamos mecanismos de comunicación Inter-Procesos (IPC) entre el proceso principal y los procesos de Chromium, lo que nos permite enviar mensajes y datos de manera segura entre ellos: INTERCAMBIO DE MENSAJES!
En linux, ese intercambio se hace vía SOCKET (SocketPair)
Windows se hace con PIPES (Named Pipes)

Esto se lo come ELECTRON! Yo me despreocupo.

Lo que definimos es un "CANAL DE COMUNICACIÓN" entre el proceso principal y los procesos de Chromium, que nos permite enviar y recibir mensajes de manera segura. Puedo tener muchos canales de comunicación simultáneamente, cada uno con un propósito específico. BASICAMENTE UN CANAL ES UN NOMBRE QUE IDENTIFICA EL TIPO DE MENSAJE QUE SE VA A INTERCAMBIAR.

Cómo funcionan esas comunicaciones?
Depende de la dirección de la comunicación (de quién envía el mensaje).

    PRINCIPAL -> VENTANA
        Un envío sin respuesta (fire and forget)
    VENTANA -> PRINCIPAL
        Un envío con respuesta (con una promesa)
        Un envío sin respuesta (fire and forget)

La comunicación siempre es asíncrona.

Hay ciertosd objetos que proporciona electrón para estos intercambios de mensajes
ipcMain             (se usa en el proceso principal para recibir y responder mensajes)
ipcRenderer         (se usa en los procesos de Chromium para enviar y recibir mensajes)

tienen funciones: 
.on(channel, dispatcher/hadler)       (escucha mensajes en un canal específico)
.send(channel, ...args)       (envía un mensaje a un canal específico)
        fire and forget
.invoke(channel, ...args)     (envía un mensaje y espera una respuesta, devuelve una promesa)
        promesa

Aquí hay otra cosa compleja.
Lo que tenemos son 2 hilos de 2 PROCESOS comunicandose (mandándose mensajes). Pero cada hilo (por estar en su propio PROCESO de SO) tiene su propia RAM
Esto significa que no pueden compartir directamente objetos en memoria. 
Para intercambiar datos, deben serializarlos y enviarlos a través del canal de comunicación (IPC).
Se hace una copia del dato.

    En JS "NORMAL", si tengo una función que llama a otra función, pasándole un objeto.. y la segunda función cambia un atributo de ese objeto, el cambio se refleja en el objeto original.

    ```js
    function modificarObjeto(obj) {
        obj.atributo = 'nuevo valor';
    }

    const miObjeto = { atributo: 'valor inicial' };
    modificarObjeto(miObjeto);
    console.log(miObjeto.atributo); // 'nuevo valor'
    ```

Aquí no pasa (IPC). Yo mando unos datos... y el proceso receptor recibe una copia de esos datos. Cualquier cambio que haga el receptor sobre esos datos no afectará al original en el proceso emisor.

Y hay otro tema:
- Lo que puedo mandar. Puedo mandar cosas que sean SERIALIZABLES... No puedo mandar objetos complejos. tipos de datos especiales como funciones, referencias a objetos del DOM, Date, etc., no se pueden enviar directamente a través de IPC.
- Tengo que tener cuidado cuando recibo un dato. Al final el código que se ejecuta siempre es JS(aunque lo haya creado en TS... se transpila), y al hacerlo se pierden LOS TIPOS DE DATOS. Y tengo que lidiar con esto.
- Un dato llega como "unknown" (desconocido) en cuanto a su tipo original, y tengo que verificar y manejar su tipo correctamente en el proceso receptor.

Además del proceso principal y del proceso(s) de ventana, hay otro concepto en electrón: PRELOAD SCRIPT

Eso es un programita (normalmente sencillo) que ELECTRON ejecuta dentro del proceso de ventana antes de que se cargue cualquier contenido web. Es el que habilita el IPC: Permite exponer APIs seguras y controlar la comunicación entre el proceso principal y el proceso de ventana.





Cada Sistema operativo habilita distintos mecanismos para la comunicación Inter-Procesos (IPC). Por ejemplo:
- Sockets
- Pipes
- Portapapeles
- Shared Memory





---


Problemas típicos de apps JS:
- RENDIMIENTO (Todo nuestro trabajo corre en el hilo principal de la app, lo que puede afectar la fluidez si hacemos operaciones pesadas)

NODE EJECUTA 1 hilo.
Otra cosa es trabajr con WEB WORKERS, que nos permiten ejecutar código JavaScript en hilos separados dentro del navegador, mejorando el rendimiento en operaciones pesadas. (PERO MUY DE AQUELLA MANERA... porque realmente esos hilos corren en un entorno aislado y no tienen acceso directo al DOM ni a muchas APIs del navegador). Es como si corrieran en su propio proceso (de hecho es lo que pasa)

- MEMORIA: Por el recolector de basura... Si lo apretas y no libera suficiente RAM.

El recolector de basura, cuando ve que la RAM está apretada se ejecuta y libera RAM. Y esto es normal, sano y tarda poco. Y esto ya te lo gestiona el Node o el intérprete de JavaScript, no necesitas preocuparte por ello directamente.

El problema es cuando no consigue liberar suficiente ram, y el recolector empieza a entrar en bucle! <<<
Y te tumba el rendimiento.
PERO ESTO ES MUY RARO EN APPS WEB JS . Puede pasarte en apps que se ejecuten de forma local:
La RAM Se usa para:
- Código de la app.
- Stack de ejecución (MUY PEQUEÑO)
- DATOS que se van generando con la app
- CACHE <<<<< PROBLEMA (Memory leak)
  Como empiece a meter cosas en cache, el GC no las libera.. y al final o hago un tratamiento eficiente de esa cache, o peto por falta de memoria.

El otro escenario donde puedes tener problemas de memoria es porque estés generando demasiados DATOS, que necesitan estar en paralelo en RAM y no se pueden liberar hasta que ya no sean necesarios. Esto puede ocurrir, por ejemplo, al manejar grandes colecciones de objetos en memoria o al procesar archivos grandes.
En SSR te puede pasar. demasiadas peticiones en paralelo pueden generar demasiados datos en memoria, lo que puede llevar a problemas de rendimiento o incluso a que el proceso se quede sin memoria.
PERO AQUI LA SOLUCION:
- Más memoria
- Menos trabajos paralelos (lo gestionas con una COLA de tareas, o más trabajadores en paralelo)

---

Cuando lanzo un programa, el SO crea un proceso asociado.
Un proceso es un ente LOGICO que agrupa objetos/recursos asociados a la ejecución de ese programa.
El procesotiene un ID. Y asociado a ese ID tenemos:
- Reserva de memoria RAM
- Canales de comunicación (entrada / salida, puertos, ...)
- Pila de ejecución de HILOS
- ...

Quén ejecuta el código es un HILO (Thread), que también son gestionados por SISTEMA OPERATIVO.
Cada vez que se abre un proceso (que vamos a ejecutar un código), el SO abre un hilo principal para ese proceso (MAIN), que será el encargado de ejecutar el código inicial. Este hilo puede crear otros hilos según sea necesario.

Cada hilo va recorriendo el código.. y tiene su propia secuencia de ejecución, su propia pila de llamadas (stack)y contexto. Esto permite que múltiples hilos puedan ejecutar código de manera concurrente dentro del mismo proceso, compartiendo recursos como la memoria, pero manteniendo su propio estado de ejecució (en la pila y contexto).

Ahora.. todos los hilos comparten RAM. Todos pueden acceder a la RAM del proceso.
El sistema operativo es el que da tiempo de ejecución en CPU a esos hilos... Quien ejecuta luego el código es un CORE de la CPU de la máquina. Quién lleva el código a la CPU es el hilo.


NODE SOLO PERMITE TENER UN HILO DE EJECUCION. NO PUEDO LANZAR OPERACIONES SIMULTANEAS.
Puedo lanzar operaciones en PARALELO? SI (async/await, Promesas, callbacks)... pero es no significa que se ejecuten SIMULTANEAMENTE.. para eso hacen falta HILOS.Los interpretes de JS habilitan en el hilo de ejecución de código (el único que hay) un mecanismo llamado EVENT LOOP (en otros lenguajes: KOTLIN tenemos algo similar llamado COROUTINES), que permite gestionar la ejecución de tareas paralelas/asincrónicas de manera eficiente, aunque todo siga corriendo en un solo hilo.

Lo que se hace es dejar anotadas operaciones pendientes .. que por algún motivo están a la espera de ser ejecutadas. Cuando el hilo principal termina la ejecución de su tarea actual, revisa si hay operaciones pendientes y las ejecuta en el orden correspondiente, gestionando así la concurrencia de manera eficiente sin necesidad de múltiples hilos.

PERO SOLO HAY UN HILO DE EJECUCION!


PILA? Es una estructura de datos.. como una lista, solo que sigue un comportamiento LIFO (Last In, First Out), es decir, el último elemento que se agrega es el primero en ser retirado. Esto es útil para gestionar la ejecución de funciones y el contexto de cada hilo, ya que cada llamada a función se apila y se desapila cuando termina su ejecución.


En el caso de SSR es interesante por SEO.
Puedo poner un proxy proxy delante que en base al client haga el renderizado del contenido en el servidor (SSR) y luego lo entregue al cliente, mejorando así el SEO y la velocidad de carga inicial.


SEO... que pasa por SEO?

SEO es posicionamiento en motores de búsqueda (Search Engine Optimization), es decir, las técnicas y estrategias que se utilizan para mejorar la visibilidad y el ranking de un sitio web en los resultados de búsqueda de motores como Google.

Eso tengo XX Páginas de mi app... LANDING, PRODUCT, ABOUT, CONTACT, etc. Cada una de estas páginas puede ser renderizada en el servidor para mejorar el SEO y la experiencia del usuario.

Lo que es la parte provada de la APP, que es la más dinámica, eso no va por aquí!


---

En nuestro caso, la app de Electrón lo que está pensada es para poder ejecutarse en dispositivos físicos de un local de apuestas e IMPRIMIR un boleto.

Nuestra app puede usar distintos tipos de impresora:
- Impresora REAL / FISICA  conectada localmente
- Impresión PDF            -> Se genera un archivo (en local)

Desde una app web no puedo acceder directamente a las impresoras locales del dispositivo, ni generar archivos PDF de manera nativa. 

Para esto necesitamos una app de escritorio (que tenga acceso a las funciones de SO).

La parte VISUAL (WEB), es exactamente la misma que tendríamos en una app web normal.
Lo único que ante determinados eventos, querremos despachar acciones que interactúen con el sistema operativo, como imprimir un boleto o generar un archivo PDF. Esto se hace a través del proceso principal de Electrón, que tiene acceso a estas funcionalidades.


    LOCAL(lo trato como un BACKEND)       FRONTAL
   ----------------------------------     ----------------------------------
    PRINCIPAL         >  IPC (CANAL) <    SERVICIO <  VENTANA (Renderer)
    - Imprime
    - Genera PDFs locales


El mecanismo de comunicación es similar a WebSockets, pero con la posibilidad de tener resuestas con promesas cuando sea el renderer (ventana) quien haga la solicitud.

Websocket es asíncrono sin respuesta.

---

# La app WEB (GUI de nuestra app de escritorio).

Esta app se va a comunicar con BACKEND HTTP REST REAL DE MI ENMPRESA...
Se comunicará con el BACKEND LOCAL (Proceso principal de Electrón) a través de IPC para realizar acciones que requieran acceso al sistema operativo, como imprimir boletos o generar archivos PDF.
PERO... hay otra cosita... De donde saca los HTML y los JS y los CSS? De un servidor remoto? De un servidor local...
Ese servidor local lo montamos también con Electrón, utilizando el proceso principal para servir los archivos estáticos (HTML, JS, CSS) a la ventana (renderer) de nuestra app.

Las URLs de nuestras páginas cargadas desde un servidor local que pinta tendrán?

http://localhost:3000? ESTO ES UN PROBLEMON de SEGURIDAD

En el servidor querremos tener habilitado CORS... y en cliente.

Básicamente en CORS usamos nombre de dominio o dirección de origen para permitir que ciertas solicitudes sean aceptadas por el servidor. Por ejemplo, si nuestro servidor local corre en `http://localhost:3000`, debemos permitir este origen en la configuración de CORS del servidor.

Además, tampoco sabemos qué puertos podría haber abiertos en el host.

Lo que vamos a definir es un PROTOCOLO PROPIO DE COMUNICACION:

    consola://app/index.html

    Eso lo usamos de origen, y de paso, así sabemos enrutar las peticiones a nuestro "servidor" local dentro de Electrón sin tener que saber nada de los puertos ni de la configuración de red del host.


---

# Qué ofrece electrón:

Proceso principal
    - Definir unos canales de comuniación:
       NOMBRE_CANAL <> HANDLER (función que procesa las solicitudes recibidas)
    - Configurar servidor http local para servir app
    - Abrir ventanas, pidiendo que:
      - Se ejecute el puente (archivo de comunicación con el proceso principal)
      - Se cargue la URL de la ventana (por ejemplo, consola://app/index.html)

N Procesos Renderer (Chromium)
    Dentro de cada uno, ejecutamos un archivo (lo que hemos llamado puente) que define/contiene las funciones de comunicación con el proceso principal a través de IPC, así como otros datos de entrada que queramos compartir / pasarle al renderer desde el proceso principal
        NOMBRE_CANAL <> FUNCIÓN_DEL_PUENTE (función que llama al proceso principal a través de IPC)

Lo único de lo que debemos preocuparnos es de definir bien:
- Lo que debe ejecutarse en el navegador
- Lo que debe ejecutarse en el proceso principal
  - Aquí queremos solo lo que necesite de Sistema Operativo
- Y las comunicaciones entre ambos (proceso principal y renderer)

---

ServiceWorkers?

Estoy preparando mi boleto... y voy cargando datos... Y lo mando.. y me dice que no hay conexión. LA HE JODIDO.

Puedo montar un serviceworker, que haga de proxy/cache de las solicitudes, de manera que si no hay conexión, pueda servir los datos previamente almacenados en caché.

Un service worker es otro proceso que corre independiente del hilo principal de la aplicación, y puede interceptar y manejar las solicitudes de red, así como almacenar en caché los recursos para su uso posterior, incluso cuando no hay conexión a internet.


El montar un proxy / cache / persistencia local es muy habitual.
Podemos montarlo con un service worker, que actuará como intermediario entre la aplicación y la red, gestionando la caché y las solicitudes de manera eficiente.

Pero podría montarlo también directamente en el proceso principal de Electrón, gestionando la caché y las solicitudes desde allí, aunque usar un service worker tiene la ventaja de que funciona de manera independiente y puede seguir sirviendo contenido incluso si el renderer se recarga o se cierra.

En el proceso principal puedo hacer hetch (uso del api fetch) para realizar solicitudes de red y gestionar la caché de manera centralizada, sin depender del renderer.
En general esto es más complejo (los mecanismos de comunicación).


LO NORMAL ES :
- En el proceso principal de electrón SOLO LO INDISPENSABLE QUE REQUIERA DE SISTEMA OPERATIVO O ACCESO A RECURSOS CENTRALES (como la red, el sistema de archivos, etc.)
  ^^^ Y realmente eso seria una librería de NODE
- En la app electrón:
  - Importo webapp
  - Importo librerias Node para el proceso principal
  - Monto los canales de comunicación entre ellos.

---

SERVICIOS (Muchos serán iguales y otros específicos de cada caso)
STATE
    LONCHAS (SLICES) Y MUCHOS SLICES SERÁN IGUALES (REDUX)
COMPONENTES... aquí ya depende.. puede haber alguno que reutilices y otros que sean muy diferentes para lo mismo.
    RENDERIZACION/LOGICA DE COMPONENTE
    GESTION DE ESTADO/MAQUINA DE ESTADOS/LOGICA INTERNA DEL COMPONENTE < REUTILIZABLE

---

Comunicaciones:
    Principal -> Ventana :  send ~ fire-and-forget
    Ventana -> Principal :  send ~ fire-and-forget
    Ventana -> Principal :  invoke ~ request-response
Dentro de electrón hay mecanismos adicionales para comunicación:
    Ventana -> Ventana :      MessageChannelMain/ MessagetPort 
        Comunicación entre 2 procesos cualesquira, con respuesta en ambos sentidos
            Sincronizar el estado global
            Como en efecto REDUX, cada cambio se propaga a todas las ventanas o algunos de ellos...
    utilityProcess.fork       Montar un proceso secuendario asociado al PRIMARIO, para sacar trabajo pesado del primario (y no joder el hilo si hay mucha carga de trabajo).
        Esto es algo parecido a un ServiceWorker en Web.

        He usado estas cosas para harcer rendrización vía GPU y cálculo de físicas en JUEGOS 3D dentro de un navegador.
