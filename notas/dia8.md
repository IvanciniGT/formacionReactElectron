
# Crear Componentes Web
                HTML                    REACT
- name          TAG HTML                Nombre de una función
- Inputs        Atributos HTML      \   Properties
- Outputs       Eventos Custom      /   Properties (funciones de callback)
- HTML                                  JSX (React) (Plantillas HTML con JavaScript embebido)
- CSS
- Estado                                useState(React)
                                        useReducer(React)

Lo primero diseño el componente. Inependientemente del framework o librería que use, debo definir su estructura, sus entradas y salidas.
1. DEFINIR EL CONTRATO (API):
   - name
   - inputs
   - outputs
2. ANALISIS DEL ESTADO INTERNO DEL COMPONENTE
   - Que sea muy sencillo el estado interno
   - Que se más complejo
   - Que sea muy complejo
   En cualquiera de los casos, vamos a modelar el estado interno el componente mediante una MAQUINA DE ESTADOS FINITA.
   Dependiendo la complejidad del componente, la implementacion de esa máquina de estados puede ir:
   - De un triste booleano
   - A un ENUM
   - A una máquina de estados más compleja (con transiciones y guardas, efectos, propiedades definidas) <- REDUCERS

   NOTA: Un componente puede tener asociadas VARIAS MAQUINAS DE ESTADO... porque el componente mantenga varios ESTADOS INTERNOS INDEPENDIENTES. En ocasiones, esas máquinas de estado están ligadas entre sí, y los cambios en una pueden afectar a las demás.

   Para casos complejos, pero no tan complejos, podemos implementar nuestro propio motor de máquinas de estados.
   Para casos más complejos , podemos recurrir a librerías especializadas en la gestión de máquinas de estados, como XState.
3. IMPLEMENTACION DEL COMPONENTE:
   - Definir la estructura HTML     <--- MUY IMPORTANTE USAR HTML SEMANTICO. Nunca usamos el HTML para formato.
   - Definir los estilos CSS
   - Implementar en base a la librería:
     - JSX
     - Implementar la lógica de estado interno (useState, useReducer o máquina de estados)
     - Manejar las entradas (props) y salidas (eventos o callbacks)
     - Asegurar la correcta interacción entre las máquinas de estado internas si existen

---

# A qué nos referimos con ESTADO de un componente / aplicación?

ESTADO es una representación de la SITUACION en la que se encuentra un componente o una aplicación en un momento dado, que condiciona su comportamiento (por ejemplo la forma en que se renderiza o interactúa con el usuario).

Los componentes de una app pueden estar en distintos estados. En el backend IGUAL!
Una situación/Un Estado es algo en lo que se ESTÁ! UN COMPONENTE ESTA EN UN ESTADO.

Para identificar los estados simplemente escribimos:
> Mi componente está __________ <- Lo que ponga aquí es un estado
                      cansado
                      durmiendo
                      feliz
                      ^^^^^^
                 COPULA O ATRIBUTO (Qué tipo de palabra puede ser una cópula o un atributo? ADJETIVO, SUSTANTIVO ADJETIUVADO, PARTICIPIO o GERUNDDIO ADJETIVADOS)
    Es ua oración COPULATIVA! (verbos ser, estar o parecer)


> Contador. Un componente web que cuenta números, hasta un límite.

ESTADOS:
- ESPERANDO
- CONTANDO
- ACABADO
- PAUSADO

TRANSICIONES: Los cambios de estado permitidos dentro de la máquina de estados del componente.
Las transiciones se nombran mediante VERBOS! Son ACCIONES!!!!!
- ESPERANDO -> CONTANDO : iniciarConteo
- CONTANDO -> ACABADO : finalizarConteo
- ACABADO -> ESPERANDO : reiniciarConteo
- CONTANDO -> PAUSADO : pausarConteo
- PAUSADO -> CONTANDO : reanudarConteo

