"use client";

import { confirmPasswordReset, verifyPasswordResetCode } from "firebase/auth";
import { Button, Card, Form, Input, message } from "antd";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import type { UpdatePasswordFormProps } from "@/types/index.type";
import { auth } from "@/lib/firebase/client";

function UpdatePasswordInner({
  locale,
  className,
  ...props
}: UpdatePasswordFormProps) {
  const t = useTranslations("auth.update_password");
  const router = useRouter();
  const searchParams = useSearchParams();
  const [messageApi, contextHolder] = message.useMessage();
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [actionCode, setActionCode] = useState("");
  const [validLink, setValidLink] = useState(false);

  useEffect(() => {
    const code = searchParams.get("oobCode") || "";
    setActionCode(code);
    if (!code) {
      setError(t("missing_link"));
      return;
    }
    verifyPasswordResetCode(auth, code)
      .then(() => setValidLink(true))
      .catch(() => setError(t("invalid_link")));
  }, [searchParams, t]);

  const handleSubmit = async (values: { password: string }) => {
    setIsLoading(true);
    setError(null);
    try {
      await confirmPasswordReset(auth, actionCode, values.password);
      messageApi.success(t("success"));
      router.push(`/${locale}/auth/login`);
    } catch {
      const text = t("error");
      setError(text);
      messageApi.error(text);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className={className} {...props}>
      {contextHolder}
      <Card title={t("title")} style={{ width: "100%" }}>
        <Form onFinish={handleSubmit} layout="vertical">
          <Form.Item
            name="password"
            label={t("password")}
            rules={[
              { required: true, message: t("password_required") },
              { min: 8, message: t("password_min_length") },
            ]}
          >
            <Input.Password
              placeholder={t("password_placeholder")}
              disabled={!validLink}
            />
          </Form.Item>
          {error && (
            <div style={{ color: "hsl(var(--destructive))", marginBottom: 16 }}>
              {error}
            </div>
          )}
          <Form.Item>
            <Button
              type="primary"
              htmlType="submit"
              block
              loading={isLoading}
              disabled={!validLink}
            >
              {isLoading ? t("submitting") : t("submit")}
            </Button>
          </Form.Item>
        </Form>
      </Card>
    </div>
  );
}

export function UpdatePasswordForm(props: UpdatePasswordFormProps) {
  return (
    <Suspense
      fallback={
        <div>{props.locale === "my" ? "ဖွင့်နေပါသည်..." : "Loading..."}</div>
      }
    >
      <UpdatePasswordInner {...props} />
    </Suspense>
  );
}
