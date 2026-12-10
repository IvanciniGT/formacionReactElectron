// Lo que el paquete ofrece: la forma de una transición y la lógica que las ejecuta.
export {
  crearMaquina,
  exigir,
  sePuede,
  transicionar,
  type ContextoEfecto,
  type ContextoGuarda,
  type DispararTransicion,
  type Maquina,
  type MaquinaInternaDeEstados,
  type Transicion,
} from "./maquina.js";
