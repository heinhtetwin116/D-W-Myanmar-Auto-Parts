import { NextResponse } from "next/server";
import {
  getCatalogFilterOptions,
  searchProducts,
} from "@/lib/catalog/search-products";
import type {
  CatalogResult,
  CatalogSearchParams,
  ProductSort,
  StockFilter,
} from "@/types/index.type";
import { CATALOG_PAGE_SIZE, CATALOG_PAGE_SIZE_MAX } from "@/lib/constants";

export const revalidate = 60;

const STOCK_VALUES: StockFilter[] = ["in_stock", "low_stock", "out_of_stock"];
const SORT_VALUES: ProductSort[] = [
  "name",
  "price_asc",
  "price_desc",
  "newest",
];

function parseParams(
  searchParams: URLSearchParams,
): CatalogSearchParams & { size?: string } {
  const categoryId = searchParams.get("category") ?? undefined;
  const rawCategoryGroup = searchParams.get("group") ?? "";
  const categoryGroups = ["engine", "brakes", "suspension", "other"] as const;
  const categoryGroup = categoryGroups.includes(
    rawCategoryGroup as (typeof categoryGroups)[number],
  )
    ? (rawCategoryGroup as (typeof categoryGroups)[number])
    : undefined;
  const search = searchParams.get("search") ?? undefined;
  const rawStock = searchParams.get("stock") ?? "";
  const stock = STOCK_VALUES.includes(rawStock as StockFilter)
    ? (rawStock as StockFilter)
    : undefined;
  const rawSort = searchParams.get("sort") ?? "";
  const sort = SORT_VALUES.includes(rawSort as ProductSort)
    ? (rawSort as ProductSort)
    : undefined;

  const rawPage = Number.parseInt(searchParams.get("page") ?? "1", 10);
  const page = Number.isFinite(rawPage) && rawPage > 0 ? rawPage : 1;
  const rawLimit = Number.parseInt(
    searchParams.get("limit") ?? String(CATALOG_PAGE_SIZE),
    10,
  );
  const pageSize =
    Number.isFinite(rawLimit) &&
    rawLimit > 0 &&
    rawLimit <= CATALOG_PAGE_SIZE_MAX
      ? rawLimit
      : CATALOG_PAGE_SIZE;

  return {
    categoryId,
    categoryGroup,
    search,
    stock,
    sort,
    page,
    pageSize,
    brand: searchParams.get("brand") ?? undefined,
    carBrand: searchParams.get("carBrand") ?? undefined,
    carName: searchParams.get("carName") ?? undefined,
    model: searchParams.get("model") ?? undefined,
    year: searchParams.get("year") ?? undefined,
    engine: searchParams.get("engine") ?? undefined,
    position: searchParams.get("position") ?? undefined,
    origin: searchParams.get("origin") ?? undefined,
    size: searchParams.get("size") ?? undefined,
  };
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  try {
    if (searchParams.get("facets") === "1") {
      const { categoryId, categoryGroup } = parseParams(searchParams);
      const options = await getCatalogFilterOptions(
        categoryId,
        categoryGroup,
      );
      return NextResponse.json(options);
    }

    const result = await searchProducts(parseParams(searchParams));
    return NextResponse.json(result satisfies CatalogResult);
  } catch (error) {
    console.error("Catalog API failed:", error);
    const message =
      error instanceof Error ? error.message : "Catalog unavailable";
    return NextResponse.json({ error: message }, { status: 503 });
  }
}
