"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import { reload } from "firebase/auth";
import { auth } from "@/lib/firebase/client";

function ConfirmationContent() {
  const params = useSearchParams();
  const router = useRouter();
  const [status, setStatus] = useState("Checking your email verification...");
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    const run = async () => {
      try {
        const registrationToken = params.get("registration");
        const next = params.get("next") || "/my";
        if (!registrationToken)
          throw new Error(
            "Registration details are missing. Please register again.",
          );
        const user = auth.currentUser;
        if (!user)
          throw new Error(
            "Your Firebase session is not available in this browser. Please sign in and complete your customer profile.",
          );
        await reload(user);
        if (!user.emailVerified)
          throw new Error(
            "Your email is not verified yet. Open the verification link from your email.",
          );
        const idToken = await user.getIdToken(true);
        const sessionResponse = await fetch("/api/auth/session", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ idToken }),
        });
        if (!sessionResponse.ok)
          throw new Error("Could not create a secure login session.");
        const response = await fetch("/api/customer/register", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${idToken}`,
          },
          body: JSON.stringify({ registrationToken }),
        });
        const result = (await response.json()) as { error?: string };
        if (!response.ok)
          throw new Error(
            result.error || "Could not create your ERPNext customer profile.",
          );
        if (!active) return;
        setStatus(
          "Email verified and customer profile created. Redirecting...",
        );
        router.replace(
          next.startsWith("/") && !next.startsWith("//") ? next : "/my",
        );
        router.refresh();
      } catch (error) {
        if (!active) return;
        setFailed(true);
        setStatus(
          error instanceof Error ? error.message : "Email confirmation failed.",
        );
      }
    };
    void run();
    return () => {
      active = false;
    };
  }, [params, router]);

  return (
    <main className="mx-auto max-w-lg p-8 text-center">
      <h1 className="mb-3 text-2xl font-semibold">Email Confirmation</h1>
      <p className={failed ? "text-destructive" : "text-muted-foreground"}>
        {status}
      </p>
      {failed && (
        <Link
          className="mt-5 inline-block text-accent underline"
          href="/my/auth/login"
        >
          Go to Login
        </Link>
      )}
    </main>
  );
}

export default function ConfirmPage() {
  return (
    <Suspense fallback={<main className="p-8 text-center">Checking...</main>}>
      <ConfirmationContent />
    </Suspense>
  );
}
