/// <reference types="vitest/config" />
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  base: "/blades/",
  plugins: [react()],
  server: {
    // Point at a Silo server while developing: VITE_SILO=http://host:8090 npm run dev
    proxy: process.env.VITE_SILO ? { "/api": process.env.VITE_SILO } : undefined,
  },
  test: {
    environment: "jsdom",
    globals: true,
    setupFiles: ["src/test/setup.ts"],
  },
});
