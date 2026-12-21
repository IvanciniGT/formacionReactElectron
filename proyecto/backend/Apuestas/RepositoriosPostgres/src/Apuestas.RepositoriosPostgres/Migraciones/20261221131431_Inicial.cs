using System;
using Microsoft.EntityFrameworkCore.Migrations;
using Npgsql.EntityFrameworkCore.PostgreSQL.Metadata;

#nullable disable

namespace Apuestas.RepositoriosPostgres.Migraciones
{
    /// <inheritdoc />
    public partial class Inicial : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.EnsureSchema(
                name: "apuestas");

            migrationBuilder.CreateTable(
                name: "boletos",
                schema: "apuestas",
                columns: table => new
                {
                    id = table.Column<long>(type: "bigint", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    clave = table.Column<Guid>(type: "uuid", nullable: false),
                    jugador_id = table.Column<Guid>(type: "uuid", nullable: false),
                    tipo = table.Column<string>(type: "character varying(10)", maxLength: 10, nullable: false),
                    importe = table.Column<decimal>(type: "numeric(12,2)", precision: 12, scale: 2, nullable: false),
                    cuota_total = table.Column<decimal>(type: "numeric(18,2)", precision: 18, scale: 2, nullable: true),
                    total_apostado = table.Column<decimal>(type: "numeric(12,2)", precision: 12, scale: 2, nullable: false),
                    ganancia_posible = table.Column<decimal>(type: "numeric(18,2)", precision: 18, scale: 2, nullable: false),
                    formalizado_en = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_boletos", x => x.id);
                });

            migrationBuilder.CreateTable(
                name: "cambios",
                schema: "apuestas",
                columns: table => new
                {
                    marca = table.Column<long>(type: "bigint", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    evento_clave = table.Column<Guid>(type: "uuid", nullable: false),
                    mercado_clave = table.Column<Guid>(type: "uuid", nullable: false),
                    seleccion_clave = table.Column<Guid>(type: "uuid", nullable: true),
                    tipo = table.Column<string>(type: "character varying(10)", maxLength: 10, nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_cambios", x => x.marca);
                });

            migrationBuilder.CreateTable(
                name: "grupos_mercados",
                schema: "apuestas",
                columns: table => new
                {
                    id = table.Column<long>(type: "bigint", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    clave = table.Column<string>(type: "character varying(50)", maxLength: 50, nullable: false),
                    nombre = table.Column<string>(type: "character varying(50)", maxLength: 50, nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_grupos_mercados", x => x.id);
                });

            migrationBuilder.CreateTable(
                name: "tipos_evento",
                schema: "apuestas",
                columns: table => new
                {
                    id = table.Column<long>(type: "bigint", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    clave = table.Column<Guid>(type: "uuid", nullable: false),
                    nombre = table.Column<string>(type: "character varying(50)", maxLength: 50, nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_tipos_evento", x => x.id);
                });

            migrationBuilder.CreateTable(
                name: "lineas_boleto",
                schema: "apuestas",
                columns: table => new
                {
                    id = table.Column<long>(type: "bigint", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    boleto_id = table.Column<long>(type: "bigint", nullable: false),
                    seleccion_id = table.Column<Guid>(type: "uuid", nullable: false),
                    mercado_id = table.Column<Guid>(type: "uuid", nullable: false),
                    evento_id = table.Column<Guid>(type: "uuid", nullable: false),
                    descripcion = table.Column<string>(type: "character varying(1100)", maxLength: 1100, nullable: false),
                    evento = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: false),
                    cuota_aceptada = table.Column<decimal>(type: "numeric(12,2)", precision: 12, scale: 2, nullable: false),
                    orden = table.Column<int>(type: "integer", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_lineas_boleto", x => x.id);
                    table.ForeignKey(
                        name: "FK_lineas_boleto_boletos_boleto_id",
                        column: x => x.boleto_id,
                        principalSchema: "apuestas",
                        principalTable: "boletos",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "eventos",
                schema: "apuestas",
                columns: table => new
                {
                    id = table.Column<long>(type: "bigint", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    clave = table.Column<Guid>(type: "uuid", nullable: false),
                    nombre = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: false),
                    fecha_hora = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                    nueva_fecha_hora = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                    tipo_id = table.Column<long>(type: "bigint", nullable: false),
                    estado = table.Column<string>(type: "character varying(20)", maxLength: 20, nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_eventos", x => x.id);
                    table.ForeignKey(
                        name: "FK_eventos_tipos_evento_tipo_id",
                        column: x => x.tipo_id,
                        principalSchema: "apuestas",
                        principalTable: "tipos_evento",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "mercados",
                schema: "apuestas",
                columns: table => new
                {
                    id = table.Column<long>(type: "bigint", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    clave = table.Column<Guid>(type: "uuid", nullable: false),
                    evento_id = table.Column<long>(type: "bigint", nullable: false),
                    tipo = table.Column<string>(type: "character varying(50)", maxLength: 50, nullable: false),
                    grupo = table.Column<string>(type: "character varying(50)", maxLength: 50, nullable: false),
                    descripcion = table.Column<string>(type: "character varying(500)", maxLength: 500, nullable: false),
                    estado = table.Column<string>(type: "character varying(20)", maxLength: 20, nullable: false),
                    principal = table.Column<bool>(type: "boolean", nullable: false),
                    orden = table.Column<int>(type: "integer", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_mercados", x => x.id);
                    table.ForeignKey(
                        name: "FK_mercados_eventos_evento_id",
                        column: x => x.evento_id,
                        principalSchema: "apuestas",
                        principalTable: "eventos",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "selecciones",
                schema: "apuestas",
                columns: table => new
                {
                    id = table.Column<long>(type: "bigint", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    clave = table.Column<Guid>(type: "uuid", nullable: false),
                    mercado_id = table.Column<long>(type: "bigint", nullable: false),
                    descripcion = table.Column<string>(type: "character varying(500)", maxLength: 500, nullable: false),
                    cuota = table.Column<decimal>(type: "numeric(12,2)", precision: 12, scale: 2, nullable: false),
                    cuota_inicial = table.Column<decimal>(type: "numeric(12,2)", precision: 12, scale: 2, nullable: false),
                    tendencia = table.Column<string>(type: "character varying(10)", maxLength: 10, nullable: false),
                    resultado = table.Column<string>(type: "character varying(10)", maxLength: 10, nullable: true),
                    orden = table.Column<int>(type: "integer", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_selecciones", x => x.id);
                    table.ForeignKey(
                        name: "FK_selecciones_mercados_mercado_id",
                        column: x => x.mercado_id,
                        principalSchema: "apuestas",
                        principalTable: "mercados",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "IX_boletos_clave",
                schema: "apuestas",
                table: "boletos",
                column: "clave",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_boletos_jugador_id_formalizado_en",
                schema: "apuestas",
                table: "boletos",
                columns: new[] { "jugador_id", "formalizado_en" });

            migrationBuilder.CreateIndex(
                name: "IX_cambios_evento_clave_marca",
                schema: "apuestas",
                table: "cambios",
                columns: new[] { "evento_clave", "marca" });

            migrationBuilder.CreateIndex(
                name: "IX_eventos_clave",
                schema: "apuestas",
                table: "eventos",
                column: "clave",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_eventos_fecha_hora",
                schema: "apuestas",
                table: "eventos",
                column: "fecha_hora");

            migrationBuilder.CreateIndex(
                name: "IX_eventos_tipo_id",
                schema: "apuestas",
                table: "eventos",
                column: "tipo_id");

            migrationBuilder.CreateIndex(
                name: "IX_grupos_mercados_clave",
                schema: "apuestas",
                table: "grupos_mercados",
                column: "clave",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_lineas_boleto_boleto_id",
                schema: "apuestas",
                table: "lineas_boleto",
                column: "boleto_id");

            migrationBuilder.CreateIndex(
                name: "IX_lineas_boleto_mercado_id",
                schema: "apuestas",
                table: "lineas_boleto",
                column: "mercado_id");

            migrationBuilder.CreateIndex(
                name: "IX_mercados_clave",
                schema: "apuestas",
                table: "mercados",
                column: "clave",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_mercados_evento_id",
                schema: "apuestas",
                table: "mercados",
                column: "evento_id");

            migrationBuilder.CreateIndex(
                name: "IX_selecciones_clave",
                schema: "apuestas",
                table: "selecciones",
                column: "clave",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_selecciones_mercado_id",
                schema: "apuestas",
                table: "selecciones",
                column: "mercado_id");

            migrationBuilder.CreateIndex(
                name: "IX_tipos_evento_clave",
                schema: "apuestas",
                table: "tipos_evento",
                column: "clave",
                unique: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "cambios",
                schema: "apuestas");

            migrationBuilder.DropTable(
                name: "grupos_mercados",
                schema: "apuestas");

            migrationBuilder.DropTable(
                name: "lineas_boleto",
                schema: "apuestas");

            migrationBuilder.DropTable(
                name: "selecciones",
                schema: "apuestas");

            migrationBuilder.DropTable(
                name: "boletos",
                schema: "apuestas");

            migrationBuilder.DropTable(
                name: "mercados",
                schema: "apuestas");

            migrationBuilder.DropTable(
                name: "eventos",
                schema: "apuestas");

            migrationBuilder.DropTable(
                name: "tipos_evento",
                schema: "apuestas");
        }
    }
}
