"use client";

import Link from "next/link";
import { useState } from "react";
import {
  Button,
  Card,
  Empty,
  InputNumber,
  Space,
  Typography,
  message,
} from "antd";
import { DeleteOutlined, MessageOutlined } from "@ant-design/icons";
import { useCart } from "@/components/cart/cart-provider";
import { useLocale, useTranslations } from "next-intl";

const { Title, Text } = Typography;
const VIBER_BUSINESS_LINK = "https://viber.me/959259820420";

type CartPageContentProps = { locale: string; currencyLabel?: string };
type OrderResponse = {
  ok?: boolean;
  invoiceName?: string;
  message?: string;
  error?: string;
  code?: string;
};
type BilingualCartItem = ReturnType<typeof useCart>["items"][number] & {
  nameEn?: string;
  nameMy?: string;
};

function formatPrice(amount: number, currencyLabel: string, locale: string) {
  return `${Math.round(amount).toLocaleString(locale === "my" ? "my-MM" : "en-US")} ${currencyLabel}`;
}

export default function CartPageContent({
  locale,
  currencyLabel = "MMK",
}: CartPageContentProps) {
  const { items, ready, setQuantity, removeItem, clearCart } = useCart();
  const activeLocale = useLocale();
  const messageLocale: "my" | "en" =
    activeLocale === "my" || locale === "my" ? "my" : "en";
  const t = useTranslations("cart");
  const [ordering, setOrdering] = useState(false);
  const [messageApi, contextHolder] = message.useMessage();

  const total = items.reduce(
    (sum, item) => sum + (item.pricePending ? 0 : item.price * item.quantity),
    0,
  );
  const hasPendingPrice = items.some((item) => item.pricePending);
  const getItemName = (item: BilingualCartItem) =>
    messageLocale === "my"
      ? item.nameMy?.trim() ||
        item.name?.trim() ||
        item.nameEn?.trim() ||
        item.code
      : item.nameEn?.trim() ||
        item.name?.trim() ||
        item.nameMy?.trim() ||
        item.code;

  const handleOrder = async () => {
    if (ordering) return;
    if (items.length === 0) {
      messageApi.warning(t("emptyWarning"));
      return;
    }

    const viberWindow = window.open("about:blank", "_blank");
    setOrdering(true);
    try {
      const response = await fetch("/api/orders/viber", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          locale: messageLocale,
          items: items.map((item) => {
            const bilingual = item as BilingualCartItem;
            return {
              code: item.code,
              quantity: item.quantity,
              nameEn:
                bilingual.nameEn?.trim() ||
                (messageLocale === "en" ? item.name : ""),
              nameMy:
                bilingual.nameMy?.trim() ||
                (messageLocale === "my" ? item.name : ""),
            };
          }),
        }),
      });
      const result = (await response.json().catch(() => ({}))) as OrderResponse;

      if (response.status === 401 || result.code === "AUTH_REQUIRED") {
        viberWindow?.close();
        const next = encodeURIComponent(`/${locale}/cart`);
        window.location.assign(`/${locale}/auth/login?next=${next}`);
        return;
      }
      if (
        response.status === 409 ||
        result.code === "CUSTOMER_REGISTRATION_REQUIRED"
      ) {
        viberWindow?.close();
        window.location.assign(`/${locale}/auth/sign-up?complete=1`);
        return;
      }
      if (
        !response.ok ||
        !result.ok ||
        !result.invoiceName ||
        !result.message
      ) {
        viberWindow?.close();
        messageApi.error(result.error || t("invoiceFailed"));
        return;
      }

      const viberUrl = `${VIBER_BUSINESS_LINK}?draft=${encodeURIComponent(result.message)}`;
      if (viberWindow) viberWindow.location.href = viberUrl;
      else window.location.assign(viberUrl);
      messageApi.success(t("invoiceCreated", { invoice: result.invoiceName }));
    } catch (error) {
      viberWindow?.close();
      console.error("Order via Viber failed:", error);
      messageApi.error(t("orderFailed"));
    } finally {
      setOrdering(false);
    }
  };

  if (!ready) {
    return (
      <div className="mx-auto max-w-6xl px-4 pt-8 pb-10">
        <Card className="!rounded-2xl">{t("loading")}</Card>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 pt-6 sm:pt-8 pb-10">
      {contextHolder}
      <div className="mb-8 flex items-center gap-2 text-sm">
        <Link
          href={`/${locale}`}
          className="text-gray-500 hover:text-primary transition-colors"
        >
          {t("breadcrumbHome")}
        </Link>
        <span className="text-gray-400">/</span>
        <span className="text-gray-900">{t("breadcrumbCart")}</span>
      </div>
      <div className="mb-8 flex flex-col gap-3 border-b pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <Title level={1} className="!mb-1">
            {t("title")}
          </Title>
          <Text type="secondary">{t("subtitle")}</Text>
        </div>
        <Text type="secondary">{t("itemCount", { count: items.length })}</Text>
      </div>
      {items.length === 0 ? (
        <Card className="!rounded-2xl">
          <Empty description={t("empty")}>
            <Link href={`/${locale}/products`}>
              <Button type="primary">{t("browseProducts")}</Button>
            </Link>
          </Empty>
        </Card>
      ) : (
        <div className="space-y-4">
          <div className="space-y-3">
            {items.map((rawItem) => {
              const item = rawItem as BilingualCartItem;
              const itemName = getItemName(item);
              return (
                <Card key={item.id} className="!rounded-2xl">
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0">
                      <Text strong className="block">
                        {itemName}
                      </Text>
                      <Text type="secondary">
                        {t("itemCode")}: {item.code}
                      </Text>
                      <div className="mt-1">
                        {item.pricePending
                          ? t("pricePending")
                          : `${formatPrice(item.price, currencyLabel, messageLocale)} ${t("each")}`}
                      </div>
                    </div>
                    <Space wrap>
                      <InputNumber
                        aria-label={`${t("quantity")} ${itemName}`}
                        min={1}
                        max={999}
                        precision={0}
                        value={item.quantity}
                        onChange={(value) =>
                          setQuantity(item.id, Number(value ?? 1))
                        }
                      />
                      <Text strong>
                        {item.pricePending
                          ? t("priceLookup")
                          : formatPrice(
                              item.price * item.quantity,
                              currencyLabel,
                              messageLocale,
                            )}
                      </Text>
                      <Button
                        danger
                        aria-label={t("removeItem", { product: itemName })}
                        icon={<DeleteOutlined />}
                        onClick={() => removeItem(item.id)}
                      />
                    </Space>
                  </div>
                </Card>
              );
            })}
          </div>
          <Card className="!rounded-2xl">
            <div className="flex items-center justify-between gap-4">
              <Text type="secondary">
                {t("estimatedTotal")}
                {hasPendingPrice ? ` ${t("beforePriceCheck")}` : ""}
              </Text>
              <Title level={3} className="!mb-0">
                {formatPrice(total, currencyLabel, messageLocale)}
              </Title>
            </div>
            {hasPendingPrice && (
              <Text type="warning" className="mt-2 block">
                {t("finalPriceNotice")}
              </Text>
            )}
            <Text type="secondary" className="mt-2 block">
              {t("draftNotice")}
            </Text>
            <div className="mt-5 flex flex-col gap-3 sm:flex-row">
              <Button
                type="primary"
                size="large"
                block
                icon={<MessageOutlined />}
                loading={ordering}
                disabled={ordering}
                onClick={handleOrder}
              >
                {t("orderViaViber")}
              </Button>
              <Button
                size="large"
                block
                disabled={ordering}
                onClick={clearCart}
              >
                {t("clearCart")}
              </Button>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
