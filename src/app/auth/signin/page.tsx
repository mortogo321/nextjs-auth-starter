import type { Metadata, Route } from "next";
import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { auth } from "@/auth";
import { buttonStyle } from "@/components/styles";

export const metadata: Metadata = { title: "Sign in" };

export default async function SignInPage({ searchParams }: PageProps<"/auth/signin">) {
  if (await auth.api.getSession({ headers: await headers() })) redirect("/dashboard");

  // proxy.ts adds the page that the visitor wanted to open. Better Auth adds the error.
  const { callbackURL, error } = await searchParams;

  async function signInWithGitHub() {
    "use server";
    // Anybody can send a link with another site in it. Better Auth only refuses that in requests to
    // /api/auth, and not in calls from the server.
    const context = await auth.$context;
    const isOurPage =
      typeof callbackURL === "string" &&
      context.isTrustedOrigin(callbackURL, { allowRelativePaths: true });

    const { url } = await auth.api.signInSocial({
      body: {
        provider: "github",
        callbackURL: isOurPage ? callbackURL : "/dashboard",
        errorCallbackURL: "/auth/signin",
      },
    });
    redirect(url as Route);
  }

  return (
    <>
      <h1 className="text-2xl font-semibold tracking-tight">Sign in</h1>
      {error && (
        <p
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700 dark:border-red-900 dark:bg-red-950 dark:text-red-300"
        >
          The sign-in did not work. Please try again.
        </p>
      )}
      <p className="text-zinc-600 dark:text-zinc-400">You need an account at GitHub.</p>
      <form action={signInWithGitHub}>
        <button type="submit" className={buttonStyle}>
          Sign in with GitHub
        </button>
      </form>
    </>
  );
}
