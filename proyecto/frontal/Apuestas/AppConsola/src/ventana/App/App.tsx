// El componente raíz. Aquí vive el store: lo crea con los servicios que le dan, lo pone
// al alcance de todos con el Provider y debajo cuelga las páginas.
//
// Los servicios llegan por props: quién los implementa lo decide quien monta la
// aplicación (main.tsx pone los de verdad; las pruebas, dobles).
import { Provider } from "react-redux";
import { RouterProvider } from "react-router";
import type { Servicios } from "../store/crearStore";
import { useApp } from "./useApp";

export interface PropsApp {
  readonly servicios: Servicios;
}

export function App({ servicios }: PropsApp) {
  const { store, enrutador } = useApp(servicios);

  return (
    <Provider store={store}>
      <RouterProvider router={enrutador} />
    </Provider>
  );
}
