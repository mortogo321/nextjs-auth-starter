# Next.js Auth.js Starter

A minimal Next.js starter demonstrating authentication with Auth.js (NextAuth), including a protected dashboard route gated by middleware.

## What's inside

- GitHub OAuth sign-in via Auth.js (`next-auth`)
- Global middleware protecting routes through the Auth.js session
- A server action-based sign-in button and a dashboard page displaying the signed-in user

## Tech stack

- Next.js (App Router), React, TypeScript
- Auth.js (`next-auth`) with the GitHub provider
- Tailwind CSS

## Quickstart

```bash
cp env.example .env.local
# set AUTH_GITHUB_ID and AUTH_GITHUB_SECRET (GitHub OAuth app credentials)

bun install
bun run dev
```

App: http://localhost:3000  
Dashboard (requires sign-in): http://localhost:3000/dashboard

## Structure

```
src/app/               Pages, layout, and middleware
src/app/auth.ts         Auth.js configuration
src/app/dashboard/      Protected dashboard page
src/app/components/     Sign-in button
src/app/actions/        Server action for retrieving the session
```
