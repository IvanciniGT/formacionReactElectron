// Las pruebas de integración: el servicio contra el backend de verdad, en URL_BACKEND.
// Con tsx, como las unitarias del día a día; aquí no se mide cobertura.
module.exports = {
  "node-option": ["import=tsx"],
  spec: ["tests/integracion/**/*.test.ts"],
  reporter: "spec",
  timeout: 20000,
};
