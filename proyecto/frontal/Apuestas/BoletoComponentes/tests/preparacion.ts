// Antes de cada fichero de pruebas: los matchers del DOM (toBeInTheDocument…) y, tras cada
// prueba, desmontar lo pintado. Testing Library solo lo hace solo si Vitest tiene globals, y
// aquí no los tiene: describe, it y expect se importan.
import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach, beforeEach, expect, vi } from "vitest";

// React avisa por console.error de cosas que no rompen nada a la vista (claves repetidas,
// actualizaciones fuera de act…). Aquí son fallos: si no, no se entera nadie.
beforeEach(() => {
  vi.spyOn(console, "error");
});

afterEach(() => {
  cleanup();
  expect(console.error).not.toHaveBeenCalled();
  vi.restoreAllMocks();
});
