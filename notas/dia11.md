
Componente: Pildora: Estado de un Evento
        ^
        Quiero un mínimo nivel de acoplamiento
        v
Componente: Tarjeta Mercado             |
Subcomponente: Botón de Selección       |  Admito un mayor nivel de acoplamiento
        ^           ^^^
        ^           La razón de existir este componentes es solo ESTRUCTURAR MEJOR EL CODIGO
        Quiero un mínimo nivel de acoplamiento
        v
Componente: Panel del Boleto
        ^
        Quiero un menor nivel de acoplamiento
        v
    Componente: Boleto de Apuesta                                       \
        Subcomponente: Linea del Boleto (Selección de un mercado)       / Mayor nivel de acoplamiento


---

# Cómo puedo establecer una comunicación entre esos componentes:

1. Comunicación padre-hijo a través de atributos HTML y EVENTOS
   ACOPLAMIENTO: ALTO
   DIFICULTAD:   BAJA

    padre -> hijo : Hace uso de atributos HTML
    hijo -> padre : Hace uso de eventos personalizados

    PROBLEMA: No hay mucho. Es una forma totalmente ESTANDAR en HTML.

        Aquí los atributos y los eventos son EL CONTRATO!


2. A través de servicios con Observables: RXJS
    ACOPLAMIENTO: MEDIO (se comunican a través de un servicio que tendrá un API)
    DIFICULTAD:   MEDIA

        Un componente se subscribe a actualizaciones de determinado tipo de información que proporciona un servicio (obtiene un Observable) y otro componente puede emitir cambios a través del mismo servicio.
        El servicio es el que persiste la información... a nivel local o remoto.

        PROBLEMA: Estas soluciones son muy customizadas. Yo defino mi api (CONTRATO), y hay un riesgo: Que distintas partes del sistema, al no seguir la misma convención, puedan generar inconsistencias o errores difíciles de rastrear.

    En general YO (SUBJETIVO) lo uso poco!

3. Comunicaciones entre componentes random (sin dependencia jerárquica en el DOM)
   A través de REDUX (y estados globales)
   ACOPLAMIENTO: BAJO (los componentes no dependen directamente unos de otros)
   DIFICULTAD:   ALTA (más trabajo INICIAL)

        Un componente puede despachar acciones que modifican el estado global, y otros componentes pueden suscribirse a cambios en ese estado.

        Es algo así como lo de los servicios... pero siguiendo un patrón más estructurado y estandarizado para la gestión del estado global. Y MAS REGULAR A LO LARGO DE TODA LA APLICACIÓN.

        PROBLEMA: La complejidad aumenta con el tamaño de la aplicación y la gestión del estado global puede volverse difícil de mantener si no se sigue una estructura clara. 
            -> EL ESTADO GLOBAL REQUIERE UN CONTROL MUY EXHAUSTIVO = SE TRATA COMO UN CONTRATO
        
        VENTAJAS GRANDES:
        - Acoplamiento al mínimo
        - Patrón muy estructurado para la gestión del estado global
        - Las utilidades adicionales que puedo tener:
            - Guardar todo el estado del sistema en un solo lugar (JSON) -> localStorage o incluso a un servidor remoto

        CONTRATO: 
            - Estado global -> Lo enmascaro a través de selectores (reducen aún más el acoplamiento)
            - Acciones

        CONTRATO: SELECTORES  +  ACCIONES

Estas formas de comunicación sirven para cualquier framework.
Hay frameworks/librerías que nos dan más o menos ayudar/herramientas/funcionalidades para implementar estas formas de comunicación de manera más sencilla y estructurada.

En concreto REACT la comunicación padre hijo con eventos /atributos se hace mediante PROPS.
Los atributos son prop (al final se traducen en código en argumentos de una función que gestiono YO)
Los eventos también son props, en este caso de tipo FUNCIONES (funciones de callback que gestiono YO)

Angular por ejemplo nos ofrece más funcionalidad en este sentido:
@Input() y @Output() para la egestión de atributos y eventos entre componentes padre e hijo.
Y tenemos Emisores de eventos (EventEmitter) para la gestión de eventos entre componentes padre e hijo.


