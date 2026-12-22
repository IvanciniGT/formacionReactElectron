# language: es
# Las etiquetas son los componentes que intervienen: un cambio en cualquiera de ellos
# pide volver a pasar estos escenarios (backend/fases/probar-sistema.sh --tag=@…).
@Apuestas.Servidor @Apuestas.DatosDePrueba @Apuestas.Rest @Apuestas.RestApi
@Apuestas.Servicios @Apuestas.ServiciosApi @Apuestas.RepositoriosPostgres @Apuestas.RepositoriosApi
@Apuestas.Dominio @Apuestas.Invariantes @Jugadores.Rest @Jugadores.RestApi
@Jugadores.Servicios @Jugadores.ServiciosApi @Jugadores.RepositoriosPostgres @Jugadores.RepositoriosApi
@Jugadores.Dominio @Jugadores.Invariantes
Característica: Formalizar un boleto
  El jugador elige selecciones, pone un importe y formaliza. El servidor comprueba que
  todo se puede apostar a la cuota que el jugador vio, le cobra y guarda el boleto. Si
  algo no se puede, ni cobra ni guarda.

  # Las apuestas se acumulan de un escenario a otro (no se puede acabar apostando a todas
  # las selecciones de un mercado), y el orden en que se pasan no está garantizado. Para
  # que ninguno dependa de otro: del fútbol nunca se apuesta a «Gana el Barça», y al
  # baloncesto solo apuesta de verdad la combinada.

  Antecedentes:
    Dado que anoto el saldo y los boletos del jugador

  Escenario: Una sola selección
    Dado que elijo "Gana el Madrid" de "Real Madrid - FC Barcelona"
    Cuando formalizo el boleto con 10 euros
    Entonces la respuesta es 201
    Y el boleto es una "combinada" con cuota total 2.10
    Y se apuestan 10.00 euros y se pueden ganar 21.00
    Y el saldo del jugador baja 10.00 euros
    Y el boleto aparece el primero entre los del jugador

  Escenario: Selecciones de eventos distintos hacen una combinada, y las cuotas se multiplican
    Dado que elijo "Empate" de "Real Madrid - FC Barcelona"
    Y que elijo "Gana el Barça" de "Real Madrid Baloncesto - FC Barcelona Basket"
    Cuando formalizo el boleto con 10 euros
    Entonces la respuesta es 201
    Y el boleto es una "combinada" con cuota total 6.97
    Y se apuestan 10.00 euros y se pueden ganar 69.70
    Y el saldo del jugador baja 10.00 euros

  Escenario: No se puede apostar a todas las selecciones de un mercado
    Dado que elijo "Gana el Madrid" de "Real Madrid Baloncesto - FC Barcelona Basket"
    Y que elijo "Gana el Barça" de "Real Madrid Baloncesto - FC Barcelona Basket"
    Cuando formalizo el boleto con 5 euros
    Entonces la respuesta es 422
    Y el código del problema es "TodasLasSelecciones"
    Y el saldo del jugador no cambia
    Y el jugador no tiene boletos nuevos

  Escenario: Si la cuota ya no es la que el jugador vio, se le dice cuál es ahora
    Dado que elijo "Gana el Madrid" de "Real Madrid - FC Barcelona" a una cuota de 9.99
    Cuando formalizo el boleto con 5 euros
    Entonces la respuesta es 409
    Y el código del problema es "CuotaCambiada"
    Y la cuota vigente que se indica es 2.10
    Y el saldo del jugador no cambia
    Y el jugador no tiene boletos nuevos

  Escenario: A un evento terminado no se puede apostar
    Dado que elijo "Gana el Valencia" de "Valencia CF - Real Betis"
    Cuando formalizo el boleto con 5 euros
    Entonces la respuesta es 409
    Y el código del problema es "MercadoNoAdmiteApuestas"
    Y el saldo del jugador no cambia
    Y el jugador no tiene boletos nuevos

  Escenario: No se puede apostar más de lo que hay en la cuenta
    Dado que elijo "Gana el Madrid" de "Real Madrid - FC Barcelona"
    Cuando formalizo el boleto con 5000 euros
    Entonces la respuesta es 409
    Y el código del problema es "SaldoInsuficiente"
    Y el saldo del jugador no cambia
    Y el jugador no tiene boletos nuevos

  Escenario: Un boleto sin selecciones no es un boleto
    Cuando formalizo el boleto con 5 euros
    Entonces la respuesta es 422
    Y el código del problema es "BoletoNoValido"
    Y el saldo del jugador no cambia

  Escenario: Un importe de cero no es una apuesta
    Dado que elijo "Gana el Madrid" de "Real Madrid - FC Barcelona"
    Cuando formalizo el boleto con 0 euros
    Entonces la respuesta es 422
    Y el código del problema es "BoletoNoValido"
    Y el saldo del jugador no cambia

  Escenario: Lo que no se puede leer no llega a ser un boleto
    Cuando envío un boleto ilegible
    Entonces la respuesta es 400
    Y el código del problema es "PeticionNoValida"
    Y el saldo del jugador no cambia
