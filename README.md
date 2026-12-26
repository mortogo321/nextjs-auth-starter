# Next.js Auth Starter

[![CI](https://github.com/mortogo321/nextjs-auth-starter/actions/workflows/ci.yml/badge.svg)](https://github.com/mortogo321/nextjs-auth-starter/actions/workflows/ci.yml)
[![Next.js 16](https://img.shields.io/badge/next.js-16-black.svg)](https://nextjs.org/)
[![Better Auth 1](https://img.shields.io/badge/better_auth-1-7c3aed.svg)](https://better-auth.com/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

A small Next.js app where people sign in with GitHub. Everybody can read the home page. The dashboard
is only for people who signed in, and so is every page that you add, until you say that it is public.

Built with Next.js, React, Better Auth and Tailwind CSS.

## How it works

```mermaid
sequenceDiagram
    participant browser as Browser
    participant app as Next.js
    participant github as GitHub
    browser->>app: Open the dashboard
    app-->>browser: No session, so sign in first
    browser->>github: Sign in with GitHub
    github-->>browser: Go back, with a code
    browser->>app: The code
    app->>github: Trade the code for the profile
    app-->>browser: A session cookie, and the dashboard
```

- **Closed by default:** [proxy.ts](src/proxy.ts) runs before every page, and asks for a session. The
  pages for everybody are a short list in the same file.
- **Checked twice:** the [dashboard](src/app/dashboard/page.tsx) looks for the session too. So it stays
  closed if somebody breaks the first check.
- **Back to the right page:** after the sign-in, the browser opens the page that the visitor wanted.
  It never goes on to another site.
- **No database:** the session is an encrypted cookie, which scripts in the browser cannot read. It
  ends 7 days after the sign-in.

## Quick start

Needs Docker 25 or newer with Compose, `make` and `openssl`.

```bash
make up      # create the keys, build and start everything
```

Open http://localhost:3000 and go to the dashboard. You do not need an account at GitHub for this,
because `make up` also starts a [stand-in for GitHub](stand-in/github.ts). This is a small server on
your computer, with one user who does not exist.

`make down` stops everything.

## Use the real GitHub

1. [Create an OAuth app](https://github.com/settings/applications/new) at GitHub. The homepage URL is
   `http://localhost:3000`, and the authorization callback URL is
   `http://localhost:3000/api/auth/callback/github`.
2. In `.env`, delete the lines with `COMPOSE_FILE` and `STAND_IN_URL`. Set `AUTH_GITHUB_ID` to the
   client ID of the OAuth app, and `AUTH_GITHUB_SECRET` to a client secret that you create there.
3. Run `make up` again.

Everybody with an account at GitHub can sign in now. To let only some people in, add this to the
options in [auth.ts](src/auth.ts):

```ts
user: {
  validateUserInfo: ({ user }) =>
    user.email === "you@example.com" ? undefined : { error: "not_allowed" },
},
```

The app checks this only at the sign-in. To close it for people who are signed in already, also set a
new `BETTER_AUTH_SECRET`.

## Add a page

A new page needs a session without any change. If it shows private data, look for the session there
too:

```tsx
import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { auth } from "@/auth";

export default async function OrdersPage() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect("/auth/signin");

  return <h1>The orders of {session.user.name}</h1>;
}
```

Do the same in its server actions, because the check in the page does not cover them.

To open a page for everybody, add its path to `PUBLIC_PAGES` in [proxy.ts](src/proxy.ts).

## Settings

The first `make up` writes `.env`, with random keys. The deploy job in
[ci.yml](.github/workflows/ci.yml) fills all of them, except the last three, from the variables and
secrets of the GitHub repository.

| Variable                               | Default              | Meaning                                                                                             |
| -------------------------------------- | -------------------- | --------------------------------------------------------------------------------------------------- |
| `BETTER_AUTH_SECRET`                   |                      | Encrypts the sessions. At least 32 characters. With a new one, everybody has to sign in again.      |
| `BETTER_AUTH_URL`                      |                      | The address of the app in the browser. With `https`, the browser sends the cookies only over HTTPS. |
| `AUTH_GITHUB_ID`, `AUTH_GITHUB_SECRET` |                      | The client ID and a client secret of the OAuth app                                                  |
| `STAND_IN_URL`                         |                      | The address of the stand-in (port 4010 for `make up`). Without it, the app uses the real GitHub.    |
| `COMPOSE_FILE`                         | `docker-compose.yml` | The files for Docker Compose. The one in `stand-in/` adds the stand-in.                             |
| `WEB_PORT`                             | `3000`               | The port of the app on your computer. With another one, change `BETTER_AUTH_URL` too.               |

## Good to know

- **The app does not store its users.** After a restart, the same person gets a new `user.id` at the
  next sign-in. To keep something for a person, add a
  [database](https://better-auth.com/docs/concepts/database) first.
- **A sign-out only deletes the cookies in this browser.** The whole session is in them, so a copy from
  before works until the session ends. A new `BETTER_AUTH_SECRET` ends all sessions.
- **Never put the stand-in on a server.** Everybody who can open it can sign in as its user. It is not
  a part of `docker-compose.yml`, so a deployment without the `.env` from `make up` does not have it.

## Development

Needs [Bun](https://bun.sh/), Docker, `make` and `openssl`, and [Node.js](https://nodejs.org/) for
`make web` and `make smoke`.

```bash
make setup    # install the dependencies
make web      # the app on http://localhost:3000, changes show at once
make github   # in a second terminal: the stand-in for GitHub
make lint     # Biome and TypeScript
make test     # who can open which page, without a server
make smoke    # sign in and out with a real browser, after make up
```

`make web` and `make github` use the same ports as `make up`, so stop that one first with `make down`.

```
src/
  auth.ts        The sign-in with GitHub
  proxy.ts       Asks for a session before every page, and lists the public ones
  app/           The pages
  components/    The style of the buttons
stand-in/        Plays GitHub, for your computer and for the tests
tests/           Tests of the proxy
e2e/             The browser tests
```

The first `make smoke` downloads Chromium. CI also builds the image, starts everything, and runs the
browser tests.

## License

MIT, see [LICENSE](LICENSE).
