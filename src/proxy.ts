import { type NextRequest, NextResponse } from "next/server";

import { auth } from "@/auth";

/** Everybody can open these. All other pages need a session, also those that you add later. */
const PUBLIC_PAGES = ["/", "/auth/signin"];

export async function proxy({ headers, nextUrl, url }: NextRequest) {
  const { pathname, search } = nextUrl;
  if (PUBLIC_PAGES.includes(pathname) || (await auth.api.getSession({ headers }))) {
    return NextResponse.next();
  }

  // With the page that the visitor wanted, to open it after the sign-in
  const signIn = `/auth/signin?${new URLSearchParams({ callbackURL: pathname + search })}`;

  // The browser runs server actions in the background, where a normal redirect ends in an error:
  // https://github.com/vercel/next.js/issues/65394. So this answers like redirect() in an action.
  // Next.js does not document the header, but the browser tests notice if it stops working.
  if (headers.has("next-action")) {
    return new NextResponse(null, { status: 303, headers: { "x-action-redirect": signIn } });
  }

  // Not the default status, with which the browser would send a form to the sign-in page again
  return NextResponse.redirect(new URL(signIn, url), 303);
}

export const config = {
  // Every path, except those of Better Auth, and files that are the same for everybody
  matcher: ["/((?!api/auth/|_next/|icon\\.svg$).*)"],
};
