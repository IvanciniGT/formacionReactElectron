# Servicio de resguardos de mentira

`ServicioResguardosEnMemoria`: un `ServicioResguardos` que funciona de verdad pero sin
impresora ni disco. Apunta lo que se le pide emitir y se le puede estropear una pieza.

```ts
const servicio = new ServicioResguardosEnMemoria();
await servicio.emitir({ localizador: "b-1", lineas: ["…"] });
servicio.impresos; // lo que ha salido por la «impresora»
servicio.copias; // las copias guardadas, por localizador

servicio.averiar("impresora"); // o "copia", o "servicio"
servicio.reparar();
```

Es un **fake** y no un stub porque cumple el contrato: valida el localizador y, si falla la
impresora, no guarda copia. Por eso tiene sus propias pruebas: si no se comportara como el
de verdad, lo que se pruebe contra él estaría probado contra otra cosa.
