// Las etiquetas de estas pruebas: los componentes que ejercitan. Son de integración: el repositorio con el dominio que guarda, contra PostgreSQL.
// Con ellas se pasan solo las pruebas a las que afecta un cambio:
//
//   backend/fases/probar-integracion.sh --tag=@Apuestas.RepositoriosPostgres
//
// Van a nivel de ensamblado porque valen para todas las pruebas del proyecto.
[assembly: Xunit.AssemblyTrait("Category", "Apuestas.RepositoriosPostgres")]
[assembly: Xunit.AssemblyTrait("Category", "Apuestas.RepositoriosApi")]
[assembly: Xunit.AssemblyTrait("Category", "Apuestas.Dominio")]
[assembly: Xunit.AssemblyTrait("Category", "Apuestas.Invariantes")]