<TarjetaMercadoConectado mercadoId="123">
    A través del ID se obtiene la información del mercado correspondiente.
    Y se inyecta a <TarjetaMercado> como atributos correspondientes.
    <TarjetaMercado 
        descripcion="Resultado final"
        ganadoras={["Real Madrid"]}
        selecciones={[
        {
            id: 1,
            descripcion: "Real Madrid",
            cuota: 1.85,
            tendencia: "neutral",
            resultado: null,
            estadoMercado: "abierto",
            elegida: false,
            apostable: true,
            apostada: false
        },
        {
            id: 2,
            descripcion: "Empate",
            cuota: 3.60,
            tendencia: "neutral",
            resultado: null,
            estadoMercado: "abierto",
            elegida: false,
            apostable: true,
            apostada: false
        },
        {
            id: 3,
            descripcion: "Betis",
            cuota: 4.20,
            tendencia: "neutral",
            resultado: null,
            estadoMercado: "abierto",
            elegida: false,
            apostable: true,
            apostada: false
        }
        ]}
        apostadas={[3]}
        elegidas={[2]}
        onElegir=FUNCION_DE_CALLBACK_SUMINISTRADA POR EL PADRE
        onQuitar=OTRA_FUNCION_DE_CALLBACK_SUMINISTRADA POR EL PADRE


            Los datos de las selecciones se inyectan como atributos en cada <BotonSeleccion> correspondiente.
            <BotonSeleccion
                descripcion="Descripción de la selección"
                cuota={1.5}
                tendencia="neutral"
                resultado={null}
                estadoMercado="abierto"
                elegida={false}
                apostable={true}
                apostada={false}
                onElegir=FUNCION_PROPIA_DE_TARJETA_MERCADO
                onQuitar=OTRA_FUNCION_PROPIA_DE_TARJETA_MERCADO
            />

            TarjetaMercado monitoriza si las selecciones han sido elegidas o eliminada,
            a través de funciones de callback.
            TarjetaMercado le dice a BotonSeleccion: OYE! Si te aprietan, me avisas llamando a una de estas funciones que te voy a pasar.
            En este momento, tarjeta mercado puede evaluar si EL RESTO DE SELECCIONES pueden ser apostables o no.
    </TarjetaMercado>
</TarjetaMercadoConectado>

Real Madrid – Betis
Resultado final

Real Madrid
1,85

Empate
3,60

Betis
4,20




El componente Boleto se subscribe al estado global:
  boletos > enEdicion > lineas
  Para sacar el detalle de la apuesta (boleto)

El componente BotonSelección notifica una acción al estado global para que se incluya esa selección en el boleto en edición:
    boletos > enEdicion > lineas  <<<< Se mete una linea nueva correspondiente a la selección elegida

        ACCION EN EL ESTADO GLOBAL QUE DICE:
            NUEVA_LINEA_EN_BOLETO_EN_EDICION -> nuevaSelección


El COMPONENTE BOLETO MUESTRA INFORMACION DE **UN BOLETO**.
El COMPONENTE BOLETO MUESTRA INFORMACION SOLO DEL BOLETO EN EDICION? Quiero esto?
O quiero que pueda sacar información de OTROS BOLETOS TAMBIÉN? Por ejemplo de los formalizados anteriormente?
> QUIERO REUSARLO

Y esto tiene una implicación: El boleto del que oy a sacar los datos dentro del componente BOLETO debe decidirse externalmente al propio componente BOLETO.
Si hago que el componente Boleto solo se suscriba a:
  boletos > enEdicion > lineas
Siempre sacaría información del boleto en edición, sin poder acceder a otros boletos.

Nuestro componente boleto DEBE RECIBIR ESA INFORMACIÓN DE UN COMPONENTE PADRE!
A través de ATRIBUTOS HTML (Opción 1)

El componente padre será el que determine (TOME LA RESPONSABILIDAD) de qué boleto concreto se está mostrando en el componente Boleto.

Puedo tener el componente PANEL LATERAL BOLETO:
    Este componente renderiza:
        - Un Componente Boleto
        - Un panel de boletos ya validados
    Y este componente tiene información de si. lo que se muestra es:
    - El boleto en edición
    - Uno de los boletos ya validados

Con las mismas, podría tener OTRO COMPONENTE: Tablero de Boletos ya validados
    Este componente renderiza:
        - Una lista de componentes Boleto
    Y cada componente Boleto recibe la información del boleto correspondiente a través de atributos HTML.

---

Definir un buen esquema de comunicaciones es CRITICO.
No siempre elegimos la 1 o la 3... muchas veces las vamos combinando.

