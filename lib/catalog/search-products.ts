/**
 * Unified catalog search — the single entry point for product listing data.
 *
 * Reads ERPNext directly (no Supabase mirror, no dummy fallback): `Item` /
 * `Item Group` list queries for the catalog, `Bin` rows summed per item for
 * stock, `Item Price` for selling price. Responses keep the `CatalogResult`
 * shape so callers never care about the source.
 *
 * Stock (`Bin`) and selling price (`Item Price`, `Standard Selling`) are
 * read from ERPNext. Item name and description support English and Myanmar
 * custom fields (`custom_item_name_my` and `custom_description_my`).
 * Specs are limited to Item Specification rows and `country_of_origin`.
 */

import { createERPNextClient, type ERPNextClient } from "@/lib/erpnext/client";
import {
  HIDDEN_ITEM_GROUP_NAMES,
  ITEM_GROUP_CATEGORY_MAP,
} from "@/lib/catalog/item-group-categories";
import type {
  CatalogResult,
  CatalogSearchParams,
  Category,
  ERPNextBin,
  ERPNextDocType,
  ERPNextFilterValue,
  ERPNextItem,
  ERPNextItemGroup,
  ERPNextItemPrice,
  Product,
  ProductDetailResult,
} from "@/types/index.type";

const MAX_LIST_IDS = 10000;
const CHUNK_SIZE = 100;
const SPEC_SEARCH_CHUNK_SIZE = 25;

const MYANMAR_ALPHABET = [
  "က",
  "ခ",
  "ဂ",
  "ဃ",
  "င",
  "စ",
  "ဆ",
  "ဇ",
  "ဈ",
  "ဉ",
  "ည",
  "ဋ",
  "ဌ",
  "ဍ",
  "ဎ",
  "ဏ",
  "တ",
  "ထ",
  "ဒ",
  "ဓ",
  "န",
  "ပ",
  "ဖ",
  "ဗ",
  "ဘ",
  "မ",
  "ယ",
  "ရ",
  "လ",
  "ဝ",
  "သ",
  "ဟ",
  "ဠ",
  "အ",
];

function sortCategoriesByLocale(
  categories: Category[],
  locale: string,
): Category[] {
  return [...categories].sort((a, b) => {
    const nameA = (locale === "my" ? a.name_my : a.name_en)?.trim() || "";
    const nameB = (locale === "my" ? b.name_my : b.name_en)?.trim() || "";

    if (locale === "my") {
      const firstA = Array.from(nameA)[0] ?? "";
      const firstB = Array.from(nameB)[0] ?? "";
      const indexA = MYANMAR_ALPHABET.indexOf(firstA);
      const indexB = MYANMAR_ALPHABET.indexOf(firstB);
      const orderA = indexA === -1 ? MYANMAR_ALPHABET.length : indexA;
      const orderB = indexB === -1 ? MYANMAR_ALPHABET.length : indexB;
      if (orderA !== orderB) return orderA - orderB;
      return nameA.localeCompare(nameB, "my", { sensitivity: "base" });
    }

    return nameA.localeCompare(nameB, "en", { sensitivity: "base" });
  });
}
const PREFERRED_PRICE_LIST = "Standard Selling";

type ItemGroupCountRow = Pick<ERPNextItem, "name" | "item_group">;

let itemGroupCountCache: {
  expiresAt: number;
  value: Record<string, number>;
} | null = null;
let itemGroupCountPending: Promise<Record<string, number>> | null = null;

/**
 * Count active Items assigned to each ERPNext Item Group.
 * The result is cached so changing catalog filters does not repeatedly load
 * the complete Item Group mapping.
 */
async function getItemGroupProductCounts(
  erpnext: ERPNextClient,
): Promise<Record<string, number>> {
  if (itemGroupCountCache && itemGroupCountCache.expiresAt > Date.now()) {
    return itemGroupCountCache.value;
  }
  if (itemGroupCountPending) return itemGroupCountPending;

  itemGroupCountPending = (async () => {
    const rows = await erpnext.listDocuments<ItemGroupCountRow>("Item", {
      fields: ["name", "item_group"],
      filters: [["disabled", "=", 0]],
      limitPageLength: MAX_LIST_IDS,
    });

    const counts: Record<string, number> = {};
    for (const row of rows) {
      if (!row.item_group) continue;
      counts[row.item_group] = (counts[row.item_group] ?? 0) + 1;
    }

    itemGroupCountCache = {
      value: counts,
      expiresAt: Date.now() + 5 * 60 * 1000,
    };
    return counts;
  })().finally(() => {
    itemGroupCountPending = null;
  });

  return itemGroupCountPending;
}

