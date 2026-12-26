import Link from "next/link";

import { buttonStyle } from "@/components/styles";

export default function HomePage() {
  return (
    <>
      <h1 className="text-2xl font-semibold tracking-tight">Next.js Auth Starter</h1>
      <p className="text-zinc-600 dark:text-zinc-400">
        Everybody can read this page. The dashboard is only for people who signed in with GitHub.
      </p>
      <Link href="/dashboard" className={buttonStyle}>
        Open the dashboard
      </Link>
    </>
  );
}