Quien se subscribe al estado global es: PanelBoletoConectado
Este captura del estado global toda la información de los boletos ya validados y del boleto en edición y la suministra al componente: PanelBoleto, que es quien renderiza:
    - El componente Boleto, que por defecto muestra el boleto en edición
    - Un panel de boletos ya validados en CHIQUITITO
        ^^^
        Y captura un evento de estos ya validados para poder mostrar el boleto correspondiente en el componente Boleto.

Y aparecen distintos motivos por los que creamos componentes:
- Renderizar objetos en pantalla -> Componente Boleto, PanelBoleto, Tablero de Boletos ya validados
- Para comunicaciones -> PanelBoletoConectado, Tablero de Boletos ya validados Conectado


---

Buenas prácticas:
1. Empiezo siempre por definir el ESTADO GLOBAL. 
   Eso es independiente de los componentes que vaya a crear.
   Cuando empiezo creando componentes y viendo que necesitan esos compoentes del estado global... empiezo a liarla. ESTO APUNTA A QUE VOY A GENERAR ACOPLAMIENTO ENTRE COMPONENTES Y ESTADO GLOBAL.

   Cómo:
   - Pienso en los casos de uso de la aplicación
   - Pienso en los datos / operaciones que me ofrece el backend

    Yo se que tendré un listado de eventos... con filtros de búsqueda... que se habrá cargado.. que habrá dado error.. -> INFORMACION PARA EL ESTADO GLOBAL.
    Yo se que el jugador habrá ido haciendo apuestas... que tendrá formalizadas. Algunas pendientes de cerrar (que los eventos aún no se hayan resuelto) -> INFORMACION PARA EL ESTADO GLOBAL. Otras más antiguas.. que ya se hayan cerrado -> INFORMACION PARA EL ESTADO GLOBAL.
    Yo sé que el jugador irá haciendo nuevas apuestas... con nuevas selecciones y líneas -> INFORMACION PARA EL ESTADO GLOBAL.
    Y defino operaciones de alto nivel, que trabajen sobre el estado global <- CASOS DE USO!

2. Defino componentes concretos PARA RENDERIZAR CONTENIDO.
   No me centro en DE DONDE VIENEN LOS DATOS, sino en CÓMO RENDERIZARLOS.
   Estos componentes reciben los datos que necesitan a través de atributos HTML o props, sin preocuparse de dónde provienen esos datos.

    Dentro de este apartado puede haber componentes que NO SOLO MUESTREN DATOS, sino que permitan INTERACCIONES DEL USUARIO, como formularios, botones, etc., Esas interacciones las gestiono vía EVENTOS (funciones de callback que se pasan como props desde el componente padre).

        A estos componentes no les importa:
        - Ni de donde provienen los datos
        - Ni de cómo se gestionan los eventos que generan
  
3. Defino componentes conectados al estado global:
    - Extraer datos del estado global y pasarlos a los componentes de renderizado
    - Despachar acciones para modificar el estado global en respuesta a eventos generados por los componentes de renderizado

Y da igual que trabaje en ANGULAR, REACT, POLYMER, VUE...
La idea es siempre separar:
- Estado global
- Componentes de renderizado
- Componentes conectados al estado global

Alguos componentes de renderizado podré descomponerlos en subcomponentes para hacerlos más manejables, resusar código y mantener una estructura clara. IDEAL! Pero estos subcomponentes NI DE COÑA deben conectarse directamente al estado global. Menos aún que los componentes de renderizado principales.


---

CASOS DE USO:
- Ingresar
- Eventos -> Apostar
- Ver resultados y cobrar billetes
- Meter billetes

ESTADO GLOBAL DE NUESTRO SISTEMA:
    GRANDES AREAS / TEMAS / CONJUNTOS DE DATOS:
      - Datos del usuario
        - Datos de contacto
        - Preferencias del usuario (tema claro/oscuro, idioma, dificultades para leer)
        - Cartera (cuenta/billetes)
          - Operaciones de INGRESO/RETIRADA (ya realizadas / pendientes)
      - Listados de eventos [futuros (sobre los que puedo apostar) / pasados (sobre los que puedo consultar resultados)]
      - Apuestas del jugador [pendientes / cerradas pendientes de resolución / historial]
      - Gestión de errores
      - Notificaciones (cola de notificaciones). Se puede actualizar localmente, pero también puede depender de eventos del servidor
        - Su apuesta se ha formalizado
        - Acaba de comenzar un evento
