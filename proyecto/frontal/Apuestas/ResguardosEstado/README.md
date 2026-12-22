# Estado de los resguardos

El slice «resguardos» de Redux Toolkit: de cada apuesta, qué ha pasado con su papel en
este puesto. Sin React y sin Electron. Como los demás, no crea ningún store: la aplicación
lo inyecta en el suyo.

```ts
const resguardos = crearModuloResguardos(servicio); // un ServicioResguardos
raiz.inject(resguardos);
dinamicos.addMiddleware(resguardos.middleware);
```

Necesita el slice «boleto» en el mismo store, y con servicio: las apuestas están allí, y
sus efectos escuchan su `confirmarApuesta`.

## El estado

```json
{
  "resguardos": {
    "dispositivo": { "impresora": "PDF", "carpetaDeCopias": "/sala/copias" },
    "textoDispositivo": "Impresora: PDF · Copias en /sala/copias",
    "porApuesta": {
      "k3Jd…": {
        "fase": "emitido",
        "texto": "Resguardo impreso en «PDF»",
        "copia": "/sala/copias/7b1c….txt",
        "textoAccion": "Reimprimir",
        "sePuedeEmitir": true
      }
    }
  }
}
```

Los textos y si el botón se puede pulsar van en el estado, escritos por los efectos: quien
lo pinta no decide nada. Una apuesta sin nada apuntado se lee como `pendiente`.

| Fase        | Qué significa                           | El botón dice      |
| ----------- | --------------------------------------- | ------------------ |
| `pendiente` | No se ha pedido en este puesto          | Imprimir resguardo |
| `emitiendo` | En la impresora; no se puede pedir otro | Imprimiendo…       |
| `emitido`   | Papel fuera y copia guardada            | Reimprimir         |
| `sinCopia`  | Papel fuera, sin copia                  | Reimprimir         |
| `fallido`   | No ha salido papel                      | Reintentar         |

## Las acciones

| Acción                       | Qué hace                                                                    |
| ---------------------------- | --------------------------------------------------------------------------- |
| `solicitarDispositivo()`     | Pregunta al servicio con qué cuenta el puesto.                              |
| `emitirResguardo(apuestaId)` | La intención: que salga el papel de esa apuesta. Un efecto decide si puede. |
| `apuntarResguardo(…)`        | El hecho. Solo la emiten los efectos.                                       |

Al confirmarse una apuesta (`confirmarApuesta`, de `boleto-estado`), su resguardo sale
solo. Se apaga con `crearModuloResguardos(servicio, { automatico: false })`.

## Qué lleva escrito un resguardo

`componerResguardo(apuesta, localizador)` da las líneas del papel: una función pura, para
una impresora térmica de 42 caracteres por línea. Recorta los textos largos, nunca una
cuota ni el localizador, y pone la hora de la sala (Europe/Madrid), se imprima donde se
imprima.
