using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Apuestas.RepositoriosPostgres.Migraciones
{
    /// <inheritdoc />
    public partial class CanalDeVentaDelBoleto : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "canal_de_venta",
                schema: "apuestas",
                table: "boletos",
                type: "character varying(20)",
                maxLength: 20,
                nullable: false,
                // Las filas que ya existen no saben por dónde se vendieron. Y no vale "": el canal se
                // lee como enumerado, y un texto vacío haría fallar la lectura de todos los boletos antiguos.
                defaultValue: "NO_INFORMADO");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "canal_de_venta",
                schema: "apuestas",
                table: "boletos");
        }
    }
}
