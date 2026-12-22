// Las etiquetas de estas pruebas: los componentes que ejercitan. Son unitarias: solo el suyo.
// Con ellas se pasan solo las pruebas a las que afecta un cambio:
//
//   backend/fases/probar-unitarias.sh --tag=@Jugadores.Invariantes
//
// Van a nivel de ensamblado porque valen para todas las pruebas del proyecto.
[assembly: Xunit.AssemblyTrait("Category", "Jugadores.Invariantes")]
