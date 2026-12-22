# HOOKS DE GIT

Hemos montado hooks de git para PRECOMMIT y para PREMERGE(develop + release + main).

No funciona ahora mismo en REBASEs.

GIT SISTEMA DE CONTROL DE CODIGO FUENTE DISTRIBUIDO (vs CSV o SVN centralizado).

DISTIRBUIDO es que cada participante del proyecto tiene su PROPIO REPOSITORIO!
Y solo la SUMA (UNION) De todos los repos daría lugar a una vista completa del proyecto.
NO SON COPIAS!

El usar convenciones en los commits está genial! Y El llevar commits por funcionalidad es una gozada! Es uno de los grandes beneficios de un SCM.

Pero... los humanos no somo máquinas lineales... Trabajamos como podemos.

...--dev----C7 -------------------------- C12 (Squash)
             \                           /
    featureA - C7 -> C8 -> C9 -> C10 -> C11
                  -> C8'

Tengo que implementar una funcionalidad muy concreta y abro mi rama.
Me pongo con ello, y me voy a comer! No he acabado.
Hago commit y pusheo: 
    C8 - Antes de la comida.. vaya a ser quese queme el ordenador y pieda todo!
         Este commit sigue convenciones?
    C9 - Lo con pruebas hechas... pasando. 
         C8' -> (Aquí podría haber hecho un ammend). GUAY! Se me puede olvidar!
    C10 - REFACTORIZACION (antes de esto.. quiero commit... a ver si la jodo)

REBASE los ideales... me ayudan a mantener historial mucho más limpio!

REBASE INTERATIVO!

El historial NECESITA MANTENIMIENTO <- REBASE INTERACTIVO.
Es una tarea que debería programar en el tiempo. Cada 2 semanas dejar 1 hora para mnto del historial.

El historial sirve para 2 cosas...
Y en general nos interesa 1 de ellas:
- Auditoria. (BUF!)
- Revert / Cherry-pick. Commit limpios.

MERGE

    hf1               C2 -> CHF1
                      /       \
    main.            C2 ---> CHF1 
                     /
    release        C2 (rc)  ------------------------------C7 (rc)
                   /                                     /
desa -> C1 ----> C2 --------------------+---------C6 -> C7 (=C6+(CHF1-C2)) CherryPick
         \       /                       \       /               PATCH
     f1   C1 -> C2                        \     /
           \                               \   /
     f2.   C1 --------> C3 -> C4 -> C5 ----> C6
                        --------   ---
                        SQUASH     DELETE

REBASE

    hf1               C2 -> CHF1
                      /       \
    main.            C2 ---> CHF1
                     / 
    release        C2 (rc)  ---------------------
                   /                            /
desa -> C1 ----> C2 ---------------------------C5'
         \       /                             / 
     f1   C1 -> C2                            /
                 \                           /
           f2.   C2 --------> C3' -> C4' -> C5'

Como tiene sentido un C6 (commit de fusión), en lugar de haber hecho un rebase?
- El problema está en la INTEGRACION DE COMPONENTES/CAMBIOS

    C5 tiene limpio la funcionalidad F2  (C5-C1) -> PATCH de la funcionalidad F2
    C5' tiene limpio la funcionalidad F2  (C5'-C2) -> PATCH de la funcionalidad F2
    También tengo limpia la funcionalidad del F1 : C2-C1 -> PATCH de la funcionalidad F1

Ahora los integro. Puede ser una integración limpia. O puede ser que al integrar tenga que introducir CAMBIOS EN EL CODIGO PARA QUE TODO FUNCIONE CORRECTAMENTE. Y no es un problema ni de F1 ni de F2, es un problema al integrar F1 y F2.
Si existen SOLO F1 o F2 limpios no necesito aquello, solo si están juntos.
Ejemplo :
    Una operación de alto nivel requiere dos operaciones de bajo nivel
    crearBoleto
        -> persistencia en BBDD
        -> pago

        En un caso como este necesito hacer uso de transacciones globales.
        - Si solo persisto, no no necesito transacción global.
        - Si solo realizo el pago, no necesito transacción global.
        - Pero si hago las 2 cosas si necesito transacción global.

            Y hemos ido creando esas funcionalidades por separado. Y no ha dado la cara el problema. Cuando integro es cuando surge.
            Y quiero dejar eso en historial... Y poder deshacerlo, etc. MERGE!

