import { afterEach, describe, expect, setSystemTime, test } from "bun:test";
import { betterAuth } from "better-auth";
import { unstable_doesMiddlewareMatch } from "next/experimental/testing/server";
import { NextRequest } from "next/server";

import { auth } from "../src/auth";
import { config, proxy } from "../src/proxy";

const site = "http://localhost:3000";
const day = 24 * 60 * 60 * 1000;

/** Opens a path, and returns if the proxy lets the visitor in */
async function visit(path: string, cookie = "") {
  const response = await proxy(new NextRequest(new URL(path, site), { headers: { cookie } }));
  const location = response.headers.get("location");
  if (!location) return "is open";

  // The sign-in has to know the page, to come back to it
  const { origin, pathname, searchParams } = new URL(location);
  expect(origin + pathname).toBe(`${site}/auth/signin`);
  expect(searchParams.get("callbackURL")).toBe(path);
  return "needs a sign-in";
}

/** The app, but people come with a password, because this way needs no GitHub */
const createServer = (secret = process.env.BETTER_AUTH_SECRET) =>
  betterAuth({ ...auth.options, secret, emailAndPassword: { enabled: true } });

/** Returns the cookies of somebody who signed in at this server */
async function signIn(server: ReturnType<typeof createServer>) {
  const { headers } = await server.api.signUpEmail({
    body: { name: "Ada", email: "ada@example.com", password: "a-long-password" },
    returnHeaders: true,
  });
  return headers.getSetCookie().map((cookie) => cookie.split(";")[0] ?? "");
}

/**
 * The cookies of somebody who signed in at another server, which has the same key. After a restart,
 * all visitors are like that.
 */
const createSession = async (secret?: string) => (await signIn(createServer(secret))).join("; ");

describe("without a session", () => {
  test.each(["/", "/auth/signin", "/auth/signin?error=access_denied"])(
    "%s is open",
    async (path) => {
      expect(await visit(path)).toBe("is open");
    },
  );

  test.each([
    "/dashboard",
    "/dashboard?tab=2",
    "/a-page-that-somebody-adds-later",
    "/auth/signin/more",
  ])("%s needs a sign-in", async (path) => {
    expect(await visit(path)).toBe("needs a sign-in");
  });

  test("a server action needs a sign-in", async () => {
    const headers = { "next-action": "the-id-of-an-action" };
    const request = new NextRequest(`${site}/dashboard`, { method: "POST", headers });
    const response = await proxy(request);
    expect(response.headers.get("x-action-redirect")).toBe(
      `/auth/signin?callbackURL=${encodeURIComponent("/dashboard")}`,
    );
  });
});

describe("with a session", () => {
  afterEach(() => {
    setSystemTime();
  });

  test("the dashboard is open for 7 days", async () => {
    const session = await createSession();
    expect(await visit("/dashboard", session)).toBe("is open");

    const start = Date.now();
    setSystemTime(start + 6.9 * day);
    expect(await visit("/dashboard", session)).toBe("is open");
    setSystemTime(start + 7.1 * day);
    expect(await visit("/dashboard", session)).toBe("needs a sign-in");
  });

  test("nobody can make it longer", async () => {
    const server = createServer();
    const start = Date.now();
    const cookies = await signIn(server);

    // Without the cookie that has the session in it, Better Auth takes the one in its memory
    const cookie = cookies.find((cookie) => cookie.startsWith("better-auth.session_token="));
    setSystemTime(start + 6 * day);
    const session = await server.api.getSession({ headers: new Headers({ cookie: cookie ?? "" }) });
    expect(session?.session.expiresAt.getTime()).toBeLessThan(start + 7.1 * day);
  });

  test("with another key, the dashboard needs a sign-in", async () => {
    const session = await createSession("another-key-that-is-only-for-the-tests");
    expect(await visit("/dashboard", session)).toBe("needs a sign-in");
  });

  test("that somebody made up, the dashboard needs a sign-in", async () => {
    const session = "better-auth.session_token=made-up; better-auth.session_data=made-up";
    expect(await visit("/dashboard", session)).toBe("needs a sign-in");
  });
});

describe("Next.js", () => {
  const usesProxy = (url: string) => unstable_doesMiddlewareMatch({ config, url });

  test.each(["/", "/dashboard", "/api/orders", "/api/authors", "/icon.svg/more"])(
    "asks the proxy about %s",
    (path) => {
      expect(usesProxy(path)).toBe(true);
    },
  );

  test.each(["/api/auth/ok", "/_next/static/chunks/app.js", "/icon.svg"])(
    "does not ask the proxy about %s",
    (path) => {
      expect(usesProxy(path)).toBe(false);
    },
  );
});