const ITEM_FIELDS = [
  "name",
  "item_name",
  "custom_item_name_my",
  "item_group",
  "description",
  "custom_description_my",
  "image",
  "disabled",
  "country_of_origin",
];

// These are ERPNext Custom Fields. Keep the base ERPNext Item type intact
// while describing the additional fields returned by the Item doctype.
interface ERPNextItemWithMyanmar extends ERPNextItem {
  custom_item_name_my?: string | null;
  custom_description_my?: string | null;
}

// ERPNext Item Group Custom Field confirmed from the user's screenshot.
interface ERPNextItemGroupWithMyanmar extends ERPNextItemGroup {
  custom_item_group_name_my?: string | null;
}

interface ERPNextItemSpecDoc extends ERPNextDocType {
  name: string;
  item_code: string;
  attribute_name: string;
  attribute_value: string;
}

function stripHtml(html: string): string {
  return html
    .replace(/<[^>]*>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function formatImageUrl(imagePath?: string | null): string | null {
  if (!imagePath) return null;
  if (imagePath.startsWith("http://") || imagePath.startsWith("https://")) {
    return imagePath;
  }

  const baseUrl = (process.env.ERPNEXT_BASE_URL || "").replace(/\/$/, "");
  const cleanPath = imagePath.startsWith("/") ? imagePath : `/${imagePath}`;
  return `${baseUrl}${cleanPath}`;
}

function sortToOrderBy(
  sort: NonNullable<CatalogSearchParams["sort"]>,
): string | undefined {
  switch (sort) {
    case "newest":
      return "creation desc";
    case "price_asc":
    case "price_desc":
      return undefined;
    case "name":
    default:
      return "item_name asc";
  }
}

function mapGroupToCategory(group: ERPNextItemGroupWithMyanmar): Category {
  const now = new Date().toISOString();
  const englishName = group.item_group_name?.trim() || group.name;
  const myanmarName = group.custom_item_group_name_my?.trim() || englishName;

  return {
    id: group.name,
    erpnext_id: group.name,
    name_en: englishName,
    name_my: myanmarName,
    description_en: null,
    description_my: null,
    enabled: true,
    image_url: null,
    created_at: now,
    updated_at: now,
    synced_at: null,
  };
}

function mapItemToProduct(
  item: ERPNextItemWithMyanmar,
  stock: number,
  price: number,
  customSpecs: Record<string, string> = {},
): Product {
  const now = new Date().toISOString();
  // OEM identifiers are searchable internally but are never exposed publicly.
  const specifications: Record<string, string> = Object.fromEntries(
    Object.entries(customSpecs).filter(([key]) => {
      const normalizedKey = key
        .replace(/[._-]/g, " ")
        .replace(/\s+/g, " ")
        .trim()
        .toLowerCase();

      const isOemNumber =
        normalizedKey === "oem no" || normalizedKey === "oem number";

      // Keep this internal/cost field hidden for every Item Group.
      if (normalizedKey === "capital expense (yuan)") return false;

      // Never expose OEM identifiers on public product details.
      return !isOemNumber;
    }),
  );

  if (item.country_of_origin) {
    specifications.purchase_country = item.country_of_origin;
  }

  return {
    id: item.name,
    erpnext_id: item.name,
    category_id: item.item_group,
    sku: item.name,
    name_en: item.item_name,
    name_my: item.custom_item_name_my?.trim() || item.item_name,
    description_en: item.description ? stripHtml(item.description) : null,
    description_my: item.custom_description_my?.trim()
      ? stripHtml(item.custom_description_my)
      : item.description
        ? stripHtml(item.description)
        : null,
    specifications:
      Object.keys(specifications).length > 0 ? specifications : null,
    price_mmk: price,
    stock_quantity: stock,
    enabled: item.disabled !== 1,
    image_url: formatImageUrl(item.image),
    created_at: now,
    updated_at: now,
    synced_at: null,
  };
}

type ItemFilter = [string, string, ERPNextFilterValue];

function baseItemFilters(
  categoryId?: string,
  categoryIds?: string[],
  excludeCategoryIds?: string[],
): ItemFilter[] {
  const filters: ItemFilter[] = [["disabled", "=", 0]];

  if (categoryIds && categoryIds.length > 0) {
    filters.push(["item_group", "in", categoryIds]);
  } else if (categoryId) {
    filters.push(["item_group", "=", categoryId]);
  }

  if (excludeCategoryIds && excludeCategoryIds.length > 0) {
    filters.push(["item_group", "not in", excludeCategoryIds]);
  }

  return filters;
}

function itemNameSearchFilters(search?: string): ItemFilter[] | undefined {
  const value = search?.trim();
  if (!value) return undefined;

  const like = `%${value}%`;
  return [
    ["item_name", "like", like],
    ["custom_item_name_my", "like", like],
    ["name", "like", like],
  ];
}

/** Sum Bin.actual_qty per item code. Missing rows mean zero stock. */
async function fetchStockMap(
  erpnext: ERPNextClient,
  itemCodes: string[],
): Promise<Map<string, number>> {
  const stock = new Map<string, number>();
  if (itemCodes.length === 0) return stock;

  const chunks: string[][] = [];
  for (let i = 0; i < itemCodes.length; i += CHUNK_SIZE) {
    chunks.push(itemCodes.slice(i, i + CHUNK_SIZE));
  }

  const pages = await Promise.all(
    chunks.map((codes) =>
      erpnext.listDocuments<ERPNextBin>("Bin", {
        fields: ["item_code", "actual_qty"],
        filters: [["item_code", "in", codes]],
        limitPageLength: MAX_LIST_IDS,
      }),
    ),
  );

  for (const bins of pages) {
    for (const bin of bins) {
      stock.set(
        bin.item_code,
        (stock.get(bin.item_code) ?? 0) + (bin.actual_qty ?? 0),
      );
    }
  }

  return stock;
}

function isBetterPriceMatch(
  candidate: ERPNextItemPrice,
  current: ERPNextItemPrice,
): boolean {
  const candidatePreferred = candidate.price_list === PREFERRED_PRICE_LIST;
  const currentPreferred = current.price_list === PREFERRED_PRICE_LIST;

  if (candidatePreferred !== currentPreferred) return candidatePreferred;
  return (candidate.modified ?? "") > (current.modified ?? "");
}

/** Resolve one selling price per item code from Item Price. */
async function fetchPriceMap(
  erpnext: ERPNextClient,
  itemCodes: string[],
): Promise<Map<string, number>> {
  const prices = new Map<string, ERPNextItemPrice>();
  if (itemCodes.length === 0) return new Map();

  const chunks: string[][] = [];
  for (let i = 0; i < itemCodes.length; i += CHUNK_SIZE) {
    chunks.push(itemCodes.slice(i, i + CHUNK_SIZE));
  }

  const pages = await Promise.all(
    chunks.map((codes) =>
      erpnext.listDocuments<ERPNextItemPrice>("Item Price", {
        fields: ["item_code", "price_list", "price_list_rate", "modified"],
        filters: [
          ["item_code", "in", codes],
          ["selling", "=", 1],
        ],
        limitPageLength: MAX_LIST_IDS,
      }),
    ),
  );

  for (const rows of pages) {
    for (const row of rows) {
      const existing = prices.get(row.item_code);
      if (!existing || isBetterPriceMatch(row, existing)) {
        prices.set(row.item_code, row);
      }
    }
  }

  const result = new Map<string, number>();
  for (const [code, row] of prices) {
    result.set(code, row.price_list_rate ?? 0);
  }

  return result;
}

/** Fetch all Item Specification rows for one Item. */
async function fetchItemSpecifications(
  erpnext: ERPNextClient,
  itemCode: string,
): Promise<Record<string, string>> {
  try {
    const specs = await erpnext.listDocuments<ERPNextItemSpecDoc>(
      "Item Specification",
      {
        fields: ["name", "item_code", "attribute_name", "attribute_value"],
        filters: [["item_code", "=", itemCode]],
        limitPageLength: 100,
      },
    );

    const result: Record<string, string> = {};

    for (const spec of specs) {
      const name = spec.attribute_name?.trim();
      const value = spec.attribute_value?.trim();

      if (name && value) {
        result[name] = value;
      }
    }

    return result;
  } catch (error) {
    // Specification data should not break the whole product page.
    console.error(`Failed to fetch Item Specification for ${itemCode}:`, error);
    return {};
  }
}

/**
 * Search Item Specification by attribute value/name.
 * This allows website search to find OEM No., Car Name, etc.,
 * even when the search text is not part of the ERPNext Item name/code.
 */
async function searchItemSpecificationCodes(
  erpnext: ERPNextClient,
  search?: string,
): Promise<string[]> {
  const value = search?.trim();
  if (!value) return [];

  const like = `%${value}%`;

  try {
    const specs = await erpnext.listDocuments<ERPNextItemSpecDoc>(
      "Item Specification",
      {
        fields: ["item_code", "attribute_name", "attribute_value"],
        orFilters: [
          ["attribute_name", "like", like],
          ["attribute_value", "like", like],
        ],
        limitPageLength: MAX_LIST_IDS,
      },
    );

    return [
      ...new Set(
        specs
          .map((spec) => spec.item_code?.trim())
          .filter((code): code is string => Boolean(code)),
      ),
    ];
  } catch (error) {
    console.error("Failed to search Item Specification:", error);
    return [];
  }
}

const SPEC_FILTERS = {
  brand: ["Brand"],
  carBrand: ["Car Brand"],
  carName: ["Car Name"],
  model: ["Model"],
  year: ["year", "Year", "model year", "Model Year"],
  engine: [
    "engine",
    "Engine",
    "engine type",
    "Engine Type",
    "engine model",
    "Engine Model",
  ],
  position: ["position", "Position", "side", "Side", "location", "Location"],
  origin: [
    "origin",
    "Origin",
    "country of origin",
    "Country of Origin",
    "purchase country",
    "Purchase Country",
  ],
  size: ["Size"],
} as const;

type SpecFilterKey = keyof typeof SPEC_FILTERS;

async function searchCodesBySpecification(
  erpnext: ERPNextClient,
  attributeNames: readonly string[],
  value: string,
): Promise<string[]> {
  const trimmed = value.trim();
  if (!trimmed) return [];
  const rows = await erpnext.listDocuments<ERPNextItemSpecDoc>(
    "Item Specification",
    {
      fields: ["item_code", "attribute_name", "attribute_value"],
      filters: [
        ["attribute_name", "in", [...attributeNames]],
        ["attribute_value", "=", trimmed],
      ],
      limitPageLength: MAX_LIST_IDS,
    },
  );
  return [...new Set(rows.map((row) => row.item_code).filter(Boolean))];
}

async function filterCodesBySpecifications(
  erpnext: ERPNextClient,
  filters: Partial<Record<SpecFilterKey, string | undefined>>,
): Promise<string[] | null> {
  const active = (
    Object.entries(filters) as [SpecFilterKey, string | undefined][]
  ).filter(([, value]) => Boolean(value?.trim()));
  if (active.length === 0) return null;

  const resultSets = await Promise.all(
    active.map(async ([key, value]) => {
      const specCodes = await searchCodesBySpecification(
        erpnext,
        SPEC_FILTERS[key],
        value!,
      );
      if (key !== "origin") return specCodes;

      // ERPNext also stores origin directly on Item.country_of_origin.
      const originItems = await erpnext.listDocuments<
        Pick<ERPNextItem, "name">
      >("Item", {
        fields: ["name"],
        filters: [
          ["disabled", "=", 0],
          ["country_of_origin", "like", `%${value!.trim()}%`],
        ],
        limitPageLength: MAX_LIST_IDS,
      });
      return [
        ...new Set([...specCodes, ...originItems.map((item) => item.name)]),
      ];
    }),
  );
  if (resultSets.length === 1) return resultSets[0];

  let intersection = new Set(resultSets[0] ?? []);
  for (const codes of resultSets.slice(1)) {
    const next = new Set(codes);
    intersection = new Set([...intersection].filter((code) => next.has(code)));
    if (intersection.size === 0) break;
  }
  return [...intersection];
}

/**
 * Load vehicle filter values and category-aware Size options.
 * Size values are scoped to enabled Items matching the selected category/group.
 */
type CatalogFilterOptionValues = {
  carBrands: string[];
  carNames: string[];
  carModels: string[];
  sizes: string[];
  brands: string[];
  engines: string[];
};

const catalogFilterOptionsCache = new Map<
  string,
  { expiresAt: number; value: CatalogFilterOptionValues }
>();

const catalogFilterOptionsPending = new Map<
  string,
  Promise<CatalogFilterOptionValues>
>();

function sortedSpecValues(
  rows: Array<{ attribute_value?: string | null }>,
): string[] {
  return [
    ...new Set(
      rows
        .map((row) => row.attribute_value?.trim())
        .filter((value): value is string => Boolean(value)),
    ),
  ].sort((a, b) => a.localeCompare(b, undefined, { sensitivity: "base" }));
}

async function getSizeValuesForCatalogScope(
  erpnext: ERPNextClient,
  categoryId?: string,
  categoryGroup?: "engine" | "brakes" | "suspension" | "other",
): Promise<string[]> {
  let categoryIds: string[] | undefined;
  let excludeCategoryIds: string[] | undefined;

  if (categoryGroup) {
    const groups = await erpnext.listDocuments<ERPNextItemGroupWithMyanmar>(
      "Item Group",
      {
        fields: [
          "name",
          "item_group_name",
          "custom_item_group_name_my",
          "parent_item_group",
        ],
        orderBy: "item_group_name asc",
        limitPageLength: MAX_LIST_IDS,
      },
    );

    if (categoryGroup === "other") {
      const mappedNames = Object.values(ITEM_GROUP_CATEGORY_MAP).flat();

      excludeCategoryIds = groups
        .filter(
          (group) =>
            mappedNames.includes(group.item_group_name as never) ||
            mappedNames.includes(group.name as never),
        )
        .map((group) => group.name);
    } else {
      const allowedNames = ITEM_GROUP_CATEGORY_MAP[categoryGroup];

      categoryIds = groups
        .filter(
          (group) =>
            allowedNames.includes(group.item_group_name as never) ||
            allowedNames.includes(group.name as never),
        )
        .map((group) => group.name);
    }
  }

  if (
    categoryGroup &&
    categoryGroup !== "other" &&
    (!categoryIds || categoryIds.length === 0)
  ) {
    return [];
  }

  const items = await erpnext.listDocuments<ERPNextItem>("Item", {
    fields: ["name", "item_group"],
    filters: baseItemFilters(
      categoryId,
      categoryIds,
      excludeCategoryIds,
    ),
    limitPageLength: MAX_LIST_IDS,
  });

  const itemCodes = [...new Set(items.map((item) => item.name).filter(Boolean))];

  if (itemCodes.length === 0) return [];

  const sizeRows = await Promise.all(
    Array.from(
      { length: Math.ceil(itemCodes.length / SPEC_SEARCH_CHUNK_SIZE) },
      (_, index) => {
        const chunk = itemCodes.slice(
          index * SPEC_SEARCH_CHUNK_SIZE,
          (index + 1) * SPEC_SEARCH_CHUNK_SIZE,
        );

        return erpnext.listDocuments<ERPNextItemSpecDoc>(
          "Item Specification",
          {
            fields: ["attribute_value"],
            filters: [
              ["attribute_name", "in", [...SPEC_FILTERS.size]],
              ["item_code", "in", chunk],
            ],
            limitPageLength: MAX_LIST_IDS,
          },
        );
      },
    ),
  );

  return sortedSpecValues(sizeRows.flat());
}

export async function getCatalogFilterOptions(
  categoryId?: string,
  categoryGroup?: "engine" | "brakes" | "suspension" | "other",
): Promise<CatalogFilterOptionValues> {
  const cacheKey = JSON.stringify([
    categoryId ?? "",
    categoryGroup ?? "",
  ]);

  const cached = catalogFilterOptionsCache.get(cacheKey);

  if (cached && cached.expiresAt > Date.now()) {
    return cached.value;
  }

  const pending = catalogFilterOptionsPending.get(cacheKey);
  if (pending) return pending;

  const request = (async () => {
    const erpnext = createERPNextClient();

    const [carBrandRows, carNameRows, carModelRows, sizes] =
      await Promise.all([
        erpnext.listDocuments<ERPNextItemSpecDoc>("Item Specification", {
          fields: ["attribute_value"],
          filters: [["attribute_name", "in", [...SPEC_FILTERS.carBrand]]],
          limitPageLength: MAX_LIST_IDS,
        }),
        erpnext.listDocuments<ERPNextItemSpecDoc>("Item Specification", {
          fields: ["attribute_value"],
          filters: [["attribute_name", "in", [...SPEC_FILTERS.carName]]],
          limitPageLength: MAX_LIST_IDS,
        }),
        erpnext.listDocuments<ERPNextItemSpecDoc>("Item Specification", {
          fields: ["attribute_value"],
          filters: [["attribute_name", "in", [...SPEC_FILTERS.model]]],
          limitPageLength: MAX_LIST_IDS,
        }),
        getSizeValuesForCatalogScope(erpnext, categoryId, categoryGroup),
      ]);

    const result: CatalogFilterOptionValues = {
      carBrands: sortedSpecValues(carBrandRows),
      carNames: sortedSpecValues(carNameRows),
      carModels: sortedSpecValues(carModelRows),
      sizes,
      brands: [],
      engines: [],
    };

    catalogFilterOptionsCache.set(cacheKey, {
      value: result,
      expiresAt: Date.now() + 10 * 60 * 1000,
    });

    return result;
  })().finally(() => {
    catalogFilterOptionsPending.delete(cacheKey);
  });

  catalogFilterOptionsPending.set(cacheKey, request);

  return request;
}
function matchesStock(
  quantity: number,
  stock: NonNullable<CatalogSearchParams["stock"]>,
): boolean {
  if (stock === "in_stock") return quantity > 10;
  if (stock === "low_stock") return quantity >= 1 && quantity <= 10;
  return quantity <= 0;
}

export async function searchProducts(
  params: CatalogSearchParams & { size?: string } = {},
): Promise<CatalogResult> {
  const {
    categoryId,
    categoryIds,
    excludeCategoryIds,
    categoryGroup,
    search,
    stock,
    sort = "name",
    page = 1,
    pageSize = 12,
    brand,
    carBrand,
    carName,
    model,
    year,
    engine,
    position,
    origin,
    size,
    locale = "en",
  } = params;

  const erpnext = createERPNextClient();
  const nameSearch = itemNameSearchFilters(search);

  // Load Item Groups first so a website group can be resolved to actual
  // ERPNext Item Group IDs/names without relying on invented IDs.
  const [groups, itemGroupProductCounts] = await Promise.all([
    erpnext.listDocuments<ERPNextItemGroupWithMyanmar>("Item Group", {
      fields: [
        "name",
        "item_group_name",
        "custom_item_group_name_my",
        "parent_item_group",
      ],
      orderBy: "item_group_name asc",
      limitPageLength: MAX_LIST_IDS,
    }),
    getItemGroupProductCounts(erpnext),
  ]);

  const allProductCount = Object.values(itemGroupProductCounts).reduce(
    (sum, count) => sum + count,
    0,
  );
  // Hide brand / top-level grouping entries from the website category list only.
  // Keep the full `groups` array below for Engine / Brakes / Suspension / Other
  // product filtering, so products in hidden groups remain searchable.
  const hiddenItemGroupNames = new Set<string>(HIDDEN_ITEM_GROUP_NAMES);
  const categories = groups
    .filter(
      (group) =>
        !hiddenItemGroupNames.has(group.name) &&
        !hiddenItemGroupNames.has(group.item_group_name),
    )
    .map((group) => ({
      ...mapGroupToCategory(group),
      product_count: itemGroupProductCounts[group.name] ?? 0,
    }));
  const sortedCategories = sortCategoriesByLocale(categories, locale);

  let resolvedCategoryIds = categoryIds;
  let resolvedExcludeCategoryIds = excludeCategoryIds;
  if (categoryGroup && categoryGroup !== "other") {
    const allowedNames = ITEM_GROUP_CATEGORY_MAP[
      categoryGroup
    ] as readonly string[];
    resolvedCategoryIds = groups
      .filter(
        (group) =>
          allowedNames.includes(group.item_group_name) ||
          allowedNames.includes(group.name),
      )
      .map((group) => group.name);
  } else if (categoryGroup === "other") {
    const mappedNames = Object.values(
      ITEM_GROUP_CATEGORY_MAP,
    ).flat() as string[];
    resolvedExcludeCategoryIds = groups
      .filter(
        (group) =>
          mappedNames.includes(group.item_group_name) ||
          mappedNames.includes(group.name),
      )
      .map((group) => group.name);
  }

  const baseFilters = baseItemFilters(
    categoryId,
    resolvedCategoryIds,
    resolvedExcludeCategoryIds,
  );

  // Search Item and Item Specification together so OEM No. / Car Name
  // searches work as well as normal Item Name / Item Code searches.
  // Match the search text against Item Group names in both languages too.
  // This lets a customer search for a category (e.g. its Myanmar name) and
  // receive products assigned to that Item Group.
  const searchValue = search?.trim().toLocaleLowerCase() ?? "";
  const matchingGroupIds = searchValue
    ? groups
        .filter((group) =>
          [
            group.name,
            group.item_group_name,
            group.custom_item_group_name_my,
          ].some((value) =>
            value?.trim().toLocaleLowerCase().includes(searchValue),
          ),
        )
        .map((group) => group.name)
    : [];

  const specificationMatchedCodes = await filterCodesBySpecifications(erpnext, {
    brand,
    carBrand,
    carName,
    model,
    year,
    engine,
    position,
    origin,
    size,
  });
  const hasSpecificationFilters = specificationMatchedCodes !== null;
  const hasTextSearch = Boolean(search?.trim());

  // When the user only selects dropdown filters, start from the matching
  // Item Specification codes instead of downloading every Item code first.
  const [itemNames, groupItems, specItemCodes] = await Promise.all([
    hasSpecificationFilters && !hasTextSearch
      ? Promise.resolve([])
      : erpnext.listDocuments<Pick<ERPNextItem, "name">>("Item", {
          fields: ["name"],
          filters: baseFilters,
          orFilters: nameSearch,
          orderBy: sortToOrderBy(sort),
          limitPageLength: MAX_LIST_IDS,
        }),
    matchingGroupIds.length > 0
      ? erpnext.listDocuments<Pick<ERPNextItem, "name">>("Item", {
          fields: ["name"],
          filters: [...baseFilters, ["item_group", "in", matchingGroupIds]],
          limitPageLength: MAX_LIST_IDS,
        })
      : Promise.resolve([]),
    searchItemSpecificationCodes(erpnext, search),
  ]);

  const itemNameCodes = itemNames.map((item) => item.name);
  const groupItemCodes = groupItems.map((item) => item.name);
  let allNames = [...new Set([...itemNameCodes, ...groupItemCodes])];

  // If the search matched Item Specification, validate those item codes
  // against the same Item filters before adding them to the result set.
  // Keep each `in` filter small to avoid ERPNext/Nginx URL length limits.
  if (specItemCodes.length > 0) {
    const limitedSpecCodes = specItemCodes.slice(0, MAX_LIST_IDS);
    const specCodeChunks: string[][] = [];

    for (let i = 0; i < limitedSpecCodes.length; i += SPEC_SEARCH_CHUNK_SIZE) {
      specCodeChunks.push(
        limitedSpecCodes.slice(i, i + SPEC_SEARCH_CHUNK_SIZE),
      );
    }

    const specMatchedPages = await Promise.all(
      specCodeChunks.map((codes) =>
        erpnext.listDocuments<Pick<ERPNextItem, "name">>("Item", {
          fields: ["name"],
          filters: [...baseFilters, ["name", "in", codes]],
          limitPageLength: codes.length,
        }),
      ),
    );

    const specMatchedItems = specMatchedPages.flat();

    allNames = [
      ...new Set([...allNames, ...specMatchedItems.map((item) => item.name)]),
    ];
  }

  if (specificationMatchedCodes !== null) {
    const limitedFilterCodes = specificationMatchedCodes.slice(0, MAX_LIST_IDS);
    const filterCodeChunks: string[][] = [];

    for (
      let i = 0;
      i < limitedFilterCodes.length;
      i += SPEC_SEARCH_CHUNK_SIZE
    ) {
      filterCodeChunks.push(
        limitedFilterCodes.slice(i, i + SPEC_SEARCH_CHUNK_SIZE),
      );
    }

    const validFilterCodePages = await Promise.all(
      filterCodeChunks.map((codes) =>
        erpnext.listDocuments<Pick<ERPNextItem, "name">>("Item", {
          fields: ["name"],
          filters: [...baseFilters, ["name", "in", codes]],
          limitPageLength: codes.length,
        }),
      ),
    );
    const validFilterCodes = new Set(
      validFilterCodePages.flat().map((item) => item.name),
    );

    allNames = hasTextSearch
      ? allNames.filter((code) => validFilterCodes.has(code))
      : [...validFilterCodes];
  }

  if (allNames.length === 0) {
    return {
      source: "erpnext",
      products: [],
      total: 0,
      categories: sortedCategories,
      allProductCount,
      page,
      pageSize,
    };
  }

  // Avoid downloading stock and price rows for every matching product on
  // ordinary catalog/filter requests. Only fetch all rows when a stock filter
  // or price sort requires them; otherwise load data for the current page only.
  let stockMap = new Map<string, number>();
  let priceMap = new Map<string, number>();

  if (stock) {
    stockMap = await fetchStockMap(erpnext, allNames);
  }
  if (sort === "price_asc" || sort === "price_desc") {
    priceMap = await fetchPriceMap(erpnext, allNames);
  }

  let matchingIds = stock
    ? allNames.filter((name) => matchesStock(stockMap.get(name) ?? 0, stock))
    : allNames;

  if (sort === "price_asc" || sort === "price_desc") {
    const direction = sort === "price_asc" ? 1 : -1;
    matchingIds = [...matchingIds].sort(
      (a, b) => direction * ((priceMap.get(a) ?? 0) - (priceMap.get(b) ?? 0)),
    );
  }

  const total = matchingIds.length;
  const pageIds = matchingIds.slice(
    Math.max(0, (page - 1) * pageSize),
    Math.max(0, page * pageSize),
  );

  const [pageStockMap, pagePriceMap] = await Promise.all([
    stockMap.size > 0
      ? Promise.resolve(stockMap)
      : fetchStockMap(erpnext, pageIds),
    priceMap.size > 0
      ? Promise.resolve(priceMap)
      : fetchPriceMap(erpnext, pageIds),
  ]);
  stockMap = pageStockMap;
  priceMap = pagePriceMap;

  const items =
    pageIds.length > 0
      ? await erpnext.listDocuments<ERPNextItemWithMyanmar>("Item", {
          fields: ITEM_FIELDS,
          // Frappe expects an array for the `in` operator.
          filters: [["name", "in", pageIds]],
          limitPageLength: pageIds.length,
        })
      : [];

  const byId = new Map(items.map((item) => [item.name, item]));

  // Keep the order from matchingIds/pageIds instead of relying on the
  // order returned by ERPNext for the final page query.
  const products = pageIds.flatMap((id) => {
    const item = byId.get(id);
    return item
      ? [mapItemToProduct(item, stockMap.get(id) ?? 0, priceMap.get(id) ?? 0)]
      : [];
  });

  return {
    source: "erpnext",
    products,
    total,
    categories: sortedCategories,
    allProductCount,
    page,
    pageSize,
  };
}

function isNotFoundError(error: unknown): boolean {
  return error instanceof Error && error.message.includes("(404)");
}

/** Single product detail — Item + stock + price + Item Specification. */
export async function getProductDetail(
  slug: string,
): Promise<ProductDetailResult | null> {
  const erpnext = createERPNextClient();

  let item: ERPNextItemWithMyanmar;
  try {
    item = await erpnext.getDocument<ERPNextItemWithMyanmar>("Item", slug);
  } catch (error) {
    if (isNotFoundError(error)) return null;
    throw error;
  }

  if (item.disabled === 1) return null;

  const [group, related, stockMap, priceMap, customSpecs] = await Promise.all([
    erpnext
      .getDocument<ERPNextItemGroup>("Item Group", item.item_group)
      .catch(() => null),
    erpnext
      .listDocuments<ERPNextItemWithMyanmar>("Item", {
        fields: ITEM_FIELDS,
        filters: [
          ["item_group", "=", item.item_group],
          ["disabled", "=", 0],
        ],
        orderBy: "item_name asc",
        limitPageLength: 6,
      })
      .catch(() => []),
    fetchStockMap(erpnext, [item.name]),
    fetchPriceMap(erpnext, [item.name]),
    fetchItemSpecifications(erpnext, item.name),
  ]);

  const relatedIds = related
    .filter((entry) => entry.name !== item.name)
    .slice(0, 4)
    .map((entry) => entry.name);

  const [relatedStock, relatedPrice] = await Promise.all([
    fetchStockMap(erpnext, relatedIds),
    fetchPriceMap(erpnext, relatedIds),
  ]);

  const relatedProducts = relatedIds.flatMap((id) => {
    const entry = related.find((candidate) => candidate.name === id);

    return entry
      ? [
          mapItemToProduct(
            entry,
            relatedStock.get(id) ?? 0,
            relatedPrice.get(id) ?? 0,
          ),
        ]
      : [];
  });

  // IMPORTANT: pass customSpecs into the mapped product and return that
  // exact object. Do not call mapItemToProduct() again after merging specs.
  const product = mapItemToProduct(
    item,
    stockMap.get(item.name) ?? 0,
    priceMap.get(item.name) ?? 0,
    customSpecs,
  );

  return {
    source: "erpnext",
    product,
    category: group ? mapGroupToCategory(group) : null,
    related: relatedProducts,
  };
}
