using System.ComponentModel.DataAnnotations;
using Apuestas.Invariantes.Constantes;
using Apuestas.Invariantes.Mensajes;
using Comun.Validacion.Anotaciones;

namespace Apuestas.Invariantes.Anotaciones;

[AttributeUsage(AttributeTargets.Property | AttributeTargets.Field | AttributeTargets.Parameter)]
public sealed class ClaveGrupoAttribute() : AnotacionCompuestaAttribute(
    new RequiredAttribute { ErrorMessage = MensajesValidacion.Obligatorio },
    new StringLengthAttribute(Limites.ClaveGrupo.LongitudMaxima) { ErrorMessage = MensajesValidacion.LongitudMaxima },
    new RegularExpressionAttribute(Formatos.ClaveGrupo) { ErrorMessage = MensajesValidacion.ClaveGrupo });
