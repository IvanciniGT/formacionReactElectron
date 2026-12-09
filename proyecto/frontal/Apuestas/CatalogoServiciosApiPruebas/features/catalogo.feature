# language: es
Característica: Ver el catálogo
  Como jugador
  quiero ver los eventos, sus mercados y sus cuotas
  para decidir a qué apostar

  Antecedentes:
    Dado el catálogo de pruebas

  @controla-el-backend
  Escenario: Los eventos salen por orden de comienzo, en cualquier estado
    Dado que en el backend son las "2030-05-11T18:00:00Z"
    Cuando pido la lista de eventos
    Entonces veo estos eventos, en este orden:
      | Valencia CF - Real Betis                     |
      | Atlético de Madrid - Sevilla FC              |
      | Real Madrid - FC Barcelona                   |
      | Real Madrid Baloncesto - FC Barcelona Basket |
    Y "Valencia CF - Real Betis" está en estado "finalizado"
    Y "Atlético de Madrid - Sevilla FC" está en directo
    Y "Real Madrid - FC Barcelona" no está en directo

  @controla-el-backend
  Escenario: Sin fechas, solo los que empiezan del último mes al próximo
    Dado que en el backend son las "2030-06-11T12:00:00Z"
    Cuando pido la lista de eventos
    Entonces veo estos eventos, en este orden:
      | Real Madrid Baloncesto - FC Barcelona Basket |

  @controla-el-backend
  Escenario: Con una fecha de inicio, la ventana empieza ahí
    Dado que en el backend son las "2030-06-11T12:00:00Z"
    Cuando pido la lista de eventos desde "2030-05-11T00:00:00Z"
    Entonces veo estos eventos, en este orden:
      | Atlético de Madrid - Sevilla FC              |
      | Real Madrid - FC Barcelona                   |
      | Real Madrid Baloncesto - FC Barcelona Basket |

  @controla-el-backend
  Escenario: La lista dice qué hora es en el backend
    Dado que en el backend son las "2030-05-11T18:00:00Z"
    Cuando pido la lista de eventos
    Entonces la lista dice que en el backend eran las "2030-05-11T18:00:00Z"

  @controla-el-backend
  Escenario: Cada evento trae su mercado principal con sus cuotas
    Dado que en el backend son las "2030-05-11T18:00:00Z"
    Cuando pido la lista de eventos
    Entonces el mercado principal de "Real Madrid - FC Barcelona" es "Quién gana", con estas cuotas:
      | Gana el Madrid | 2.10 |
      | Empate         | 3.40 |
      | Gana el Barça  | 3.20 |

  @controla-el-backend
  Escenario: El detalle de un evento trae sus grupos de mercados, también los cerrados
    Cuando abro el evento "Real Madrid - FC Barcelona"
    Entonces veo estos grupos de mercados:
      | Principales | 3 |
      | Goles       | 2 |
      | Goleadores  | 1 |

  @controla-el-backend
  Escenario: Un evento finalizado se puede abrir
    Cuando abro el evento "Valencia CF - Real Betis"
    Entonces veo que el evento está en estado "finalizado"

  @controla-el-backend
  Escenario: En un mercado suspendido no se puede apostar
    Cuando abro el grupo "goles" del evento "Atlético de Madrid - Sevilla FC"
    Entonces veo el mercado "Más/menos de 1,5 goles" "suspendido", sin poder apostar en él

  @controla-el-backend
  Escenario: Un mercado cerrado se sigue viendo, con quién ganó
    Cuando abro el grupo "principales" del evento "Valencia CF - Real Betis"
    Entonces veo el mercado "Quién gana" "cerrado", sin poder apostar en él
    Y las selecciones de "Quién gana" acabaron así:
      | Gana el Valencia | ganadora  |
      | Empate           | perdedora |
      | Gana el Betis    | perdedora |

  @controla-el-backend
  Escenario: Un mercado cerrado del que aún no se sabe el resultado
    Cuando abro el grupo "principales" del evento "Real Madrid - FC Barcelona"
    Entonces veo el mercado "Quién gana al descanso" "cerrado", sin poder apostar en él
    Y las selecciones de "Quién gana al descanso" acabaron así:
      | Madrid al descanso | ? |
      | Empate al descanso | ? |
      | Barça al descanso  | ? |

  Escenario: Un evento que no existe
    Cuando abro un evento que no existe
    Entonces me dice que el evento no se encuentra
