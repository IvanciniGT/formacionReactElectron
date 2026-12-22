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