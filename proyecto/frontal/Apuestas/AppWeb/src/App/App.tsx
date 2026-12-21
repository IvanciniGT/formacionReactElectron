// El componente raíz. Aquí vive el store: lo crea, lo pone al alcance de todos con el
// Provider y debajo cuelga las páginas.
import { Provider } from "react-redux";
import { RouterProvider } from "react-router";
import { enrutador } from "../rutas";
import { useApp } from "./useApp";

export function App() {
  const { store } = useApp();

  return (
    <Provider store={store}>
      <RouterProvider router={enrutador} />
    </Provider>
  );
}
