import type { Metadata } from "next";
import { headers } from "next/headers";
import Image from "next/image";
import { redirect } from "next/navigation";

import { auth } from "@/auth";
import { buttonStyle } from "@/components/styles";

export const metadata: Metadata = { title: "Dashboard" };

export default async function DashboardPage() {
  // proxy.ts checks this too, but a page with private data should not count on another file
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect("/auth/signin");
  const { name, email, image } = session.user;

  async function signOut() {
    "use server";
    await auth.api.signOut({ headers: await headers() });
    redirect("/");
  }

  return (
    <>
      <div className="flex items-center gap-4">
        {image && (
          <Image
            src={image}
            alt=""
            width={56}
            height={56}
            className="size-14 rounded-full"
            // The browser loads it from GitHub
            unoptimized
          />
        )}
        <div className="min-w-0">
          <h1 className="truncate text-2xl font-semibold tracking-tight">Welcome, {name}</h1>
          <p className="truncate text-zinc-600 dark:text-zinc-400">{email}</p>
        </div>
      </div>
      <p className="text-zinc-600 dark:text-zinc-400">Only people who signed in see this page.</p>
      <form action={signOut}>
        <button type="submit" className={buttonStyle}>
          Sign out
        </button>
      </form>
    </>
  );
}
