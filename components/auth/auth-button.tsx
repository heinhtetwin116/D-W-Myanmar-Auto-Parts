"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { onAuthStateChanged, type User } from "firebase/auth";
import { Button } from "antd";
import { usePathname } from "next/navigation";
import { auth } from "@/lib/firebase/client";
import { LogoutButton } from "./logout-button";
import { useTranslations } from "next-intl";

export function AuthButton() {
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(false);
  const pathname = usePathname();
  const t = useTranslations("common");
  const locale = pathname.split("/").filter(Boolean)[0] || "my";
  useEffect(
    () =>
      onAuthStateChanged(auth, (current) => {
        setUser(current?.emailVerified ? current : null);
        setReady(true);
      }),
    [],
  );
  if (!ready) return null;
  return user ? (
    <div className="flex items-center gap-3">
      <span className="text-sm">
        {t("greeting")}, {user.displayName || user.email}!
      </span>
      <LogoutButton />
    </div>
  ) : (
    <div className="flex gap-2">
      <Button size="small">
        <Link href={`/${locale}/auth/login`}>{t("sign_in")}</Link>
      </Button>
      <Button type="primary" size="small">
        <Link href={`/${locale}/auth/sign-up`}>{t("sign_up")}</Link>
      </Button>
    </div>
  );
}
