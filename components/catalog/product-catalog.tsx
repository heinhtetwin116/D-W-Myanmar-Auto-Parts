"use client";

import { Suspense, useEffect, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  keepPreviousData,
  useQuery,
  useSuspenseQuery,
} from "@tanstack/react-query";
import { Empty, Input, Menu, Pagination, Select, Tag, Typography } from "antd";
import ProductsBreadcrumb from "@/components/catalog/products-breadcrumb";
import ProductCard from "@/components/catalog/product-card";
import ProductGridSkeleton from "@/components/catalog/product-grid-skeleton";
import {
  catalogQueryKey,
  fetchCatalog,
  fetchCatalogFilterOptions,
} from "@/lib/catalog/client";
import type {
  CatalogFilterOptions,
  CatalogFilters,
  CatalogLabels,
} from "@/types/index.type";
import { toProductCardItem } from "@/lib/catalog/product-card-item";
import { stockBadgeTone } from "@/lib/catalog/stock";

const { Title, Text, Paragraph } = Typography;
const { CheckableTag } = Tag;

interface ProductCatalogProps {
  locale: string;
  labels: CatalogLabels & { vehicleFilters: Record<string, string> };
  pageSize: number;
  title: string;
  subtitle: string;
  homeLabel: string;
  productsLabel: string;
}

function stockBadgeText(quantity: number, labels: CatalogLabels): string {
  if (quantity <= 0) return labels.outOfStock;
  if (quantity <= 10) return labels.lowStock;
  return labels.inStock;
}

