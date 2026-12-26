import { AsyncLocalStorage } from "node:async_hooks";

// The server of Next.js has this global, and its modules look for it when they load
Object.assign(globalThis, { AsyncLocalStorage });

// src/auth.ts reads these when it loads
Object.assign(process.env, {
  BETTER_AUTH_URL: "http://localhost:3000",
  BETTER_AUTH_SECRET: "a-key-that-is-only-for-the-tests",
  AUTH_GITHUB_ID: "tests",
  AUTH_GITHUB_SECRET: "tests",
});
