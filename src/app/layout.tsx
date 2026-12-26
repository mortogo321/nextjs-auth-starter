import type { Metadata } from "next";

import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Next.js Auth Starter", template: "%s · Next.js Auth Starter" },
  description: "Sign in with GitHub, and open a page that is only for people who signed in.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body className="grid min-h-dvh place-items-center p-6">
        <main className="w-full max-w-md space-y-6 rounded-xl border border-zinc-200 bg-white p-8 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
          {children}
        </main>
      </body>
    </html>
  );
}