export default function ProductCatalog({
  locale,
  labels,
  pageSize,
  title,
  subtitle,
  homeLabel,
  productsLabel,
}: ProductCatalogProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const currentQueryString = searchParams.toString();

  const isMyanmar = locale === "my";
  const vehicleLabels = labels.vehicleFilters;
  const search = searchParams.get("search") ?? "";
  const categoryId = searchParams.get("category") ?? "";
  const rawCategoryGroup = searchParams.get("group") ?? "";
  const categoryGroup: CatalogFilters["categoryGroup"] =
    rawCategoryGroup === "engine" ||
    rawCategoryGroup === "brakes" ||
    rawCategoryGroup === "suspension" ||
    rawCategoryGroup === "other"
      ? rawCategoryGroup
      : undefined;
  const stock = searchParams.get("stock") ?? "";
  const sort = searchParams.get("sort") ?? "";
  const attributeFilters = {
    brand: searchParams.get("brand") ?? "",
    carBrand: searchParams.get("carBrand") ?? "",
    carName: searchParams.get("carName") ?? "",
    year: searchParams.get("year") ?? "",
    engine: searchParams.get("engine") ?? "",
    position: searchParams.get("position") ?? "",
    origin: searchParams.get("origin") ?? "",
    size: searchParams.get("size") ?? "",
  };
  const [draftCarBrand, setDraftCarBrand] = useState(attributeFilters.carBrand);
  const [draftCarName, setDraftCarName] = useState(attributeFilters.carName);
  const [draftSize, setDraftSize] = useState(attributeFilters.size);
  const rawPage = Number.parseInt(searchParams.get("page") ?? "1", 10);
  const page = Number.isFinite(rawPage) && rawPage > 0 ? rawPage : 1;

  // Fetch filter options in the background once, so opening a dropdown does
  // not trigger a loading spinner or a separate request.
  const { data: filterOptions } = useQuery<
    CatalogFilterOptions & {
      carBrands: string[];
      carNames: string[];
      sizes: string[];
    }
  >({
    queryKey: ["catalog-filter-options", categoryId, categoryGroup ?? ""],
    queryFn: () =>
      fetchCatalogFilterOptions(categoryId || undefined, categoryGroup),
    staleTime: 10 * 60 * 1000,
    gcTime: 30 * 60 * 1000,
    refetchOnWindowFocus: false,
  });

  useEffect(() => {
    setDraftSize(attributeFilters.size);

    if (!filterOptions || !attributeFilters.size) return;

    if (filterOptions.sizes.includes(attributeFilters.size)) return;

    const params = new URLSearchParams(currentQueryString);
    params.delete("size");
    params.set("page", "1");

    const nextUrl = params.toString()
      ? `${pathname}?${params.toString()}`
      : pathname;

    router.replace(nextUrl, { scroll: false });
    setDraftSize("");
  }, [
    filterOptions,
    attributeFilters.size,
    currentQueryString,
    pathname,
    router,
  ]);
  const filters: CatalogFilters & { size?: string } = {
    locale: isMyanmar ? "my" : "en",
    search,
    category: categoryId,
    categoryGroup,
    stock,
    sort,
    page,
    pageSize,
    ...attributeFilters,
  };

  const { data: headerData } = useQuery({
    queryKey: catalogQueryKey(filters),
    queryFn: () => fetchCatalog(filters),
    placeholderData: keepPreviousData,
  });

  const categories = headerData?.categories ?? [];
  const total = headerData?.total ?? 0;

  const pushParams = (updates: Record<string, string | undefined>) => {
    const params = new URLSearchParams();
    const hasUpdate = (key: string) =>
      Object.prototype.hasOwnProperty.call(updates, key);
    const merged = {
      search: hasUpdate("search") ? updates.search : search || undefined,
      category: hasUpdate("category")
        ? updates.category
        : categoryId || undefined,
      group: hasUpdate("group") ? updates.group : categoryGroup || undefined,
      stock: hasUpdate("stock") ? updates.stock : stock || undefined,
      sort: hasUpdate("sort") ? updates.sort : sort || undefined,
      brand: hasUpdate("brand")
        ? updates.brand
        : attributeFilters.brand || undefined,
      carBrand: hasUpdate("carBrand")
        ? updates.carBrand
        : attributeFilters.carBrand || undefined,
      carName: hasUpdate("carName")
        ? updates.carName
        : attributeFilters.carName || undefined,
      year: hasUpdate("year")
        ? updates.year
        : attributeFilters.year || undefined,
      engine: hasUpdate("engine")
        ? updates.engine
        : attributeFilters.engine || undefined,
      position: hasUpdate("position")
        ? updates.position
        : attributeFilters.position || undefined,
      origin: hasUpdate("origin")
        ? updates.origin
        : attributeFilters.origin || undefined,
      size: hasUpdate("size")
        ? updates.size
        : attributeFilters.size || undefined,
      page: hasUpdate("page") ? updates.page : undefined,
    };

    if (merged.search) params.set("search", merged.search);
    if (merged.category) params.set("category", merged.category);
    if (merged.group) params.set("group", merged.group);
    if (merged.stock) params.set("stock", merged.stock);
    if (merged.sort) params.set("sort", merged.sort);
    for (const key of [
      "brand",
      "carBrand",
      "carName",
      "year",
      "engine",
      "position",
      "origin",
      "size",
    ] as const) {
      if (merged[key]) params.set(key, merged[key]!);
    }
    if (merged.page && merged.page !== "1") params.set("page", merged.page);
    const query = params.toString();
    router.push(query ? `${pathname}?${query}` : pathname);
  };

  const clearVehicleFilters = () => {
    const params = new URLSearchParams(searchParams.toString());
    params.delete("carBrand");
    params.delete("carName");
    params.delete("size");
    params.delete("page");
    router.replace(
      params.toString() ? `${pathname}?${params.toString()}` : pathname,
      {
        scroll: false,
      },
    );
  };

  return (
    <div className="pb-10">
      <ProductsBreadcrumb
        locale={locale}
        homeLabel={homeLabel}
        trail={[{ label: productsLabel }]}
      />

      <header className="flex flex-col justify-between gap-4 border-b border-gray-200 py-7 sm:flex-row sm:items-end">
        <div>
          <Title level={1} className="!mb-1 !text-3xl sm:!text-4xl">
            {title}
          </Title>
          <Paragraph type="secondary" className="!mb-0">
            {subtitle}
          </Paragraph>
        </div>
        <div className="flex items-baseline gap-2 sm:pb-1">
          <span className="text-2xl font-bold tracking-tight text-red-700">
            {total}
          </span>
          <Text type="secondary">{labels.productsFound}</Text>
        </div>
      </header>

      {/* Simple, independent vehicle filters */}
      <section className="mx-0 mt-6 w-full max-w-none px-0">
        <div className="rounded-xl border border-gray-200 bg-white p-4 sm:p-5">
          <h2 className="mb-4 text-sm font-semibold text-gray-800">
            {vehicleLabels.title ??
              (isMyanmar ? "ကားအလိုက် စစ်ထုတ်ရန်" : "Vehicle filters")}
          </h2>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="min-w-0">
              <label className="mb-1 block text-xs font-medium text-gray-600">
                {vehicleLabels.brand ??
                  (isMyanmar ? "ကားအမှတ်တံဆိပ်" : "Car Brand")}
              </label>
              <Select
                allowClear
                showSearch
                optionFilterProp="label"
                placeholder={
                  vehicleLabels.select_brand ??
                  (isMyanmar ? "Brand ရွေးပါ" : "Select car brand")
                }
                className="w-full"
                size="large"
                value={draftCarBrand || undefined}
                options={(filterOptions?.carBrands ?? []).map((value) => ({
                  value,
                  label: value,
                }))}
                onChange={(value) => setDraftCarBrand(value || "")}
              />
            </div>

            <div className="min-w-0">
              <label className="mb-1 block text-xs font-medium text-gray-600">
                {vehicleLabels.car_name ?? (isMyanmar ? "ကားအမည်" : "Car Name")}
              </label>
              <Select
                allowClear
                showSearch
                optionFilterProp="label"
                placeholder={
                  vehicleLabels.select_car_name ??
                  (isMyanmar ? "ကားအမည်ရွေးပါ" : "Select car name")
                }
                className="w-full"
                size="large"
                value={draftCarName || undefined}
                options={(filterOptions?.carNames ?? []).map((value) => ({
                  value,
                  label: value,
                }))}
                onChange={(value) => setDraftCarName(value || "")}
              />
            </div>

            <div className="min-w-0">
              <label className="mb-1 block text-xs font-medium text-gray-600">
                {vehicleLabels.size ?? (isMyanmar ? "အရွယ်အစား" : "Size")}
              </label>
              <Select
                allowClear
                showSearch
                optionFilterProp="label"
                placeholder={
                  vehicleLabels.select_size ??
                  (isMyanmar ? "Size ရွေးပါ" : "Select size")
                }
                className="w-full"
                size="large"
                value={draftSize || undefined}
                options={(filterOptions?.sizes ?? []).map((value) => ({
                  value,
                  label: value,
                }))}
                onChange={(value) => setDraftSize(value || "")}
              />
            </div>
          </div>

          <div className="mt-4 flex justify-end gap-2 border-t border-gray-100 pt-4">
            <button
              type="button"
              onClick={() => {
                setDraftCarBrand("");
                setDraftCarName("");
                setDraftSize("");
                clearVehicleFilters();
              }}
              className="rounded-lg border border-gray-300 px-5 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-50"
            >
              {vehicleLabels.clear ?? (isMyanmar ? "ရှင်းလင်းရန်" : "Clear")}
            </button>
            <button
              type="button"
              onClick={() =>
                pushParams({
                  carBrand: draftCarBrand || undefined,
                  carName: draftCarName || undefined,
                  size: draftSize || undefined,
                  page: "1",
                })
              }
              className="rounded-lg bg-red-700 px-5 py-2 text-sm font-medium text-white transition hover:bg-red-800"
            >
              {vehicleLabels.apply ?? (isMyanmar ? "စစ်ထုတ်ရန်" : "Filter")}
            </button>
          </div>
        </div>
      </section>

      <div className="flex flex-col gap-8 py-8 lg:flex-row">
        <aside className="w-full shrink-0 lg:sticky lg:top-24 lg:h-fit lg:w-56">
          <div className="space-y-7">
            <div>
              <Title level={4} className="!mb-2 border-b border-gray-200 pb-2">
                {labels.filterByCategories}
              </Title>
              <div className="max-h-[50vh] overflow-y-auto pr-1">
                <Menu
                  mode="inline"
                  selectedKeys={[categoryId || "all"]}
                  onSelect={(info) =>
                    pushParams({
                      category:
                        info.key === "all" ? undefined : String(info.key),
                      group: "",
                      page: "1",
                    })
                  }
                  items={[
                    {
                      key: "all",
                      label: `${labels.allCategories} (${headerData?.allProductCount ?? total})`,
                    },
                    ...categories.map((category) => ({
                      key: category.id,
                      label: `${isMyanmar ? category.name_my : category.name_en} (${category.product_count ?? 0})`,
                    })),
                  ]}
                />
              </div>
            </div>
            <div>
              <Title level={4} className="!mb-2 border-b border-gray-200 pb-2">
                {vehicleLabels.groups ??
                  (isMyanmar ? "ပစ္စည်းအုပ်စု" : "Product groups")}
              </Title>
              <Menu
                mode="inline"
                selectedKeys={[categoryGroup || "group-all"]}
                onSelect={(info) =>
                  pushParams({
                    group: info.key === "group-all" ? "" : String(info.key),
                    category: "",
                    page: "1",
                  })
                }
                items={[
                  {
                    key: "group-all",
                    label:
                      vehicleLabels.all_groups ??
                      (isMyanmar ? "အားလုံး" : "All groups"),
                  },
                  {
                    key: "engine",
                    label:
                      vehicleLabels.engine ??
                      (isMyanmar ? "အင်ဂျင်" : "Engine"),
                  },
                  {
                    key: "brakes",
                    label:
                      vehicleLabels.brakes ?? (isMyanmar ? "ဘရိတ်" : "Brakes"),
                  },
                  {
                    key: "suspension",
                    label:
                      vehicleLabels.suspension ??
                      (isMyanmar ? "ဆိုင်းထိန်းစနစ်" : "Suspension"),
                  },
                  {
                    key: "other",
                    label:
                      vehicleLabels.other ??
                      (isMyanmar ? "အခြားပစ္စည်းများ" : "Other parts"),
                  },
                ]}
              />
            </div>
            <div>
              <Title level={4} className="!mb-2 border-b border-gray-200 pb-2">
                {labels.stockStatus}
              </Title>
              <Menu
                mode="inline"
                selectedKeys={[stock || "all"]}
                onSelect={(info) =>
                  pushParams({
                    stock: info.key === "all" ? undefined : String(info.key),
                    page: "1",
                  })
                }
                items={[
                  { key: "all", label: labels.allStatus },
                  { key: "in_stock", label: labels.inStock },
                  { key: "low_stock", label: labels.lowStock },
                  { key: "out_of_stock", label: labels.outOfStock },
                ]}
              />
            </div>
          </div>
        </aside>

        <section className="min-w-0 flex-1">
          <div className="mb-5">
            <Input.Search
              placeholder={
                isMyanmar
                  ? "ပစ္စည်းအမည်၊ Item Code သို့မဟုတ် OEM No. ဖြင့် ရှာရန်"
                  : "Search by product name, item code or OEM No."
              }
              defaultValue={search}
              key={search}
              allowClear
              size="large"
              onSearch={(value) =>
                pushParams({ search: value || undefined, page: "1" })
              }
            />
          </div>

          <div className="mb-6 flex flex-col items-start justify-between gap-4 border-b border-gray-200 pb-5 sm:flex-row sm:items-center">
            <div className="flex w-full min-w-0 flex-wrap items-center gap-2">
              <Text
                strong
                type="secondary"
                className="shrink-0 text-xs uppercase tracking-wide"
              >
                {labels.popular}:
              </Text>
              {categories.slice(0, 5).map((category) => {
                const label = isMyanmar ? category.name_my : category.name_en;
                const checked = categoryId === category.id;
                return (
                  <CheckableTag
                    key={category.id}
                    checked={checked}
                    onChange={() =>
                      pushParams({
                        category: checked ? undefined : category.id,
                        page: "1",
                      })
                    }
                    className={
                      checked ? "!border-red-700 !bg-red-700 !text-white" : ""
                    }
                  >
                    {label}
                  </CheckableTag>
                );
              })}
            </div>
            <Select
              className="shrink-0"
              value={sort || "name"}
              style={{ width: 160 }}
              onChange={(value) =>
                pushParams({
                  sort: value === "name" ? undefined : value,
                  page: "1",
                })
              }
              options={[
                { value: "name", label: labels.sortName },
                { value: "price_asc", label: labels.sortPriceAsc },
                { value: "price_desc", label: labels.sortPriceDesc },
                { value: "newest", label: labels.sortNewest },
              ]}
            />
          </div>

          <Suspense fallback={<ProductGridSkeleton />}>
            <CatalogResults locale={locale} labels={labels} filters={filters} />
          </Suspense>
        </section>
      </div>
    </div>
  );
}

