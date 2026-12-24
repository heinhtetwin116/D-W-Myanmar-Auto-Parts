"use client";

import React, { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useRouter, useSearchParams } from "next/navigation";
import { message } from "antd";
import {
  GoogleAuthProvider,
  getRedirectResult,
  signInWithEmailAndPassword,
  signInWithRedirect,
  type User,
} from "firebase/auth";
import { auth } from "@/lib/firebase/client";
import type { LoginFormProps } from "@/types/index.type";

async function establishSession(idToken: string) {
  const response = await fetch("/api/auth/session", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ idToken }),
  });
  if (!response.ok) throw new Error("SESSION_ERROR");
}

async function customerExists(idToken: string) {
  const response = await fetch("/api/customer/status", {
    headers: { Authorization: `Bearer ${idToken}` },
    cache: "no-store",
  });
  if (!response.ok) throw new Error("CUSTOMER_CHECK_ERROR");
  return ((await response.json()) as { hasCustomer: boolean }).hasCustomer;
}

export function LoginForm({ locale }: LoginFormProps) {
  const t = useTranslations("auth.login");
  const router = useRouter();
  const searchParams = useSearchParams();
  const [messageApi, contextHolder] = message.useMessage();
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [formData, setFormData] = useState({ email: "", password: "" });
  const [error, setError] = useState<string | null>(null);
  const redirectResultPromise = useRef<ReturnType<
    typeof getRedirectResult
  > | null>(null);
  const RETURN_TO_KEY = "dw_auth_return_to";

  const getSafeDestination = () => {
    const stored = sessionStorage.getItem(RETURN_TO_KEY);
    const requested = stored || searchParams.get("next");
    if (requested && requested.startsWith("/") && !requested.startsWith("//"))
      return requested;
    return `/${locale}`;
  };

  const finishLogin = async (user: User) => {
    if (!user.emailVerified) throw new Error("VERIFY_EMAIL");
    const idToken = await user.getIdToken(true);
    await establishSession(idToken);
    if (await customerExists(idToken)) {
      // Preserve the page the customer originally wanted to visit (for example /en/cart).
      const destination = getSafeDestination();
      sessionStorage.removeItem(RETURN_TO_KEY);
      messageApi.success(t("login_success"));
      router.replace(destination);
    } else {
      messageApi.info(t("complete_profile"));
      router.push(`/${locale}/auth/sign-up?complete=1`);
    }
    router.refresh();
  };

  // Complete Google sign-in after Firebase redirects back to this page.
  useEffect(() => {
    let active = true;

    const completeRedirectSignIn = async () => {
      try {
        // Reuse the same promise if React Strict Mode re-runs this effect.
        if (!redirectResultPromise.current) {
          redirectResultPromise.current = getRedirectResult(auth);
        }
        const result = await redirectResultPromise.current;
        // Some browsers restore the Firebase user even when the redirect result
        // is null. Use that authenticated user as a fallback after redirect.
        const user = result?.user ?? auth.currentUser;
        if (user && active) {
          setIsLoading(true);
          await finishLogin(user);
        } else if (active && sessionStorage.getItem(RETURN_TO_KEY)) {
          sessionStorage.removeItem(RETURN_TO_KEY);
        }
      } catch (err) {
        const text =
          err instanceof Error && err.message === "VERIFY_EMAIL"
            ? t("verify_email")
            : t("google_error");
        if (active) {
          setError(text);
          messageApi.error(text);
        }
      } finally {
        if (active) setIsLoading(false);
      }
    };

    void completeRedirectSignIn();
    return () => {
      active = false;
    };
    // Run once when the login page mounts after the Google redirect.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsLoading(true);
    setError(null);
    try {
      const credential = await signInWithEmailAndPassword(
        auth,
        formData.email.trim(),
        formData.password,
      );
      await finishLogin(credential.user);
    } catch (err) {
      const text =
        err instanceof Error && err.message === "VERIFY_EMAIL"
          ? t("verify_email")
          : err instanceof Error && err.message === "SESSION_ERROR"
            ? t("session_error")
            : err instanceof Error && err.message === "CUSTOMER_CHECK_ERROR"
              ? t("customer_check_error")
              : t("error");
      setError(text);
      messageApi.error(text);
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogle = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: "select_account" });
      // Preserve the original destination across the full-page Google redirect.
      const requestedNext = searchParams.get("next");
      const safeNext =
        requestedNext &&
        requestedNext.startsWith("/") &&
        !requestedNext.startsWith("//")
          ? requestedNext
          : `/${locale}`;
      sessionStorage.setItem(RETURN_TO_KEY, safeNext);
      await signInWithRedirect(auth, provider);
      // The browser navigates to Google; getRedirectResult handles the return.
    } catch (err) {
      const text =
        err instanceof Error && err.message === "VERIFY_EMAIL"
          ? t("verify_email")
          : t("google_error");
      setError(text);
      messageApi.error(text);
      setIsLoading(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-md space-y-8">
      {contextHolder}
      <div className="flex justify-center">
        <Image
          src="/DW_FullLogo.png"
          alt="D&W Myanmar Auto Parts"
          width={72}
          height={72}
          priority
          className="h-16 w-auto object-contain"
        />
      </div>
      <div className="space-y-2 text-center">
        <h1 className="font-serif text-3xl font-bold tracking-tight text-primary">
          {t("title")}
        </h1>
        <p className="text-sm text-muted-foreground">{t("subtitle")}</p>
      </div>
      <button
        type="button"
        onClick={handleGoogle}
        disabled={isLoading}
        className="w-full rounded-md border border-input bg-background px-4 py-2.5 text-sm font-semibold hover:bg-muted disabled:opacity-50"
      >
        {t("google")}
      </button>
      <div className="flex items-center gap-3 text-xs text-muted-foreground">
        <span className="h-px flex-1 bg-border" />
        {t("or")}
        <span className="h-px flex-1 bg-border" />
      </div>
      <form className="space-y-4" onSubmit={handleSubmit}>
        <div>
          <label className="mb-1 block text-sm font-semibold text-primary">
            {t("email")}
          </label>
          <input
            type="email"
            required
            autoComplete="email"
            value={formData.email}
            onChange={(event) =>
              setFormData((current) => ({
                ...current,
                email: event.target.value,
              }))
            }
            placeholder="john@example.com"
            className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent"
          />
        </div>
        <div>
          <div className="mb-1 flex items-center justify-between">
            <label className="text-sm font-semibold text-primary">
              {t("password")}
            </label>
            <button
              type="button"
              onClick={() => setShowPassword((value) => !value)}
              className="text-xs font-medium text-accent hover:underline"
            >
              {showPassword ? t("hide_password") : t("show_password")}
            </button>
          </div>
          <input
            type={showPassword ? "text" : "password"}
            required
            autoComplete="current-password"
            value={formData.password}
            onChange={(event) =>
              setFormData((current) => ({
                ...current,
                password: event.target.value,
              }))
            }
            placeholder="••••••••"
            className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent"
          />
        </div>
        <div className="text-right">
          <Link
            href={`/${locale}/auth/forgot-password`}
            className="text-xs font-medium text-accent hover:underline"
          >
            {t("forgot_password")}
          </Link>
        </div>
        {error && (
          <div className="text-center text-sm text-destructive" role="alert">
            {error}
          </div>
        )}
        <button
          type="submit"
          disabled={isLoading}
          className="w-full rounded-md bg-accent px-4 py-2.5 text-sm font-medium text-accent-foreground shadow-sm disabled:opacity-50"
        >
          {isLoading ? t("submitting") : t("submit")}
        </button>
      </form>
      <p className="text-center text-sm text-muted-foreground">
        {t("no_account")}{" "}
        <Link
          href={`/${locale}/auth/sign-up`}
          className="font-semibold text-accent hover:underline"
        >
          {t("signup_link")}
        </Link>
      </p>
    </div>
  );
}
