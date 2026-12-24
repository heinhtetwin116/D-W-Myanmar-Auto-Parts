"use client";

import { signOut } from "firebase/auth";
import { Button } from "antd";
import { usePathname, useRouter } from "next/navigation";
import { auth } from "@/lib/firebase/client";
import { useTranslations } from "next-intl";

export function LogoutButton() {
  const router = useRouter();
  const t = useTranslations("common");
  const pathname = usePathname();
  const locale = pathname.split("/").filter(Boolean)[0] || "my";
  const logout = async () => {
    await fetch("/api/auth/session", { method: "DELETE" });
    await signOut(auth);
    router.push(`/${locale}/auth/login`);
    router.refresh();
  };
  return <Button onClick={logout}>{t("logout")}</Button>;
}
