// El estado del slice «boleto»: lo que el jugador ha elegido y todavía no ha apostado, y
// aquello a lo que ya apostó. Lo que se guarda son los hechos; lo que se calcula a partir
// de ellos (qué tipo de apuesta sale, cuánto se gana) no está aquí: lo calcula el boleto.

// Una selección elegida, con lo que el boleto enseña de ella. Es una foto de cuando se
// eligió: el boleto la sigue teniendo aunque el jugador se vaya a otro partido y el
// catálogo ya no tenga ese mercado en pantalla.
export interface LineaBoleto {
  seleccionId: string;
  // Dos líneas del mismo mercado no se pueden combinar.
  mercadoId: string;
  descripcion: string;
  evento: string;
  cuota: number;
}

export interface EstadoBoleto {
  // En el orden en que se eligieron.
  lineas: LineaBoleto[];
  // Los ids de las selecciones a las que el jugador ya apostó.
  apostadas: string[];
}

export const inicialBoleto: EstadoBoleto = {
  lineas: [],
  apostadas: [],
};
