"use client";
import { useEffect, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "antd";
import { ShoppingCartOutlined } from "@ant-design/icons";
import { useCart } from "@/components/cart/cart-provider";
import type { CartProductInput } from "@/lib/cart/cart-types";

type BilingualProduct = CartProductInput & { nameEn?: string; nameMy?: string };
type Props = {
  product: BilingualProduct;
  label?: string;
  size?: "small" | "middle" | "large";
  block?: boolean;
};
type Notice = { type: "success" | "error"; text: string } | null;

export default function AddToCartButton({
  product,
  label,
  size = "large",
  block = false,
}: Props) {
  const t = useTranslations("cart");
  const locale = useLocale();
  const { addItem } = useCart();
  const [adding, setAdding] = useState(false);
  const [notice, setNotice] = useState<Notice>(null);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(null), 3000);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const selectedName =
    locale === "my"
      ? product.nameMy?.trim() || product.name?.trim() || product.nameEn?.trim()
      : product.nameEn?.trim() ||
        product.name?.trim() ||
        product.nameMy?.trim();

  const handleAdd = () => {
    setNotice(null);
    if (
      !product.id?.trim() ||
      !product.code?.trim() ||
      !selectedName ||
      !Number.isFinite(product.price) ||
      product.price < 0
    ) {
      setNotice({ type: "error", text: t("invalidProduct") });
      return;
    }
    setAdding(true);
    try {
      addItem(
        {
          ...product,
          name: selectedName,
          nameEn:
            product.nameEn?.trim() || product.name?.trim() || selectedName,
          nameMy:
            product.nameMy?.trim() || product.name?.trim() || selectedName,
          pricePending: product.price <= 0,
        },
        1,
      );
      setNotice({
        type: "success",
        text: t("added", { product: selectedName }),
      });
    } catch (error) {
      console.error("Failed to add product to cart:", error);
      setNotice({ type: "error", text: t("addFailed") });
    } finally {
      setAdding(false);
    }
  };

  return (
    <div
      className={block ? "w-full" : "inline-flex flex-col items-start gap-2"}
    >
      <Button
        type="primary"
        size={size}
        block={block}
        icon={<ShoppingCartOutlined />}
        loading={adding}
        onClick={handleAdd}
        className="hex-bloom"
      >
        {label ?? t("addButton")}
      </Button>
      {notice && (
        <p
          role={notice.type === "error" ? "alert" : "status"}
          aria-live="polite"
          className={`mt-2 text-sm ${notice.type === "success" ? "text-green-700" : "text-red-600"}`}
        >
          {notice.text}
        </p>
      )}
    </div>
  );
}
