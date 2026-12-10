// La lógica de la línea: solo dar formato a la cuota.
const formatoCuota = new Intl.NumberFormat("es-ES", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function useLineaBoleto(cuota: number) {
  return { cuota: formatoCuota.format(cuota) };
}