No tiene sentido hacer un rebase interactivo antes de publicar en una rama principal. Siempre lo usamos en lasramas secundarias para mantener un historial limpio antes de integrarlas.

---

BOLETO - Un tipo común de cambio

CANAL DE VENTA: Campo nuevo
    - WEB
    - APP
    - ???

Esto impacta a Backend y a frontales.
Este cambio es fácil o complejo? BASICAMENTE IMPLICA:
    - Nivel backend: Entidades/DTOs/Mappers
      - Servicios se deberían ver afectados? Repositorios? Controladores? NO
    - Nivel frontend: Modelos/DTOs/Mappers y componentes de renderizado
      - Quizas más cosas?
       
---

Empezamos por backend...
A nivel de backend tenemos muchos componentes.

    Repositorio   <- Servicio       <- Controlador
    EntidadBoleto    DatosBoleto       DatosBoletoDTORestV1
    Dominio       <-
    ModeloBoleto


            MAPPERS... que sirven de muralla de contención de cambios
            datosBoleto2datosBoletoDTORestV1()
            datosBoletoRestV12datosBoleto()
            modeloBoleto2datosBoleto()
            datosBoleto2modeloBoleto()
            entidadBoleto2datosBoleto()
            datosBoleto2entidadBoleto()


    <-------------------------------------
    BOTTOM                              TOP

O al menos empezar por controlador:
    - Necesito definir el contrato (API-REST) cuanto antes.
      Para qué? Para desbloquear al front!

Dicho eso.. que es lo primero que cambio o añado...
    Voy a meter un campo.


En el dominio del boleto?!?

Cuántas clases (o similar) tendremos con el nombre BOLETO?

---

Los boletos SI O SI DEBEN TENER UN CANAL DE VENTA ASOCIADO.

A nivel del contrato puedo:
- dejar null                        <<<
- Web
- App
- Mandatorio.. que lo pasen         <<<

En paralelo con esto tenemos otra cosa.
- Hay que modificar 10 cosas a nivel de backend y 10 cosas a nivel de1 o varios frontales...
  Para implemenatr este cambio al 100%

  Si lo pongo mandatorio, tengo que esperar a que todo eso esté acabado para liberar el cambio.. Y cuando va a estar en producción? De aquí a un año.
  Ponerlo como mandatorio, obliga a generar major del contrato. Lo que implica que inmediatamente tengo que generar un MINOR de la version actual con un DEPRECATED! en la función. Lo que me obliga a ir dando alternativa.


Tengo un contrato v1.1.1.

Que tiene dentro:
    POST /api/v1/boletos
        {
            ... (sin canal de ventas)
        }


Mis opciones son:
OPCION A: 
    Generar una v2.0.0
        POST /api/v2/boletos
            {
                ... 
                "canalDeVenta": "web" #mobile
            }

    Generar v1.2.0
    @Deprecated
        POST /api/v1/boletos
            {
                ... (sin canal de ventas)
            }

Hasta que salga la v2.0.0 a producción completa, como vamos a seguir trabajando? sin canal de venta <<< IMPORTANTE!
OPCION B: 

    Generar una v2.0.0
        POST /api/v2/boletos
            {
                ... 
                "canalDeVenta": "web" #mobile
            }

    @Deprecated
    Generar v1.2.0
        POST /api/v1/boletos
            {
                ...
                "canalDeVenta": opcional
            }
Si libero esto, los frontales pueden seguir operando? SI

Una cosa es que sea obligatorio.. otra cosa es CUANDO VOY A TENER AQUELLO LISTO... y necesito ir por fases.

Algo que podría hacer es... asumir que los boletos que llegan null son de Mobile. Porque hemos hablado con la gente de App y tienen el cambio listo. Lo van a sacar muy rápido y vamos en el mismo sprint!


// Edad <- Persona  (Tendré muchas clases para representar una persona)

// Restriccón: Edad > 18 && Edad < 120     INVARIANTE DE DOMINIO (RESTRICCIONES QUE SE DEBEN APLICAR SIEMPRE, en cualquier capa)
// Va asociado a la naturaleza del dato... Bássicamente estamos definiendo nuestro propio TIPO DE DATO!
La edad de un jugador no es un entero positivo... es un entero positivo entre 18 y 120, inclusive.

en otros lenguajes de programación, por ejemplo ADA, definiría un tipo de dato específico para la edad, con las restricciones incorporadas:

```ada
type Edad is new Integer range 18 .. 120;
```