En teoría de máquinas de estados, aparecen otros conceptos, sobre todo en formulaciones modernas o en teorías/modelos modernos.
Las más antigua solo contmplaban ESTADOS Y TRANSICIONES.
Los modelos más modernos hablan de PROPIEDADES, GUARDAS y EFECTOS.

PROPIEDADES: Son los datos asociados al componente que se ven afectados DE ALGUNA FORMA por la máquina de estados.

GUARDAS: Son condiciones que deben cumplirse para que una transición de estado pueda ocurrir.
- Podemos definirlas de 3 formas:
  - Guardas a nivel de transición: Condiciones que deben cumplirse para que una transición específica pueda ocurrir.
  - Guardas para llegar a un estado: Condiciones que deben cumplirse para que un estado específico pueda ser alcanzado.
  - Guardas para salir de un estado: Condiciones que deben cumplirse para que un estado específico pueda ser abandonado.
- Una guarda es un IF. Permite o no la transición.

EFECTOS: Son acciones que se ejecutan como resultado de una transición de estado.
- Podemos definirlas:
  - Efectos a nivel de transición: Acciones que se ejecutan cuando ocurre una transición específica.
  - Efectos para llegar a un estado: Acciones que se ejecutan cuando se alcanza un estado específico.
  - Efectos para salir de un estado: Acciones que se ejecutan cuando se abandona un estado específico.

Estos efectos y las guardas son las que pueden USAR / ESTABLECER las PROPIEDADES!


Otra cosa son las propiedades asociadas internamente a mi componente.
Y algunas de ellas, no todas, pueden estar condicionadas por los estados.. y sus transiciones.
PROPIEDADES INTERNAS ASOCIADAS AL COMPONENTE (Condicionadas por la máquina de estados algunas de ellas)
- Valor actual
- Límite máximo
- Incremento
- IntervaloDeIncremento (cada cuanto?)
- TemporizadorDeIncremento

ESPERANDO -> CONTANDO : iniciarConteo(Límite_máximo_EXTERNOS, Incremento_EXTERNO, IntervaloDeIncremento_EXTERNO,
                                      onConteoIniciado: ()=>{}, 
                                      onValorActualIncrementado: (numero)=>{},  <- Ese numero es el valor actual
                                      onConteoFinalizado: ()=>{}, 
                                      onConteoReiniciado: ()=>{},  <- FUNCIONES a las que invoco,
                                      onConteoPausado: ()=>{},
                                      onConteoReanudado: ()=>{}
                                     )
    GUARDAS:
        Límite_máximo_EXTERNOS    > 0 ?
        Incremento_EXTERNO        > 0 ?
        IntervaloDeIncremento_EXTERNO > 0 ?
    EFECTOS:
        Límite máximo           => Límite_máximo_EXTERNOS
        Incremento              => Incremento_EXTERNO
        IntervaloDeIncremento   => IntervaloDeIncremento_EXTERNO
        Valor actual            => 0 
        ActivarUnTemporizador(IntervaloDeIncremento, incrementarValorActual() ) -> TemporizadorDeIncremento
        onConteoIniciado()
CONTANDO -> CONTANDO : incrementarValorActual()
    GUARDAS:
        Valor actual < Límite máximo ?
    EFECTOS:
        Valor actual => Valor actual + Incremento
        if Valor actual >= Límite máximo:
            finalizarConteo()
        onValorActualIncrementado(Valor actual)
CONTANDO -> ACABADO : finalizarConteo()
    GUARDAS:
        Valor actual == Límite máximo ?
    EFECTOS:
        DetenerTemporizador(TemporizadorDeIncremento)
        TemporizadorDeIncremento => None
        onConteoFinalizado()
ACABADO -> ESPERANDO : reiniciarConteo()
    EFECTOS:
        onConteoReiniciado()
CONTANDO -> PAUSADO : pausarConteo()
    EFECTOS:
        DetenerTemporizador(TemporizadorDeIncremento)
        TemporizadorDeIncremento => None
        onConteoPausado()
