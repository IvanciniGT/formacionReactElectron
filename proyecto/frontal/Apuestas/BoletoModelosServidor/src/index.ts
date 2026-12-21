// Los modelos del servidor con nombre propio: lo que reciben y mandan los mappers del
// servicio. Salen de src/generado/contrato.ts, que se genera del contrato del backend.
import type { components } from "./generado/contrato.js";

type Esquemas = components["schemas"];

export type JugadorServidor = Esquemas["JugadorDto"];
export type BoletoServidor = Esquemas["BoletoDto"];
export type LineaBoletoServidor = Esquemas["LineaBoletoDto"];
export type NuevoBoletoServidor = Esquemas["NuevoBoletoDto"];
export type ProblemaServidor = Esquemas["ProblemaDto"];
