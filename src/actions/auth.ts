"use server";

import { redirect } from "next/navigation";
import { AuthError } from "next-auth";
import { signIn, signOut } from "@/auth";
import { db } from "@/lib/db";
import { loginSchema, type LoginInput } from "@/lib/validations/auth";

export type ActionResult = { error: string } | undefined;

export async function requestMagicLink(
  input: LoginInput,
): Promise<ActionResult> {
  const parsed = loginSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid email." };
  }
  const { email } = parsed.data;

  const user = await db.user.findUnique({
    where: { email },
    select: { isActive: true },
  });

  // Only send a link to existing, active users
  if (user?.isActive) {
    try {
      // On success Auth.js throws a redirect to /login/check-email
      await signIn("resend", { email, redirectTo: "/dashboard" });
    } catch (error) {
      if (error instanceof AuthError) {
        return {
          error: "We couldn't send the sign-in email. Please try again.",
        };
      }
      throw error; // lets Next.js handle the redirect
    }
  }

  // Unknown or inactive email: same page, no email sent, nothing revealed
  redirect("/login/check-email");
}

export async function signOutAction() {
  await signOut({ redirectTo: "/login" });
}