function CatalogResults({
  locale,
  labels,
  filters,
}: {
  locale: string;
  labels: CatalogLabels;
  filters: CatalogFilters & { size?: string };
}) {
  const router = useRouter();
  const pathname = usePathname();
  const { data } = useSuspenseQuery({
    queryKey: catalogQueryKey(filters),
    queryFn: () => fetchCatalog(filters),
    staleTime: 30 * 1000,
    gcTime: 5 * 60 * 1000,
  });
  const { products, total } = data;

  if (products.length === 0) {
    return <Empty description={labels.noResults} className="py-16" />;
  }

  return (
    <>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {products.map((product) => (
          <ProductCard
            key={product.id}
            product={toProductCardItem(product, locale, labels.currency)}
            badge={{
              text: stockBadgeText(product.stock_quantity, labels),
              tone: stockBadgeTone(product.stock_quantity),
            }}
            detailsHref={`/${locale}/products/${product.id}`}
            detailsLabel={labels.viewDetails}
          />
        ))}
      </div>

      {total > filters.pageSize && (
        <div className="mt-8 flex justify-center">
          <Pagination
            current={filters.page}
            pageSize={filters.pageSize}
            total={total}
            showSizeChanger={false}
            onChange={(nextPage) => {
              const params = new URLSearchParams();
              if (filters.search) params.set("search", filters.search);
              if (filters.category) params.set("category", filters.category);
              if (filters.categoryGroup)
                params.set("group", filters.categoryGroup);
              if (filters.stock) params.set("stock", filters.stock);
              if (filters.sort) params.set("sort", filters.sort);
              for (const key of [
                "brand",
                "carBrand",
                "carName",
                "year",
                "engine",
                "position",
                "origin",
                "size",
              ] as const) {
                if (filters[key]) params.set(key, filters[key]!);
              }
              if (nextPage !== 1) params.set("page", String(nextPage));
              const query = params.toString();
              router.push(query ? `${pathname}?${query}` : pathname);
            }}
          />
        </div>
      )}
    </>
  );
}
