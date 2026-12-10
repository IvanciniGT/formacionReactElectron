// Un boleto ya validado, para volver a verlo: el mismo ticket, con su sello y su código de
// barras, pero quieto. Solo pinta, y no hace cuentas ni da formato: la apuesta trae sus
// textos como estaban al validar.
//
// El contrato:
//   nombre   <BoletoSellado>
//   entradas apuesta
//   salidas  ninguna
import type { Apuesta } from "../Boleto/Boleto.MaquinaEstados";
// El papel es el del Boleto: es el mismo ticket.
import papel from "../Boleto/Boleto.module.css";
import { LineaBoleto } from "../LineaBoleto/LineaBoleto";

export interface PropsBoletoSellado {
  readonly apuesta: Apuesta;
}

export function BoletoSellado({ apuesta }: PropsBoletoSellado) {
  return (
    <article
      className={papel.boleto}
      aria-label="Boleto validado"
      data-estado="GUARDADO"
      data-tipo={apuesta.tipo}
    >
      <div className={papel.caida}>
        <div className={papel.ticket}>
          <div className={papel.papel}>
            <p className={papel.cabecera}>Boleto</p>
            <hr className={papel.corte} />
            <ul className={papel.lineas}>
              {apuesta.lineas.map((linea) => (
                <li key={linea.seleccionId}>
                  <LineaBoleto
                    descripcion={linea.descripcion}
                    evento={linea.evento}
                    cuota={linea.cuota}
                    quitable={false}
                  />
                </li>
              ))}
            </ul>
            <hr className={papel.corte} />
            <dl className={papel.cuenta}>
              <div>
                <dt>{apuesta.textoTipo}</dt>
                <dd>{apuesta.textoCuotaTotal}</dd>
              </div>
              <div>
                <dt>Importe</dt>
                <dd>{apuesta.textoImporte}</dd>
              </div>
              <div>
                <dt>Total apostado</dt>
                <dd>{apuesta.textoTotalApostado}</dd>
              </div>
              <div className={papel.ganancia}>
                <dt>{apuesta.etiquetaGanancia}</dt>
                <dd>{apuesta.textoGanancia}</dd>
              </div>
            </dl>
            <div className={papel.codigoBarras} aria-hidden="true" />
            <strong className={papel.sello}>Validado</strong>
          </div>
          <div className={papel.dientes} aria-hidden="true" />
        </div>
      </div>
    </article>
  );
}
