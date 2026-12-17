/**
 * Client-side catalog API layer for TanStack Query.
 */
import type {
  CatalogFilterOptions,
  CatalogFilters,
  CatalogResult,
} from "@/types/index.type";

export function catalogQueryKey(filters: CatalogFilters & { size?: string }) {
  return [
    "products",
    {
      search: filters.search,
      category: filters.category,
      categoryGroup: filters.categoryGroup,
      stock: filters.stock,
      sort: filters.sort,
      page: filters.page,
      pageSize: filters.pageSize,
      brand: filters.brand,
      carBrand: filters.carBrand,
      carName: filters.carName,
      model: filters.model,
      year: filters.year,
      engine: filters.engine,
      position: filters.position,
      origin: filters.origin,
      size: filters.size,
    },
  ] as const;
}

export function catalogSearchParams(
  filters: CatalogFilters & { size?: string },
): URLSearchParams {
  const params = new URLSearchParams();
  if (filters.search) params.set("search", filters.search);
  if (filters.category) params.set("category", filters.category);
  if (filters.categoryGroup) params.set("group", filters.categoryGroup);
  if (filters.stock) params.set("stock", filters.stock);
  if (filters.sort) params.set("sort", filters.sort);

  for (const key of [
    "brand",
    "carBrand",
    "carName",
    "model",
    "year",
    "engine",
    "position",
    "origin",
    "size",
  ] as const) {
    if (filters[key]) params.set(key, filters[key]!);
  }

  params.set("page", String(filters.page));
  params.set("limit", String(filters.pageSize));
  return params;
}

export async function fetchCatalog(
  filters: CatalogFilters & { size?: string },
): Promise<CatalogResult> {
  const path = `/api/products?${catalogSearchParams(filters).toString()}`;
  const baseUrl =
    (process.env.NEXT_PUBLIC_APP_URL || "").trim() || "http://localhost:3000";
  const url =
    typeof window === "undefined" ? new URL(path, baseUrl).toString() : path;
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Catalog request failed: ${response.status}`);
  }
  return response.json() as Promise<CatalogResult>;
}

/**
 * Fetch the available filter dropdown values from the catalog API.
 * The API returns ERPNext-backed facet values when called with facets=1.
 */
export async function fetchCatalogFilterOptions(
  category?: string,
  categoryGroup?: CatalogFilters["categoryGroup"],
): Promise<
  CatalogFilterOptions & { carModels: string[]; sizes: string[] }
> {
  const params = new URLSearchParams({ facets: "1" });

  if (category) params.set("category", category);
  if (categoryGroup) params.set("group", categoryGroup);
  const path = `/api/products?${params.toString()}`;
  const baseUrl =
    (process.env.NEXT_PUBLIC_APP_URL || "").trim() || "http://localhost:3000";
  const url =
    typeof window === "undefined" ? new URL(path, baseUrl).toString() : path;
  const response = await fetch(url);

  if (!response.ok) {
    throw new Error(
      `Catalog filter options request failed: ${response.status}`,
    );
  }

  return response.json() as Promise<
    CatalogFilterOptions & { carModels: string[]; sizes: string[] }
  >;
}
