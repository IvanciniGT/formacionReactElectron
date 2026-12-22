# API del servicio de resguardos

Lo único que una aplicación sabe de emitir el resguardo de una apuesta: la interfaz
`ServicioResguardos`, sus modelos y sus errores. Sin implementación.

```ts
interface ServicioResguardos {
  consultarDispositivo(): Promise<Dispositivo>;
  emitir(resguardo: Resguardo): Promise<ResguardoEmitido>;
}
```

Un `Resguardo` es un localizador y las líneas de texto del papel, ya compuestas: qué dice
un resguardo lo decide quien conoce la apuesta (`resguardos-estado`), no el servicio.

Emitir es **imprimir y, si ha salido, guardar la copia de la sala**. Cuando falla, lanza
`ResguardoNoEmitidoError` con el motivo, que es lo que decide qué puede hacer el operador:

| Motivo      | Qué ha pasado                                 |
| ----------- | --------------------------------------------- |
| `impresora` | No ha salido papel. No se guarda copia.       |
| `copia`     | El papel ha salido; lo que falta es la copia. |
| `resguardo` | Lo que se pide emitir no es un resguardo.     |

Quién lo implementa:

| Implementación                | Dónde                       | Para qué                        |
| ----------------------------- | --------------------------- | ------------------------------- |
| `ServicioResguardosLocal`     | `app-consola`, principal    | La de verdad: impresora y disco |
| `ServicioResguardosPuente`    | `app-consola`, ventana      | Se lo pide al proceso principal |
| `ServicioResguardosEnMemoria` | `resguardos-servicios-fake` | Pruebas                         |
