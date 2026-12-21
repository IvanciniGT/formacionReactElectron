// La aplicación: vite la sirve en desarrollo (npm run dev) y la construye (npm run build).
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react()],
  server: {
    // En IPv4 a propósito: por defecto vite escucha solo en IPv6 y «127.0.0.1» no responde.
    host: "127.0.0.1",
    port: 5173,
    // Si el puerto está cogido, que falle: el backend solo deja entrar a este origen.
    strictPort: true,
  },
});