PAUSADO -> CONTANDO : reanudarConteo()
    EFECTOS:
        ActivarUnTemporizador(IntervaloDeIncremento, incrementarValorActual() ) -> TemporizadorDeIncremento
        onConteoReanudado()


ESTADO INICIAL/ VALORES INICIALES DE LAS PROPS          QUIEN Y CUANDO se puede cambiar este valor?
- Estado inicial:       ESPERANDO
- Valor actual:         None                               ES UN DATO DE GESTION INTERNA. 
                                                        Nadie que no sea la máquina de estado puede cambiarlo.
                                                        Solo se cambia al incrementarValorActual o al reiniciarConteo.

- Límite máximo:        None                              ES UN DATO QUE SE SUMINISTRA DESDE FUERA. CUANDO? En cualquier momento?
                                                            iniciarConteo
                                                        Mientras está contando lo permitimos? ES UNA DECISIÓN FUNCIONAL!
- Incremento:           None                               ES UN DATO QUE SE SUMINISTRA DESDE FUERA. CUANDO? En cualquier momento?
                                                            iniciarConteo
                                                        Mientras está contando lo permitimos? ES UNA DECISIÓN FUNCIONAL!
- IntervaloDeIncremento:    None                        ES UN DATO DE GESTION INTERNA. 
                                                        Nadie que no sea la máquina de estado puede cambiarlo.

De alguna forma, el ESTADO de un componente viene determinado por su "ESTADO INTERNO: state" + "PROPS: propiedades internas que gestiona el componente".


NOTIFICACIONES ! Qué eventos podrían interesar a alguien que esté usando un Contador?
Van a ir ligados a los cambios de estado: Un evento se nombra con un SUSTANTIVO / ADJETIVO (En base al estado destino o a la transición que ha ocurrido)!
- iniciarConteo -> ConteoIniciado
- incrementarValorActual -> ValorActualIncrementado
- finalizarConteo -> ConteoFinalizado
- reiniciarConteo -> ConteoReiniciado
- pausarConteo -> ConteoPausado
- reanudarConteo -> ConteoReanudado

TRIGGERS: Son los eventos que disparan las transiciones de estado.

Cuando esto lo convirtamos en un componente WEB, habrá logicas adicionales propias de la WEB.
- Lógicas en cuanto a la representación de ese componente:
  - Si está ESPERANDO que se vea GRIS   \
  - Si está CONTANDO que se vea VERDE    > Esto es lógica de REPRESENTACIÓN -> Dónde irá esto? JSX (HTML + JS)
  - Si está FINALIZADO que se vea ROJO  /
      - Qué variable estamos usando aquí? ESTADO (Y ES LA UNICA PUÑETERA VARIABLE QUE VOY A MANEJAR DESDE FUERA)
        Ya dijimos que El ESTADO es una situación en la que el componente tiene un COMPORTAMIENTO determinado.
  - Si está PAUSADO que se vea AMARILLO
- Lógica del componente WEB
    - Cuando se haga click,
      Si estoy en estado ESPERANDO:   iniciarConteo()
      Si estoy en estado CONTANDO:    pausarConteo()
      Si estoy en estado FINALIZADO:  reiniciarConteo()
      Si estoy en estado PAUSADO:     reanudarConteo()
      - Qué variable estamos usando aquí? ESTADO (Y ES LA UNICA PUÑETERA VARIABLE QUE VOY A MANEJAR DESDE FUERA)
        Ya dijimos que El ESTADO es una situación en la que el componente tiene un COMPORTAMIENTO determinado.
---

Otro tema es :
> COMO ESCRIBO AHORA ESE CODIGO?

2 opciones:
- Opción 1:
    Crear 4 funciones, llamadas:
    - iniciarConteo(...){
        IF(guardas) {
            EFECTOS
        }ELSE{
            OSTION: TRANSICION NO PERMITIDA
        }
      }
    - incrementarValorActual()
    - finalizarConteo()
    - reiniciarConteo()
