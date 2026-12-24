import type { Locale, Product, ProductCardItem } from "@/types/index.type";

export function formatPriceMmk(
  amount: number | null | undefined,
  currencyLabel: string,
  askForPriceLabel = "Ask for Price",
): string {
  if (typeof amount !== "number" || !Number.isFinite(amount) || amount <= 0) {
    return askForPriceLabel;
  }

  return `${amount.toLocaleString()} ${currencyLabel}`;
}

export function toProductCardItem(
  product: Product,
  locale: Locale | string,
  currencyLabel: string,
): ProductCardItem {
  const isMyanmar = locale === "my";
  return {
    id: product.id,
    code: product.sku,
    name:
      (isMyanmar ? product.name_my : product.name_en) ||
      product.name_en ||
      product.name_my ||
      product.sku,
    desc:
      (isMyanmar ? product.description_my : product.description_en) ||
      product.description_en ||
      product.description_my ||
      "",
    stock: product.stock_quantity,
    price: formatPriceMmk(
      product.price_mmk,
      currencyLabel,
      isMyanmar ? "ဈေးနှုန်းမေးရန်" : "Ask for Price",
    ),
    image_url: product.image_url,
  };
}
