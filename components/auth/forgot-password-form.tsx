"use client";

import { sendPasswordResetEmail } from "firebase/auth";
import { Button, Card, Form, Input, message } from "antd";
import Link from "next/link";
import { useState } from "react";
import { useTranslations } from "next-intl";
import type { ForgotPasswordFormProps } from "@/types/index.type";
import { auth } from "@/lib/firebase/client";

export function ForgotPasswordForm({
  locale,
  className,
  ...props
}: ForgotPasswordFormProps) {
  const t = useTranslations("auth.forgot_password");
  const [messageApi, contextHolder] = message.useMessage();
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (values: { email: string }) => {
    setIsLoading(true);
    setError(null);
    try {
      const actionUrl = `${window.location.origin}/${locale}/auth/update-password`;
      await sendPasswordResetEmail(auth, values.email.trim(), {
        url: actionUrl,
        handleCodeInApp: true,
      });
      setSuccess(true);
      messageApi.success(t("success"));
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
      {success ? (
        <Card title={t("success")}>
          <p>{t("success")}</p>
        </Card>
      ) : (
        <Card title={t("title")}>
          <Form onFinish={handleSubmit} layout="vertical">
            <Form.Item
              name="email"
              label={t("email")}
              rules={[
                { required: true, message: t("email_required") },
                { type: "email", message: t("email_invalid") },
              ]}
            >
              <Input placeholder="m@example.com" type="email" />
            </Form.Item>
            {error && (
              <div
                style={{ color: "hsl(var(--destructive))", marginBottom: 16 }}
              >
                {error}
              </div>
            )}
            <Form.Item>
              <Button
                type="primary"
                htmlType="submit"
                block
                loading={isLoading}
              >
                {isLoading ? t("submitting") : t("submit")}
              </Button>
            </Form.Item>
          </Form>
          <div style={{ marginTop: 16, textAlign: "center" }}>
            <Link href={`/${locale}/auth/login`}>{t("back_to_login")}</Link>
          </div>
        </Card>
      )}
    </div>
  );
}
