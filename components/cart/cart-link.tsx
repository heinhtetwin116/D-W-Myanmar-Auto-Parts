"use client";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { Badge, Button } from "antd";
import { ShoppingCartOutlined } from "@ant-design/icons";
import { useCart } from "@/components/cart/cart-provider";

type Props = { locale?: string; label?: string };
export default function CartLink({ locale, label }: Props) {
  const activeLocale = useLocale();
  const t = useTranslations("cart");
  const { itemCount } = useCart();
  const routeLocale = locale || activeLocale;
  const text = label ?? t("breadcrumbCart");
  return (
    <Link href={`/${routeLocale}/cart`} aria-label={`${text}, ${itemCount}`}>
      <Badge count={itemCount} size="small" overflowCount={99}>
        <Button icon={<ShoppingCartOutlined />}>{text}</Button>
      </Badge>
    </Link>
  );
}
