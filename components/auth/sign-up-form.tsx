"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { message } from "antd";
import {
  GoogleAuthProvider,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendEmailVerification,
  signInWithPopup,
  type User,
} from "firebase/auth";
import { auth } from "@/lib/firebase/client";
import type { SignUpFormProps } from "@/types/index.type";

const inputClassName =
  "w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent";
const labelClassName = "mb-1 block text-sm font-semibold text-primary";
type FormData = {
  customerName: string;
  firstName: string;
  lastName: string;
  email: string;
  mobileNumber: string;
  addressLine1: string;
  addressLine2: string;
  zipCode: string;
  city: string;
  state: string;
  country: string;
  password: string;
  confirmPassword: string;
};

async function createRegistrationToken(data: FormData) {
  const response = await fetch("/api/customer/registration-intent", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      customer_name: data.customerName,
      first_name: data.firstName,
      last_name: data.lastName,
      email: data.email.trim().toLowerCase(),
      phone: data.mobileNumber,
      address_line1: data.addressLine1,
      address_line2: data.addressLine2,
      pincode: data.zipCode,
      city: data.city,
      state: data.state,
      country: data.country,
    }),
  });
  const result = (await response.json()) as { token?: string; error?: string };
  if (!response.ok || !result.token)
    throw new Error("REGISTRATION_PREPARE_ERROR");
  return result.token;
}

async function createServerSession(user: User) {
  const idToken = await user.getIdToken(true);
  const response = await fetch("/api/auth/session", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ idToken }),
  });
  if (!response.ok) {
    throw new Error("SESSION_ERROR");
  }
  return idToken;
}