- Opción 2:
  - Crear una función genérica que reciba como parámetro la acción a realizar y se encargue de verificar las guardas y ejecutar los efectos correspondientes.
  - transicionar(TRANSICION, PARAMETROS) {     <--- ESTA ES LA FUNCION QUE CONTROLA LOS ESTADOS Y PROPIEDADES
     switch(TRANSICION) {                      <--- AQUI ES DONDE ESTAMOS DEFINIENDO LA LOGICA DE LA MAQUINA DE ESTADOS 
         case 'iniciarConteo':                 <--- EN REDUX Y REACT SABEIS COMO SE LLAMA ESTA FUNCION? REDUCER!
             if(guardas) {
                 EFECTOS
                 return;
             }
             break;
         case 'incrementarValorActual':
             if(guardas) {
                 EFECTOS
                 return;
             }
             break;
         case 'finalizarConteo':
             if(guardas) {
                 EFECTOS
                 return;
             }
             break;
         case 'reiniciarConteo':
             if(guardas) {
                 EFECTOS
                 return;
             }
             break;
         default:
             OSTION: TRANSICION NO PERMITIDA
     }
     OSTION: TRANSICION NO PERMITIDA
    }


---

Los componentes WEB se modelan de MARAVILLA con MAQUINAS DE ESTADOS.
Hay máquinas de estados muy simples:
> Un listado donde selecciono / deselecciono un elemento
Quiero controlar a nivel del elemento si esta seleccionado o no:

ESTADOS POSIBLES:
- SELECCIONADO
- NO_SELECCIONADO

Propiedad
estado_de_la_seleccion : Boolean

TRANSICIONES?
- NO_SELECCIONADO -> SELECCIONADO : seleccionar()
    GUARDAS:
        estado_de_la_seleccion == False
    EFECTOS:
        onSeleccionado()
        estado_de_la_seleccion => True
- SELECCIONADO -> NO_SELECCIONADO : deseleccionar()
    GUARDAS:
        estado_de_la_seleccion == True
    EFECTOS:
        onDeseleccionado()
        estado_de_la_seleccion => False

Lo puedo resumir en una función : TOOGLE_ESTADO_DE_LA_SELECCION()
    estado_de_la_seleccion => !estado_de_la_seleccion
    if estado_de_la_seleccion:
        onSeleccionado()
    else:
        onDeseleccionado()

Claro.. si asocio_conceptualmente: 
    SELECCIONADO -> estado_de_la_seleccion == True
    NO_SELECCIONADO -> estado_de_la_seleccion == False

Puedo realmente simplificar esta máquina de estados a un triste booleano: 
    seleccionado
        True -> SELECCIONADO
        False -> NO_SELECCIONADO

> Si tengo muchos estados, pero no hay control sobre de qué estado puedo ir a qué estado, ni efectos especiales, ni guardas especiales... Uso un ENUMERADO y punto pelota!


---

EQUIPO DE MUSICA

    ESTADO_DE_ENERGIA
    - APAGADO       EFECTO: onApagado()
    - ENCENDIDO     EFECTO: onEncendido()
    - STAND_BY

    SOURCE
    - NONE          
    - AUX           GUARDIA PARA ENTRAR: estado_de_la_fuente == ENCENDIDO
    - BLUETOOTH     GUARDIA PARA ENTRAR: estado_de_la_fuente == ENCENDIDO
    - USB           GUARDIA PARA ENTRAR: estado_de_la_fuente == ENCENDIDO
    - RADIO         GUARDIA PARA ENTRAR: estado_de_la_fuente == ENCENDIDO

    ESTADO_REPRODUCCION
    - NONE
    - DETENIDO        GUARDIA PARA ENTRAR: source != NONE
    - REPRODUCIENDO   GUARDIA PARA ENTRAR: source != NONE
    - PAUSADO         GUARDIA PARA ENTRAR: source != NONE


    orquestador de máquinas de estado de nivel superior:
        onEncendido()
            SOURCE => AUX
            ESTADO_REPRODUCCION => DETENIDO
        onApagado()
            SOURCE => NONE
            ESTADO_REPRODUCCION => NONE