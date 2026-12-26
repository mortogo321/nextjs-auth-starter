import { betterAuth } from "better-auth";
import { nextCookies } from "better-auth/next-js";
import { genericOAuth } from "better-auth/plugins";

// From your OAuth app at GitHub, see the README
const github = {
  clientId: process.env.AUTH_GITHUB_ID ?? "",
  clientSecret: process.env.AUTH_GITHUB_SECRET ?? "",
};

// Only to try the app without GitHub, see stand-in/github.ts
const standIn = process.env.STAND_IN_URL;

/**
 * There is no database, so Better Auth keeps the session in an encrypted cookie. It finds
 * BETTER_AUTH_SECRET and BETTER_AUTH_URL by itself.
 */
export const auth = betterAuth({
  socialProviders: standIn ? {} : { github },
  onAPIError: { errorURL: "/auth/signin" },
  // A session ends 7 days after the sign-in. Without this, somebody can make it longer again and
  // again, because Better Auth also has it in its memory until the next restart.
  session: { disableSessionRefresh: true },
  plugins: [
    ...(standIn
      ? [
          genericOAuth({
            config: [
              {
                ...github,
                providerId: "github",
                authorizationUrl: `${standIn}/authorize`,
                tokenUrl: `${standIn}/token`,
                userInfoUrl: `${standIn}/user`,
              },
            ],
          }),
        ]
      : []),
    // Lets server actions set cookies. It has to be the last one.
    nextCookies(),
  ],
});
