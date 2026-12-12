import viteReact from "@vitejs/plugin-react"
import { defineConfig } from "vitest/config"

const SERVER_TESTS = [
  "src/api/**/*.test.{ts,tsx}",
  "src/server/**/*.test.{ts,tsx}",
  "src/features/*/{api,server}/**/*.test.{ts,tsx}"
]

export default defineConfig({
  plugins: [viteReact()],
  resolve: { tsconfigPaths: true },
  test: {
    css: false,
    // The default 5 s left no room when the whole suite runs at once on a busy machine.
    testTimeout: 15_000,
    projects: [
      {
        extends: true,
        test: {
          name: "server",
          environment: "node",
          include: SERVER_TESTS,
          setupFiles: ["./src/test/setup-server.ts"]
        }
      },
      {
        extends: true,
        test: {
          name: "dom",
          environment: "jsdom",
          include: ["src/**/*.test.{ts,tsx}"],
          exclude: SERVER_TESTS,
          setupFiles: ["./src/test/setup.ts"]
        }
      }
    ]
  }
})