En nuestro caso, la restriucción nos la da el propio ENUM, que es una lista cerrada de valores posibles.
Imaginad que lo hubiera definido como un entero:
1- Mobile
2- Web


Podemos definirlo a nivel de invariante o a nivel de dominio. Este caso es raro.. es un tipo de dato de dominio, pero con restricciones implicitas asociadas al propio tipo.
YO : INVARIANTE DE DOMINIO
CLAUDE: DOMINIO

---

Una vez hecho el cambio,. necesito generar el contrato para distribuirlo.
-> FRONTAL
-> BACKEND somo s nosotros.. ya puedo ponerme a implementarlo


---

CanalDeVenta en Dominio lo pondría como obligatorio. Pero en el enumerado dejaría un tercer valor: NO_INFORMADO, para representar los casos en los que no se ha especificado el canal de venta (por ahora).
Pero este enumerado, no sería el que publique via HTTP REST, la gente podría pensar que pueden NO_INFORMAR el canal de venta, y deben hacerlo.. Y SOLO CON : MOBILE y WEB.
Ahora que me pongo a implementar veo:
    - Invariante de dominio: CanalDeVenta puede ser NO_INFORMADO.
                                ^^
                                En algun mapper(ya veremos cual) se traducirá null a no informado.
                                ^^
    - A nivel de Api rest :  CanalDeVenta solo puede ser MOBILE o WEB.

En un momento dado quitaré ese valor.. y ambos enum podrán quedarse como solo 1.
Cuando quite la v1 de producción y pase a v2.

---


Ya habiamos decidido a nivel del contrato meter CanalDeVenta como opcional... en v1.2... y deprecarla para ir indicando que más adelante el campo será obligatorio.

- Capa dominio / Invariantes de dominio
  - Definir Canel de venta con sus valores
  - Alta de boleto, necesitamos canal de venta.. y aquí el venido el problema:
    - Opcion 1: Dejarlo opcional
      - 3 funciones dentro de dominio: Constructor: formalizar, reconstruir
      - BBDD: Entidad y migraciones (campo nuevo nullable en postgresql)
      - Capa servicio: nullable en la operación de alta

        Más adelante:
        - Hacer obligatorio el canal de venta en las 3 funciones de dominio
        - Hacer obligatorio el canal de venta en la base de datos (nueva migración de BBDD), con fullbackup
        - Hacer obligatorio el canal de venta en la capa de servicio (operación de alta)
        - Quitar en capa de controlador el nullable... hacerlo también obligatorio

            TOCO TODAS LAS CAPAS. TENGO QUE PROBAR TODAS LAS CAPAS
            Y TENGO QUE HACER MIGRACION DE BBDD

    - Opción 2: Dejarlo obligatorio
      - En el enum: Añadir: NO INFORMADO
      - En el mapper del controlador: Traducir null a NO INFORMADO
      - En el controlador: Propio Enum que no admita el n informado.. solo los otros
        Como vivir con ello:
            - Más adelante tendremos que:
              - Eliminar NO INFORMADO del enum
              - Eliminar enum del controlador (que trabaje con el de invariantes de dominio)
              - Simplificar mapper (eliminar mappeo del enum. ya no hará falta)

            TOCO CAPA DOMINIO Y CONTROLADOR
            NO HAY MIGRACION DE BBDD 

De hecho, en la realidad será más enrevesado, pero más fácil aún la opción 2.
Por qué?
- No tendremos ya datos en BBDD (Boletos) sin valor asignado? NO_INFORMADOS? De hisatóricos.. de ya creados? SI... Y los querré mantener.
- Es decir, internamente SEGUIRE TENIENDO el valor NO_INFORMADO en el enum... Y no hay que tocarlo!
- Lo que pasa es que a nivel de Controlador/Servicio/Dominio... ya no deben poder crearme datos con valor NO_INFORMADO. -> INVARIANTE NUEVA DE DOMINIO (que la puedo poner con una anotación) NO SE ADMITE EL VALOR NO_INFORMADO (en los datos NUEVOS... en los viejos si.. no llegan)

---

Dejo el campo como nullable. Es algo que permiten las BBDD
Me hacen una query directa a bbdd para una carga masiva... y me meten datos sin rellenar (el campo sin rellenar). Si el campo es nullable.. que impide eso?
Puedes montar un trigger de bbdd que valide que el campo no sea null y lance un error si lo es.

Lo mismo puede pasarte con el campo no informado... pero conceptualmente null != NO_DISPONGO_DEL_DATO

