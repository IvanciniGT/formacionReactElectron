
PANTALLA
    Listado de eventos
        Evento (interactuable). Si lo pulso me lleva al detalle
    Paginación con scroll infinito
    Poder seleccionar
    Apostar...

        Cada evento... que mostramos?
            Nombre
            Categoria
            Estado
            Fecha y hora
            Descripción
            Número de mercados?
            Mercado principal

        Cómo se ordenan los eventos?
            Por hora
            Destacados

    Filtros
        Estado del evento: En vivo, finalizado, próximo...

---

# Componentes que me interesa desarrollar.. que voy a poder reusar

    PASTILLA ESTADO DE UN EVENTO
        [ EN JUEGO   ]
        [ APLAZADO   ]
        [ CANCELADO  ]
        [ FINALIZADO ]
        [ PRÓXIMO    ]       [ Fecha / hora ]

        Estamos a día 10 de Diciembre.

                Partido A                       [ En juego ]
                Partido B                       [ Empieza en 34 minutos ]   Lo resato de alguna forma frente a los de abajo!
                Partido C                       Mañana a las 20:00       Hoy a las 20:00
                Partido D                       El jueves a las 20:00
                                                El día 17 a las 20:00
                Carrera 1                       Aplazado
                Carrera 2                       Cancelado
                Carrera 2                       Finalizado

        Qué datos de entrada necesita este componente?
            - Fecha/hora
            - Estado
            - Potencial fecha nueva
            - (Fecha / hora actual) lo saca interno.... o se lo pasamos.
        Datos internos?
            - Hora a la que me ha llegado el dato (interna)
        Formato:
            - ClaseCSS en base al ESTADO

    OPCION 1
    <pildora-estado-conectada idEvento="E1"></pildora-estado-conectada>

    OPCION 2
    <pildora-estado fecha="2024-12-10T20:30:00" estado="proximo" potencialFechaNueva="2024-12-10T21:00:00"></pildora-estado>


        HOY ES 10 de diciembre a las 20:00          ESTO LLEGA
        Empieza el evento A el día 10 a las 20:30   ESTO LLEGA
            Qué saco en pantalla?          "[Empieza en 30 minutos]"
            Y a las 20:01 que saco?        "[Empieza en 29 minutos]"    
            
        El componente se ejecuta dónde? EN EL NAVEGADOR DEL USUARIO.
        Y la hora del navegador del usuario es buena?  o no!
            Nosotros le mandamos hora de comienzo!              HORA inicio \
            Nosotros le mandamos hora actual!                   HORA real   /   HORA inicio - HORA real -> Dentro de cuando empieza
            Y él anota la hora a la que recibe eso.             HORA local  -> Para ir calculando el tiempo restante hasta el inicio del evento
        
        Escenarios raros....
            Como paso de [ Empieza en 34 minutos ] -> [ En juego ]? Cuando la cuenta con la hora local sea 0?
            Y si se ha retrasado? ME TENDRA QUE LLEGAR DE BACKEND
            Lo que puede dar lugar a inconsistencias...
                Que llegue a   [ Empieza en -1 minutos ] ?????              [Va con retraso: Debería haber empezado hace 2 minutos ]

        Cuando está en Vivo...  [En juego ]?

            Resultado
            Tiempo jugado
            Termina en

        MAQUINA DE ESTADOS... En qué estados puede estar el componente?
         - PRÓXIMO
           - Lejano                         El día 17 de Diciembre a las 22:00
           - Mañana                         Mañana a las 18:00
           - Hoy                            Hoy a las 20:00
           - Cercano (Cuenta atrás)         Dentro de 30 minutos
           - Cercano-Retrasado              Debía comenzar hacer 5 minutos
         - EN JUEGO
         - CANCELADO
         - APLAZADO
         - FINALIZADO

                                         5
                        +---------------------------+
          0        1    |     2              3      v    4 
          -> LEJANO -> CERCANO -> CON_RETRASO -> EN_JUEGO -> FINALIZADO
                | 6     | 7           | 8           | 9
                +-------+-------------+-------------+
                        v             v
                    CANCELADO     APLAZADO 

            EFECTOS en las transiciones?                EFECTO
                 0  =>                              setTimeout( ()=> transicionar_1, en (tinicio - tactual - 6 horas));
                                                    Que transicione a CERCANO 6 horas antes de que comience
                 1  =>                              Que transicione a CON RETRASO cuando debiera haber empezado.
                 2  =>                              NO

        Una cosa es el estado del EVENTO y otra el estado del componente
            Dónde guardamos el estado del evento?           En el estado GLOBAL de la aplicación... junto con el resto de datos del evento
            Dónde guardamos el estado del componente?       En el estado LOCAL del componente

    HTML

         <pildora-estado-evento eventoId="eventoA"></pildora-estado-evento>

            Cómo se renderiza.. con que HTML:

                   <div class="pildora-estado-evento"> 
                        <span> Dentro de 30 minutos </span>
                   </div>
                   <div class="pildora-estado-evento"> 
                        <span> Mañana a las 12:00h </span>
                   </div>
                   <div class="pildora-estado-evento"> 
                        <span> El día 17 a las 22:00h </span>
                   </div>

            Monto un sistema MULTILINGUE? SI
            Dónde van los textos? Fichero.... de traducciones (i18n)
            El texto... se genera por el JS desde ese fichero?           Dentro de 30 minutos

            - Tratar esos textos como CONTENIDO                    JS           Lo más sencillo




        Soy el frontal...
            Me llega el evento Partido A que se juega a las 18:00h (son las 12:00): PROXIMO
            Me llega el evento Partido A que se juega mañana a las 18:00h: PROXIMO






    Mercado?
        Nombre mercado
        Selecciones: 
            Nombre
            Cuota
            Tendencia

        ¿Marcan goles los 2 equipos?

            SI              NO
            2.50           1.87 ^

            Queremos poner coloritos o algo? Resaltrarlos de alguna forma?
                En base a la tendencia....
                Seleccionado para usar este componente para apostar...
                Y si ya le he metido pasta? Lo querré marcar en base al que he apostado
                El ganador/perdedor o el que va ganado

        Dónde se muestra este componente? 
            En la lista de eventos... para ver los mercados disponibles y como van
            A la hora de hacer una apuesta
            Mientras se juega un partido
            Cuando ha acabado un partido

        DATOS INTERNOS:
            Nombre mercado
            Estado
            Resultados del mercado
            Selecciones: 
                Nombre
                Cuota
                Tendencia
                Estado
            Si es seleccionable para apostar (en base al estado de la selección / mercado)
                La selección que esté marcada para apostar
            Apuestas del usuario?

        MAQUINA DE ESTADOS? 

