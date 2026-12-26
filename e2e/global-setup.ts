import type { FullConfig } from "@playwright/test";

/** Stops at once, and says why, if the app or the stand-in for GitHub is not running */
export default async function globalSetup(config: FullConfig) {
  for (const url of [config.projects[0]?.use.baseURL, process.env.STAND_IN_URL]) {
    if (!url) throw new Error("BETTER_AUTH_URL or STAND_IN_URL is missing in .env");
    const isRunning = await fetch(url).then(
      (response) => response.ok,
      () => false,
    );
    if (!isRunning) throw new Error(`Nothing answers at ${url}. Start everything first: make up`);
  }
}
