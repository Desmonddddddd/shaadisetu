import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import path from "path";

export default defineConfig({
  plugins: [react()],
  test: {
    environment: "jsdom",
    globals: true,
    setupFiles: ["./src/test/setup.ts"],
    include: ["src/**/*.{test,spec}.{ts,tsx}"],
    exclude: ["**/node_modules/**", "**/*.int.test.ts"],
    passWithNoTests: true,
    // next-auth imports "next/server" without a file extension, which Node's
    // own ESM resolver rejects. Inlining lets Vite resolve it.
    server: { deps: { inline: ["next-auth"] } },
  },
  resolve: {
    alias: { "@": path.resolve(__dirname, "src") },
  },
});
