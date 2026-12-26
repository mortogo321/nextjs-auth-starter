/**
 * A stand-in for GitHub, to try the app without an OAuth app and without an account. It refuses what
 * GitHub refuses: an unknown app, a wrong secret, a code that was used before, and a wrong PKCE
 * verifier.
 *
 * It is only for your own computer: everybody who can open it can sign in as Ada.
 */
import { createHash, randomUUID } from "node:crypto";

const address = new URL(process.env.STAND_IN_URL || "http://localhost:4010");
const clientId = process.env.AUTH_GITHUB_ID;
const clientSecret = process.env.AUTH_GITHUB_SECRET;
if (!clientId || !clientSecret) throw new Error("AUTH_GITHUB_ID or AUTH_GITHUB_SECRET is missing");

const ada = {
  id: 1,
  name: "Ada Lovelace",
  email: "ada@example.com",
  email_verified: true,
  picture: new URL("/ada.svg", address).href,
};

/** The PKCE challenge of each code that was not used yet */
const challenges = new Map<string, string>();
const tokens = new Set<string>();

/** The address of the app that this request may go back to, or null if GitHub would refuse it */
function callback(request: Request) {
  const params = new URL(request.url).searchParams;
  const url = URL.parse(params.get("redirect_uri") ?? "");
  const isKnown = params.get("client_id") === clientId && url?.hostname === "localhost";
  if (!isKnown || params.get("code_challenge_method") !== "S256") return null;

  url.searchParams.set("state", params.get("state") ?? "");
  return { url, challenge: params.get("code_challenge") ?? "" };
}

const unknownApp = () => new Response("This app is not known here", { status: 400 });

const page = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width" />
    <title>Stand-in for GitHub</title>
    <style>
      :root { color-scheme: light dark; font-family: system-ui, sans-serif; line-height: 1.5; }
      body { max-width: 26rem; margin: 15vh auto; padding: 0 1rem; }
      form { display: grid; gap: 0.5rem; }
      button { font: inherit; padding: 0.5rem; cursor: pointer; }
    </style>
  </head>
  <body>
    <h1>This is not GitHub</h1>
    <p>It only plays GitHub on your computer, so that you can try the app. Nobody needs a password.</p>
    <form method="post">
      <button name="login" value="ada">Sign in as Ada</button>
      <button>Cancel</button>
    </form>
  </body>
</html>`;

Bun.serve({
  hostname: process.env.STAND_IN_HOST || "localhost",
  port: address.port,
  routes: {
    "/": new Response("This is a stand-in for GitHub"),

    "/authorize": {
      GET: (request) =>
        callback(request)
          ? new Response(page, { headers: { "Content-Type": "text/html" } })
          : unknownApp(),
      POST: async (request) => {
        const app = callback(request);
        if (!app) return unknownApp();
        if ((await request.formData()).has("login")) {
          const code = randomUUID();
          challenges.set(code, app.challenge);
          app.url.searchParams.set("code", code);
        } else {
          app.url.searchParams.set("error", "access_denied");
        }
        return Response.redirect(app.url.href, 303);
      },
    },

    "/token": {
      POST: async (request) => {
        const form = await request.formData();
        if (form.get("client_id") !== clientId || form.get("client_secret") !== clientSecret) {
          return Response.json({ error: "invalid_client" }, { status: 401 });
        }
        const code = String(form.get("code"));
        const challenge = challenges.get(code);
        challenges.delete(code);
        const verifier = String(form.get("code_verifier"));
        if (challenge !== createHash("sha256").update(verifier).digest("base64url")) {
          return Response.json({ error: "invalid_grant" }, { status: 400 });
        }
        const token = randomUUID();
        tokens.add(token);
        return Response.json({ access_token: token, token_type: "bearer" });
      },
    },

    "/user": (request) => {
      const token = request.headers.get("authorization")?.replace(/^Bearer /, "") ?? "";
      return tokens.has(token) ? Response.json(ada) : new Response(null, { status: 401 });
    },

    "/ada.svg": new Response(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 56 56"><rect width="56" height="56" fill="#0f766e"/><text x="28" y="37" font-family="sans-serif" font-size="26" text-anchor="middle" fill="#fff">A</text></svg>`,
      { headers: { "Content-Type": "image/svg+xml" } },
    ),
  },
});

console.log(`The stand-in for GitHub is at ${address.origin}`);
