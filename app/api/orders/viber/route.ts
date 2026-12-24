import { NextRequest, NextResponse } from "next/server";
import { getFirebaseSession } from "@/lib/firebase/sever-auth";
import { createERPNextClient } from "@/lib/erpnext/client";
import { findERPNextCustomerByFirebaseUid } from "@/lib/erpnext/customer";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const COMPANY = "D&WMyanmarAutoParts";
const CURRENCY = "MMK";
const PRICE_LIST = "Standard Selling";
const WAREHOUSE = "Stores - D&W";
const MAX_ITEMS = 50;

type RequestedItem = {
  code: string;
  quantity: number;
  nameEn?: string;
  nameMy?: string;
};
type ERPItem = {
  item_code: string;
  item_name?: string;
  custom_item_name_my?: string;
  stock_uom?: string;
  disabled?: number;
  is_sales_item?: number;
};
type ERPItemPrice = {
  name: string;
  item_code: string;
  price_list: string;
  price_list_rate: number;
  currency?: string;
  uom?: string;
  valid_from?: string | null;
  valid_upto?: string | null;
  selling?: number;
};
type CreatedInvoice = { name: string; grand_total?: number; currency?: string };
type InvoiceMessageRow = {
  code: string;
  name: string;
  quantity: number;
  rate: number;
  amount: number;
  pricePending: boolean;
};