---

Postgres usa padding de 8 bytes para las columnas.

Con postgres es importante hacer tetris con las columnas... EL ORDEN AFECTA AL TAMAÑO QUE OCUPAN LOS DATO S EN LA BDD (No pàsa con Oracle, ni con MySQ, ni con MS SQL Server)

- Campo booleano: 1 byte
- Short: 1 byte
- Int: 4 bytes
- Long: 8 bytes
- Varchar: 50 caracteres (50 bytes)
Depende de como esten los campos, asi ocupa:

Tal y como está:
50 + 8 + 6 = 64 bytes 

    Boolean (1) + Short (1) + Int (4)  // CELDA DE 8 bytes
    Long (8)                           // CELDA DE 8 bytes
    + Varchar (50)                     // 50 bytes
    + Nos genera 64 bytes:

Si cambio el orden:

        Boolean (1)                     // CELDA DE 8 bytes
        Long (8)                        // CELDA DE 8 bytes
        Short (1)                       // CELDA DE 8 bytes
        Varchar (50)                    // 50 bytes -> Redondea a 56
        Int (4)                         // CELDA DE 4 bytes
        + Nos genera 84 bytes:  
      + 20 bytes de más ... entorno a un 22%


El problema no es solo que un dato ocupe un poco más... El problema es que en un bloque de BBDD (Página) entran menos datos... y muchos más datos se verán afectados: ROW_MIGRATION y ROW_CHAINING.

---

Tenemos un frontal webque queremos que con los memores cambios posibles... nos funcione bie con la nueva fuincionalidad del backend.

Sin hacer nada, los frontales siguen siendo compatibles (era de esperar... es un minor!)


Teniendo backend, por donde empezamos en frontal?
1. regenerar modelos desde el openapi

FASES:
1. Cambiar modelo del servicio de frontal.. haciendo uso de ese nuevo dato.
2. Cambiar el mapper del Servicio de Boletos
   Cómo lo cambiamos?
    - Mandar datos de un nuevo boleto al servidor para guardarlo
    - Recibir datos de un boleto existente desde el servidor para renderizarlo

   Básicamente si me llega dato lo paso, si no me llega dato lo ignoro.

    PREGUNTA... hacemos ese mapeo.. o directamente ponemos "WEB". NO
    Es un componente reusable. El mismo servicio frontal TS puede usarse para distintas app de frontal.

3.  Teniamos REDUX en medio... Trabajabamos con un estado centralizado y acciones que eran las que hablaban con el servicio de boletos. Puede ser que tenga sentido en algunos casos atacar directos al servicio. En general usar estados globales y acciones ya vimos que tenia ventajas...
   En cualquier caso, es un cambio de algun campo nuevo dentro de un MODELO... REDUX ni se mete!
   Si acaso las pruebas ... que pongamos alguna con el nuevo campo para asegurarnos de que todo sigue funcionando correctamente.

4. Componentes
   El que crea, al emitir evento/accion de creación de boleto, debe incluir el nuevo campo en los datos que envía al servicio. (este ya es especifico por canal)
   El que muestra, que obtenga el dato y lo saque por pantalla.

---
UNA PRIMERA FASE... que puede tener subfases.
DESPUES tenemos otra cosa: En un momento dato el campo puede ser obligatorio.
TRABAJO:

1. regenerar modelos desde el openapi (AUTOMATICO)
1. Cambiar modelo del servicio de frontal.. quitando el opcional (El script que tenemos me avisa) DIVERGENCIAS
2. Cambiar el mapper del Servicio de Boletos... si quiero... para evitar un error de lint
   Quitar la comprobacion de null
3. redux ni se entera
4. Mis componentes yatrabajan con el dato.. sin problema... Si acaso , de nuevo, para evitar el error de lint quitar la comprobacion de null al pintarlo (si es que no llegan boletos con el dato vacio (históricos) que haya que seguir representando.. en cuyo caso, no hago nada.)

---


Muy habitual es definir JOBs en Jenkins que hagan los pasos de commits a dev, release y main.
El problema es que mis hooks, en local, un desarrollador, con una opción de git se los puede saltar:

   git commit --no-verify

Esto quiero forzarlo.. y para forzarlo, lo hago controlado por un usuario que sé que no está jodiendo con puertas traseras: JENKINS.

Monto un pipeline en jenkins que es el que sube cosas de una rama a otra.
Jenkins no lo uso solo para las pruebas y despliegues.