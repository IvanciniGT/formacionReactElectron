# language: es
# Las etiquetas son los componentes que intervienen: un cambio en cualquiera de ellos
# pide volver a pasar estos escenarios (backend/fases/probar-sistema.sh --tag=@…).
@Apuestas.Servidor @Apuestas.DatosDePrueba @Apuestas.Rest @Apuestas.RestApi
@Apuestas.Servicios @Apuestas.ServiciosApi @Apuestas.RepositoriosPostgres @Apuestas.RepositoriosApi
@Apuestas.Dominio @Apuestas.Invariantes
Característica: Consultar el catálogo de eventos
  Lo que un jugador ve antes de apostar: los tipos de evento, los eventos con su mercado
  principal y los mercados de cada evento. Los datos son los de prueba, a las 18:00 del
  11 de mayo de 2030.

  Escenario: Los tipos de evento que tienen eventos
    Cuando pido los tipos de evento
    Entonces la respuesta es 200
    Y la lista tiene 2 elementos
    Y aparece el tipo "Partido de fútbol"
    Y aparece el tipo "Partido de baloncesto"

  Escenario: El listado trae todos los eventos visibles, cada uno con su mercado principal
    Cuando pido los eventos
    Entonces la respuesta es 200
    Y la lista tiene 4 elementos
    Y aparece el evento "Real Madrid - FC Barcelona" en estado "programado"
    Y aparece el evento "Valencia CF - Real Betis" en estado "finalizado"
    Y el mercado principal de "Real Madrid - FC Barcelona" es "1X2" con 3 selecciones
    Y el mercado principal de "Real Madrid Baloncesto - FC Barcelona Basket" es "GANADOR" con 2 selecciones

  Escenario: El listado se puede filtrar por estado
    Cuando pido los eventos en estado "enJuego"
    Entonces la respuesta es 200
    Y la lista tiene 1 elementos
    Y aparece el evento "Atlético de Madrid - Sevilla FC" en estado "enJuego"

  Escenario: Un estado que no existe es un error de quien pregunta
    Cuando pido los eventos en estado "inventado"
    Entonces la respuesta es 400
    Y el código del problema es "ParametroNoValido"

  Escenario: El detalle de un evento dice qué grupos de mercados tiene
    Cuando pido el evento "Real Madrid - FC Barcelona"
    Entonces la respuesta es 200
    Y el evento tiene el grupo de mercados "principales"

  Escenario: Los mercados de un evento se piden por grupo
    Cuando pido los mercados del grupo "principales" del evento "Real Madrid - FC Barcelona"
    Entonces la respuesta es 200
    Y entre los mercados está "1X2"

  Escenario: Un evento que no existe no se encuentra
    Cuando pido el evento con id "00000000-0000-0000-0000-000000000009"
    Entonces la respuesta es 404
    Y el código del problema es "EventoNoEncontrado"
