import type { Metadata } from "next";
import Link from "next/link";
import { Mail } from "lucide-react";

export const metadata: Metadata = { title: "Check your email" };

export default function CheckEmailPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-muted/30 px-6">
      <div className="w-full max-w-sm space-y-6 text-center">
        <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-primary/10">
          <Mail className="size-6 text-primary" />
        </div>
        <div className="space-y-2">
          <h1 className="font-serif text-3xl font-semibold tracking-tight">
            Check your email
          </h1>
          <p className="text-sm text-muted-foreground">
            If that address belongs to an account, a sign-in link is on its
            way. It expires in 15 minutes. Check your spam folder if you don&apos;t
            see it.
          </p>
        </div>
        <Link
          href="/login"
          className="text-sm underline underline-offset-4 hover:text-primary"
        >
          Use a different email
        </Link>
      </div>
    </main>
  );
}