export function SignUpForm({ locale }: SignUpFormProps) {
  const t = useTranslations("auth.signup");
  const router = useRouter();
  const [messageApi, contextHolder] = message.useMessage();
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [authenticatedUser, setAuthenticatedUser] = useState<User | null>(null);
  const [formData, setFormData] = useState<FormData>({
    customerName: "",
    firstName: "",
    lastName: "",
    email: "",
    mobileNumber: "",
    addressLine1: "",
    addressLine2: "",
    zipCode: "",
    city: "",
    state: "",
    country: "Myanmar",
    password: "",
    confirmPassword: "",
  });
  const [error, setError] = useState<string | null>(null);
  const password = formData.password;
  const requirements = {
    lowercase: /[a-z]/.test(password),
    uppercase: /[A-Z]/.test(password),
    number: /[0-9]/.test(password),
    special: /[^A-Za-z0-9]/.test(password),
    length: password.length >= 8,
  };

  useEffect(
    () =>
      onAuthStateChanged(auth, (user) => {
        if (user?.emailVerified) {
          setAuthenticatedUser(user);
          setFormData((current) => ({
            ...current,
            email: user.email || current.email,
            customerName: current.customerName || user.displayName || "",
            firstName:
              current.firstName || user.displayName?.split(" ")[0] || "",
            lastName:
              current.lastName ||
              user.displayName?.split(" ").slice(1).join(" ") ||
              "",
          }));
        }
      }),
    [],
  );

  const updateField = <K extends keyof FormData>(
    field: K,
    value: FormData[K],
  ) => setFormData((current) => ({ ...current, [field]: value }));

  const handleGoogleSignUp = async () => {
    setError(null);
    setIsLoading(true);
    try {
      const credential = await signInWithPopup(auth, new GoogleAuthProvider());
      const user = credential.user;
      setAuthenticatedUser(user);
      const parts = (user.displayName || "").trim().split(/\s+/);
      setFormData((current) => ({
        ...current,
        email: user.email || current.email,
        customerName: current.customerName || user.displayName || "",
        firstName: current.firstName || parts[0] || "",
        lastName: current.lastName || parts.slice(1).join(" "),
      }));
      messageApi.success(
        `${t("google_connected")} ${t("google_connected_help")}`,
      );
    } catch {
      const text = t("google_error");
      setError(text);
      messageApi.error(text);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    const required: Array<[string, string]> = [
      [t("customer_name"), formData.customerName],
      [t("first_name"), formData.firstName],
      [t("last_name"), formData.lastName],
      [t("email"), formData.email],
      [t("mobile_number"), formData.mobileNumber],
      [t("address_line1"), formData.addressLine1],
      [t("city"), formData.city],
      [t("country"), formData.country],
    ];
    const missing = required.find(([, value]) => !value.trim());
    if (missing) {
      setError(`${missing[0]} — ${t("required")}`);
      return;
    }
    if (!/^\+?[0-9\s()-]{7,20}$/.test(formData.mobileNumber.trim())) {
      setError(t("mobile_invalid"));
      return;
    }

    if (
      !authenticatedUser &&
      (!requirements.lowercase ||
        !requirements.uppercase ||
        !requirements.number ||
        !requirements.special ||
        !requirements.length)
    ) {
      setError(t("password_requirements"));
      return;
    }
    if (!authenticatedUser && formData.password !== formData.confirmPassword) {
      setError(t("password_mismatch"));
      return;
    }

    setIsLoading(true);
    try {
      const token = await createRegistrationToken(formData);
      if (authenticatedUser) {
        if (!authenticatedUser.emailVerified) throw new Error("VERIFY_EMAIL");
        const idToken = await createServerSession(authenticatedUser);
        const response = await fetch("/api/customer/register", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${idToken}`,
          },
          body: JSON.stringify({ registrationToken: token }),
        });
        if (!response.ok) throw new Error("CUSTOMER_CREATE_ERROR");
        messageApi.success(t("customer_created"));
        router.push(`/${locale}`);
        router.refresh();
        return;
      }

      const credential = await createUserWithEmailAndPassword(
        auth,
        formData.email.trim().toLowerCase(),
        formData.password,
      );
      const callback = new URL("/auth/confirm", window.location.origin);
      callback.searchParams.set("registration", token);
      callback.searchParams.set("next", `/${locale}`);
      await sendEmailVerification(credential.user, {
        url: callback.toString(),
      });
      messageApi.success(t("email_verify"));
      router.push(`/${locale}/auth/sign-up-success`);
    } catch (err) {
      const text =
        err instanceof Error && err.message === "VERIFY_EMAIL"
          ? t("email_verify")
          : err instanceof Error && err.message === "SESSION_ERROR"
            ? t("error")
            : err instanceof Error && err.message === "CUSTOMER_CREATE_ERROR"
              ? t("registration_failed")
              : err instanceof Error &&
                  err.message === "REGISTRATION_PREPARE_ERROR"
                ? t("registration_failed")
                : t("error");
      setError(text);
      messageApi.error(text);
    } finally {
      setIsLoading(false);
    }
  };

  const renderInput = (
    id: keyof FormData,
    label: string,
    options: {
      type?: string;
      required?: boolean;
      placeholder?: string;
      autoComplete?: string;
    } = {},
  ) => (
    <div>
      <label className={labelClassName} htmlFor={id}>
        {label}
      </label>
      <input
        id={id}
        name={id}
        type={options.type ?? "text"}
        autoComplete={options.autoComplete}
        required={options.required ?? true}
        maxLength={id === "email" ? 254 : 140}
        value={String(formData[id])}
        onChange={(event) => updateField(id, event.target.value as never)}
        placeholder={options.placeholder}
        disabled={id === "email" && Boolean(authenticatedUser)}
        className={inputClassName}
      />
    </div>
  );

  return (
    <div className="mx-auto w-full max-w-2xl space-y-7">
      {contextHolder}
      <div className="flex justify-center">
        <Image
          src="/DW_FullLogo.png"
          alt="D&W Myanmar Auto Parts"
          width={220}
          height={120}
          priority
          className="h-28 w-auto max-w-[220px] object-contain sm:h-32"
        />
      </div>
      <div className="space-y-2 text-center">
        <h1 className="font-serif text-3xl font-bold tracking-tight text-primary">
          {t("title")}
        </h1>
        <p className="text-sm text-muted-foreground">{t("subtitle")}</p>
      </div>
      {!authenticatedUser && (
        <button
          type="button"
          onClick={handleGoogleSignUp}
          disabled={isLoading}
          className="flex h-14 w-full items-center justify-center gap-3 rounded-lg border border-gray-300 bg-white px-5 text-base font-semibold text-gray-900 shadow-sm transition-all duration-200 hover:border-gray-400 hover:bg-gray-50 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 48 48"
            className="h-5 w-5 shrink-0"
            aria-hidden="true"
          >
            <path
              fill="#4285F4"
              d="M43.6 24.5c0-1.4-.1-2.8-.4-4.1H24v7.8h11a9.4 9.4 0 0 1-4.1 6.2v5.1h6.6c3.9-3.6 6.1-8.8 6.1-15Z"
            />
            <path
              fill="#34A853"
              d="M24 44c5.5 0 10.1-1.8 13.5-4.9l-6.6-5.1c-1.8 1.2-4.1 1.9-6.9 1.9-5.3 0-9.8-3.6-11.4-8.5H5.8v5.3A20 20 0 0 0 24 44Z"
            />
            <path
              fill="#FBBC05"
              d="M12.6 27.4a12 12 0 0 1 0-7.6v-5.3H5.8a20 20 0 0 0 0 18.2l6.8-5.3Z"
            />
            <path
              fill="#EA4335"
              d="M24 11.3c3 0 5.7 1 7.8 3.1l5.8-5.8A19.5 19.5 0 0 0 24 4 20 20 0 0 0 5.8 14.5l6.8 5.3C14.2 14.9 18.7 11.3 24 11.3Z"
            />
          </svg>
          <span>{t("google")}</span>
        </button>
      )}
      {authenticatedUser && (
        <p className="rounded-md bg-muted p-3 text-sm">
          {t("google_connected")} <strong>{authenticatedUser.email}</strong>.{" "}
          {t("google_connected_help")}
        </p>
      )}
      <form className="space-y-6" onSubmit={handleSubmit}>
        <section className="space-y-4">
          <h2 className="border-b border-border pb-2 text-base font-semibold text-primary">
            {t("customer_details")}
          </h2>
          {renderInput("customerName", t("customer_name"), {
            placeholder: t("customer_name_placeholder"),
          })}
        </section>
        <section className="space-y-4">
          <h2 className="border-b border-border pb-2 text-base font-semibold text-primary">
            {t("primary_contact")}
          </h2>
          <div className="grid gap-4 sm:grid-cols-2">
            {renderInput("firstName", t("first_name"), {
              autoComplete: "given-name",
            })}
            {renderInput("lastName", t("last_name"), {
              autoComplete: "family-name",
            })}
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {renderInput("email", t("email"), {
              type: "email",
              autoComplete: "email",
            })}
            {renderInput("mobileNumber", t("mobile_number"), {
              type: "tel",
              autoComplete: "tel",
              placeholder: "09xxxxxxxxx",
            })}
          </div>
        </section>
        <section className="space-y-4">
          <h2 className="border-b border-border pb-2 text-base font-semibold text-primary">
            {t("primary_address")}
          </h2>
          {renderInput("addressLine1", t("address_line1"))}
          {renderInput("addressLine2", t("address_line2"), { required: false })}
          <div className="grid gap-4 sm:grid-cols-2">
            {renderInput("zipCode", t("zip_code"), { required: false })}
            {renderInput("city", t("city"))}
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {renderInput("state", t("state"), { required: false })}
            {renderInput("country", t("country"), { placeholder: "Myanmar" })}
          </div>
        </section>
        {!authenticatedUser && (
          <section className="space-y-4">
            <h2 className="border-b border-border pb-2 text-base font-semibold text-primary">
              {t("login_details")}
            </h2>
            <div>
              <div className="mb-1 flex items-center justify-between">
                <label className={labelClassName} htmlFor="password">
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
                id="password"
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                required
                value={formData.password}
                onChange={(event) =>
                  updateField("password", event.target.value)
                }
                className={inputClassName}
                placeholder="••••••••"
              />
            </div>
            <div>
              <label className={labelClassName} htmlFor="confirmPassword">
                {t("confirm_password")}
              </label>
              <input
                id="confirmPassword"
                type="password"
                autoComplete="new-password"
                required
                value={formData.confirmPassword}
                onChange={(event) =>
                  updateField("confirmPassword", event.target.value)
                }
                className={inputClassName}
                placeholder="••••••••"
              />
            </div>
            <div className="grid grid-cols-2 gap-y-1 text-xs text-muted-foreground">
              <span className={requirements.lowercase ? "text-success" : ""}>
                • {t("lowercase")}
              </span>
              <span className={requirements.special ? "text-success" : ""}>
                • {t("special")}
              </span>
              <span className={requirements.uppercase ? "text-success" : ""}>
                • {t("uppercase")}
              </span>
              <span className={requirements.length ? "text-success" : ""}>
                • {t("min_length")}
              </span>
              <span className={requirements.number ? "text-success" : ""}>
                • {t("number")}
              </span>
            </div>
          </section>
        )}
        {error && (
          <div className="text-center text-sm text-destructive" role="alert">
            {error}
          </div>
        )}
        <button
          type="submit"
          disabled={isLoading}
          className="w-full rounded-md bg-accent px-4 py-2.5 text-sm font-medium text-accent-foreground shadow-sm transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isLoading
            ? t("please_wait")
            : authenticatedUser
              ? t("complete_registration")
              : t("submit")}
        </button>
      </form>
      <p className="text-center text-sm text-muted-foreground">
        {t("has_account")}{" "}
        <Link
          href={`/${locale}/auth/login`}
          className="font-semibold text-accent hover:underline"
        >
          {t("login_link")}
        </Link>
      </p>
    </div>
  );
}
