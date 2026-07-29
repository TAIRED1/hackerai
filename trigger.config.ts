import { config } from "dotenv";
import { defineConfig } from "@trigger.dev/sdk";
import { additionalPackages, syncEnvVars } from "@trigger.dev/build/extensions/core";

if (process.env.NODE_ENV !== "production") {
  config({ path: ".env.local" });
}

export default defineConfig({
  project: process.env.TRIGGER_PROJECT_ID!,
  // centrifuge-js relies on globalThis.WebSocket, which is only stable on
  // Node 22+. The default "node" runtime is older and would throw
  // "WebSocket constructor not found" when CentrifugoSandbox connects.
  runtime: "node-22",
  logLevel: "log",
  // Up to two hours per agent-long run. The task enforces a lower free-plan
  // runtime cap inside trigger/agent-long.ts.
  maxDuration: 2 * 60 * 60,
  retries: {
    enabledInDev: false,
    default: {
      maxAttempts: 3,
      minTimeoutInMs: 1000,
      maxTimeoutInMs: 10000,
      factor: 2,
      randomize: true,
    },
  },
  dirs: ["./trigger"],
  build: {
    // Native modules that must be installed at deploy time, not bundled.
    // @e2b/code-interpreter is pure JS and intentionally NOT listed here —
    // bundling it lets esbuild convert chalk's ESM to CJS inline, avoiding
    // the ERR_REQUIRE_ESM crash that occurs when Docker installs it via npm.
    external: ["node-pty", "sharp"],
    extensions: [
      additionalPackages({
        packages: ["node-pty", "sharp"],
      }),
      syncEnvVars(async () => {
        const envKeys = [
          "CONVEX_DEPLOYMENT",
          "NEXT_PUBLIC_CONVEX_URL",
          "NEXT_PUBLIC_CONVEX_SITE_URL",
          "WORKOS_API_KEY",
          "WORKOS_CLIENT_ID",
          "WORKOS_COOKIE_PASSWORD",
          "OPENROUTER_API_KEY",
          "CONVEX_SERVICE_ROLE_KEY",
          "E2B_API_KEY",
          "PERPLEXITY_API_KEY",
          "JINA_API_KEY",
        ];
        return envKeys
          .filter((name) => process.env[name])
          .map((name) => ({ name, value: process.env[name]! }));
      }),
    ],
  },
});
