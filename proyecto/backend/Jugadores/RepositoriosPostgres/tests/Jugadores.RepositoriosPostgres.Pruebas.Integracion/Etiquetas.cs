// Las etiquetas de estas pruebas: los componentes que ejercitan. Son de integración: el repositorio con el dominio que guarda, contra PostgreSQL.
// Con ellas se pasan solo las pruebas a las que afecta un cambio:
//
//   backend/fases/probar-integracion.sh --tag=@Jugadores.RepositoriosPostgres
//
// Van a nivel de ensamblado porque valen para todas las pruebas del proyecto.
[assembly: Xunit.AssemblyTrait("Category", "Jugadores.RepositoriosPostgres")]
[assembly: Xunit.AssemblyTrait("Category", "Jugadores.RepositoriosApi")]
[assembly: Xunit.AssemblyTrait("Category", "Jugadores.Dominio")]
[assembly: Xunit.AssemblyTrait("Category", "Jugadores.Invariantes")]
