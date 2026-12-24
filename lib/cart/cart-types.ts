export type CartItem = {
  /** Stable product identifier from the catalog. */
  id: string;

  /** ERPNext Item Code / SKU. */
  code: string;

  /** Display name for the currently selected language / fallback. */
  name: string;

  /** English product name from ERPNext / catalog, when available. */
  nameEn?: string;

  /** Myanmar product name from ERPNext Item Name My, when available. */
  nameMy?: string;

  /** Numeric price in MMK. Ignored in totals when pricePending is true. */
  price: number;

  /** True when the selling price has not been provided yet. */
  pricePending?: boolean;

  /** Optional public product image URL. */
  imageUrl?: string;

  /** Requested quantity; this does not reserve or decrement stock. */
  quantity: number;
};

export type CartProductInput = Omit<CartItem, "quantity">;