---

COMPONENTE SELECCION


        Selecciones: 
            Nombre
            Cuota
            Tendencia

                        NO
                       1.87 ^

            Queremos poner coloritos o algo? Resaltrarlos de alguna forma?
                En base a la tendencia....
                Seleccionado para usar este componente para apostar...
                Y si ya le he metido pasta? Lo querré marcar en base al que he apostado
                El ganador/perdedor o el que va ganado

        DATOS INTERNOS:
            Estado del mercado
            Resultados del mercado
            Selecciones: 
                Nombre
                Cuota
                Tendencia
                Estado
            Si es seleccionable para apostar (en base al estado de la selección / mercado)
                La selección que esté marcada para apostar
            Apuestas del usuario?

        MAQUINA DE ESTADOS? 

            En que estados puede estar una selección?
                Seleccionado / No seleccionado
                Apostada / no apostada
                Apostable / No Apostable (finalizado el evento)

                Le damos coherencia a eso?

                        Abierta -> Cerrada
                                -> Cancelada

                        Estando Abierta:
                            Apostado/No apostado
                            Seleccionado/No seleccionado

                            ¿Puedo apostar a todas las selecciones disponibles? Se permite? NO
                                Apostable / no apostable                viene condicionado por?
                                                                            Estado general de la sección/mercado/evento
                                                                            El resto de selecciones a las que haya apostado previamente

                Cuántas máquians de estados tenemos independientes?
                - Seleccionada
                - Apostada
                - Apostable / Seleccionable
                - Ganado / Perdido
                - Estado general de la selección/mercado/evento : Abierta / Cerrada / Cancelada
                
                Hay relaciones entre ellas:
                    Cerrada / Cancelada -> Seleccionada = false y Apostable = false
                    Abierta             -> Seleccionada = ???   y Apostable = Depende de las otras elecciones


                          3   
                        +--+
                   0    |  v   1 
                   -> Abierta -> Cerrada 
                              -> Cancelada
                               2

                                        EFECTOS:
                            1 y 2       Seleccionada = false, Apostable = false
                            0           Apostable = Dependiendo de otras selecciones
                            3           Apostable = Dependiendo de otras selecciones        Cuando se haga una apuesta en otra selección

                                        Ganado = Si apuesta && Resultado correcto


