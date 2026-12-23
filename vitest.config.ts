import { defineConfig } from "vitest/config";
import path from "node:path";

export default defineConfig({
  resolve: {
    // makes "@/lib/..." imports work, same as in the app
    alias: { "@": path.resolve(process.cwd()) },
  },
  test: {
    environment: "node",
    setupFiles: ["./tests/setup-env.ts"],
    testTimeout: 20000,
  },
});