function jsonError(error: string, status: number, code?: string) {
  return NextResponse.json(
    { error, ...(code ? { code } : {}) },
    { status, headers: { "Cache-Control": "no-store" } },
  );
}
function validDateRange(row: ERPItemPrice, today: string) {
  return (
    (!row.valid_from || row.valid_from <= today) &&
    (!row.valid_upto || row.valid_upto >= today)
  );
}
function cleanDisplayName(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  const clean = value
    .replace(/[\u0000-\u001f\u007f]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return clean ? clean.slice(0, 200) : undefined;
}
function formatAmount(amount: number, locale: "my" | "en") {
  return Math.round(amount).toLocaleString(locale === "my" ? "my-MM" : "en-US");
}

function buildViberMessage(args: {
  locale: "my" | "en";
  invoiceName: string;
  customerName: string;
  rows: InvoiceMessageRow[];
  grandTotal: number;
}) {
  const { locale, invoiceName, customerName, rows, grandTotal } = args;
  const my = locale === "my";
  const lines = my
    ? {
        heading: "D&W Myanmar Auto Parts - အော်ဒါတင်ရန်",
        invoice: "အရောင်းဘောင်ချာ",
        customer: "ဖောက်သည်",
        code: "ပစ္စည်းကုဒ်",
        quantity: "အရေအတွက်",
        rate: "တစ်ခုဈေးနှုန်း",
        amount: "ကျသင့်ငွေ",
        total: "စုစုပေါင်းကျသင့်ငွေ",
        pricePending: "ဈေးနှုန်း အတည်ပြုရန်လိုအပ်သည်",
        note: "ပစ္စည်းလက်ကျန်နှင့် နောက်ဆုံးဈေးနှုန်းကို အတည်ပြုပေးပါရန်။ ဤအော်ဒါသည် ပြင်ဆင်နိုင်သော Draft Sales Invoice ဖြစ်ပါသည်။",
      }
    : {
        heading: "D&W Myanmar Auto Parts - Order Request",
        invoice: "Sales Invoice",
        customer: "Customer",
        code: "Item Code",
        quantity: "Qty",
        rate: "Rate",
        amount: "Amount",
        total: "Grand Total",
        pricePending: "Price needs confirmation",
        note: "Please confirm stock availability and final pricing. This is an editable draft Sales Invoice.",
      };
  return [
    lines.heading,
    `${lines.invoice}: ${invoiceName}`,
    `${lines.customer}: ${customerName}`,
    "",
    ...rows.map((row, index) =>
      [
        `${index + 1}. ${row.name}`,
        `${lines.code}: ${row.code}`,
        `${lines.quantity}: ${formatAmount(row.quantity, locale)}`,
        `${lines.rate}: ${formatAmount(row.rate, locale)} MMK${row.pricePending ? ` (${lines.pricePending})` : ""}`,
        `${lines.amount}: ${formatAmount(row.amount, locale)} MMK`,
      ].join("\n"),
    ),
    "",
    `${lines.total}: ${formatAmount(grandTotal, locale)} MMK`,
    "",
    lines.note,
  ].join("\n");
}

export async function POST(request: NextRequest) {
  const identity = await getFirebaseSession();
  if (!identity?.uid || !identity.email)
    return jsonError(
      "Please sign in before placing an order.",
      401,
      "AUTH_REQUIRED",
    );

  try {
    const customer = await findERPNextCustomerByFirebaseUid(identity.uid);
    if (!customer?.name)
      return jsonError(
        "Please complete your customer registration first.",
        409,
        "CUSTOMER_REGISTRATION_REQUIRED",
      );

    const body = (await request.json().catch(() => null)) as {
      items?: unknown;
      locale?: unknown;
    } | null;
    if (
      !body ||
      !Array.isArray(body.items) ||
      body.items.length === 0 ||
      body.items.length > MAX_ITEMS
    ) {
      return jsonError("Your cart is empty or contains too many items.", 400);
    }
    const locale: "my" | "en" = body.locale === "my" ? "my" : "en";
    const requested: RequestedItem[] = [];
    for (const raw of body.items) {
      if (!raw || typeof raw !== "object")
        return jsonError("Invalid cart item.", 400);
      const item = raw as Record<string, unknown>;
      const code = typeof item.code === "string" ? item.code.trim() : "";
      const quantity = Number(item.quantity);
      if (
        !code ||
        code.length > 140 ||
        !Number.isInteger(quantity) ||
        quantity < 1 ||
        quantity > 999
      )
        return jsonError("Invalid item code or quantity.", 400);
      requested.push({
        code,
        quantity,
        nameEn: cleanDisplayName(item.nameEn),
        nameMy: cleanDisplayName(item.nameMy),
      });
    }

    const merged = new Map<string, RequestedItem>();
    for (const item of requested) {
      const existing = merged.get(item.code);
      merged.set(item.code, {
        code: item.code,
        quantity: (existing?.quantity ?? 0) + item.quantity,
        nameEn: item.nameEn || existing?.nameEn,
        nameMy: item.nameMy || existing?.nameMy,
      });
    }

    const erpnext = createERPNextClient();
    const today = new Date().toISOString().slice(0, 10);
    const invoiceItems: Array<Record<string, unknown>> = [];
    const messageRows: InvoiceMessageRow[] = [];

    for (const requestedItem of merged.values()) {
      const { code, quantity } = requestedItem;
      const itemRows = await erpnext.listDocuments<ERPItem>("Item", {
        fields: [
          "item_code",
          "item_name",
          "custom_item_name_my",
          "stock_uom",
          "disabled",
          "is_sales_item",
        ],
        filters: [["item_code", "=", code]],
        limitPageLength: 1,
      });
      const erpItem = itemRows[0];
      if (!erpItem || erpItem.disabled || erpItem.is_sales_item === 0)
        return jsonError(
          `Item ${code} is unavailable for sale. Please update your cart.`,
          422,
          "ITEM_UNAVAILABLE",
        );

      const priceRows = await erpnext.listDocuments<ERPItemPrice>(
        "Item Price",
        {
          fields: [
            "name",
            "item_code",
            "price_list",
            "price_list_rate",
            "currency",
            "uom",
            "valid_from",
            "valid_upto",
            "selling",
          ],
          filters: [
            ["item_code", "=", code],
            ["price_list", "=", PRICE_LIST],
            ["selling", "=", 1],
          ],
          limitPageLength: 100,
        },
      );
      const validPrices = priceRows
        .filter(
          (row) =>
            row.currency === CURRENCY &&
            Number.isFinite(Number(row.price_list_rate)) &&
            validDateRange(row, today),
        )
        .sort((a, b) => (b.valid_from ?? "").localeCompare(a.valid_from ?? ""));
      const selectedPrice = validPrices.find(
        (row) => !row.uom || row.uom === erpItem.stock_uom,
      );
      // Ask-for-price items are allowed into the draft invoice at zero so staff can edit the rate later.
      const pricePending = !selectedPrice;
      const rate = selectedPrice ? Number(selectedPrice.price_list_rate) : 0;
      const amount = rate * quantity;
      invoiceItems.push({
        item_code: code,
        item_name: erpItem.item_name,
        qty: quantity,
        uom: selectedPrice?.uom || erpItem.stock_uom,
        rate,
        warehouse: WAREHOUSE,
      });

      const localizedName =
        locale === "my"
          ? requestedItem.nameMy ||
            erpItem.custom_item_name_my?.trim() ||
            erpItem.item_name?.trim() ||
            code
          : requestedItem.nameEn || erpItem.item_name?.trim() || code;
      messageRows.push({
        code,
        name: localizedName,
        quantity,
        rate,
        amount,
        pricePending,
      });
    }

    const invoice = await erpnext.createDocument<CreatedInvoice>(
      "Sales Invoice",
      {
        company: COMPANY,
        customer: customer.name,
        posting_date: today,
        due_date: today,
        currency: CURRENCY,
        selling_price_list: PRICE_LIST,
        update_stock: 0,
        items: invoiceItems,
      },
    );
    const grandTotal = Number(
      invoice.grand_total ??
        messageRows.reduce((sum, row) => sum + row.amount, 0),
    );
    const message = buildViberMessage({
      locale,
      invoiceName: invoice.name,
      customerName: customer.name,
      rows: messageRows,
      grandTotal,
    });
    return NextResponse.json(
      {
        ok: true,
        invoiceName: invoice.name,
        customerName: customer.name,
        currency: CURRENCY,
        grandTotal,
        message,
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    console.error("Viber order / Sales Invoice creation failed:", error);
    return jsonError(
      error instanceof Error
        ? error.message
        : "Could not create the draft Sales Invoice.",
      502,
      "ERPNext_ERROR",
    );
  }
}