FALTARIAN EVENTOS en nuestros componente: onSeleccionado....




    Listado de mercados?
    Evento
    Listado de eventos


---

Para qué va a usar un usuario (jugador) este listado?
- Para ver los eventos disponibles
- Para ver sus favoritos


---

UX/UI

UserPersona
- Comunicación en el equipo
- Empatizar/Ponernos en la situación del usuario

    Jugador ocasionales
    Jugador habitual
        > Juanfran
            Edad -> Condiciona de alguna forma sus conocimientos informáticos.
          Qué quiere?           Jugar / Ganar dinero
          Qué necesita?         Necesita un sistema que le permita apostar de forma sencilla.. en una cosa.. en muchas?
          Es un jugador 
            ocasional?          Conocedor del sistema
            habitual?           Conoce poco el sistema
          Apuesta en muchos mercados o en pocos?
            Solo futbol... Pero 1 evento o muchos... 1 mercado o muchos?
            Suele apostar en pocos mercados... de pocos eventos
            Es forofo del Barça
          Puntos de dolor?
            Dificultad para encontrar eventos de su interés
            Complejidad en la navegación del sistema de apuestas
            Falta de información clara sobre los mercados
            Riesgo de perder dinero por decisiones rápidas o impulsivas
 
Storyboards

    Juanfran                                                                                Que siente?                                     Qué le puede joder?
    - Juanfran está tirado en el sofá de su casa....                                        
    - se acuerda que hay un partido del barça y quiere apostar                              Emoción... está pensando en volverse rico!      Nada
    - accede a nuestro sistema y busca el partido del Barça para apostar                    Está igual... entregado a la causa!             Que tarde en encontrar el evento
    - lo encuentra y ahora? selecciona el mercado que quiere apostar                        Dudas (muchos mercados.. muchos números...)     Se puede sentir abrumado/
                                                                                                                                            saturado de información ???
                                                                                                                                Conseguimos que se decida
    - le sale una tarjeta para hacer la apuesta                                             Adrenalina                                      Que se lo pongamos dificl.. 
                                                                                                                                            que tarde
    - Dar al botón de apostar                                                               GUAY! EUFORIA -> DOPAMINA!
           - Si tiene pasta guay!                                                           Dopamina!
           - Si no tiene pasta                                                              Frustración / Decepción                         Que tarde mucho
                                                                                            Dopamina!  GENIAL! estás a un paso!
    - Hace la apuesta... se le notifica.
    - Se va? O sigue buscando otros eventos para apostar.


    Juanfran
        - Apostó en 2 eventos... 5 mercados.                                                Adrenalina!
          - Barça x Valencia.. GANA ... y otros 2
          - Madrid x ??? QUE SE JODA Y PIERDA!
        - y llega el sábado...
        - accede a nuestro sistema y quiere ver los eventos en los que ha apostado... y sus apuestas.
        - y de paso otros eventos que estén en el momento... o más mercados dentro de esos eventos en los que ha apostado

Cuando accede al sistema, cual le muestro (HOME)
    - Si no tiene apuestas ahora mismo... y o es día dee eventos gordos -> Todos los eventos...para que busque uno en el que apostar
    - Si tiene apuestas activas ... o si es día de eventos gordos       -> Mostrar sus apuestas y eventos relacionados, con opción de explorar más mercados dentro de esos eventos.

Necesitaré tener un perfilado del usuario... qué tipo de evetnos le gustan, qué mercados prefiere, y su historial de apuestas para poder personalizar la experiencia y mostrarle los eventos más relevantes.