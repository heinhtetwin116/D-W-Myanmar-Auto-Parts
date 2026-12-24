"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { CarFront, Search, SlidersHorizontal } from "lucide-react";
import { fetchCatalogFilterOptions } from "@/lib/catalog/client";

type VehicleOptions = {
  carBrands: string[];
  carNames: string[];
  sizes: string[];
};

type Props = { locale: string };
type CategoryOption = { id: string; name_en: string; name_my: string };

const COPY = {
  en: {
    eyebrow: "VEHICLE PARTS FINDER",
    title: "Find the Right Parts for Your Vehicle",
    subtitle:
      "Select your vehicle details to find compatible parts in our catalog.",
    brand: "Car Brand",
    name: "Car Name",
    size: "Size",
    category: "Category",
    choose: "Select",
    search: "Find Parts",
    loading: "Loading vehicle options…",
    error: "Vehicle options are temporarily unavailable. Please try again.",
    empty: "No options available",
    hint: "Choose a car brand first, then continue with the vehicle details.",
  },
  my: {
    eyebrow: "ယာဉ်အမျိုးအစားအလိုက် ပစ္စည်းရှာရန်",
    title: "သင့်ကားအတွက် သင့်တော်သော ပစ္စည်းများကို ရှာဖွေပါ",
    subtitle:
      "ကားအချက်အလက်များကို ရွေးချယ်ပြီး သက်ဆိုင်ရာပစ္စည်းများကို ရှာဖွေပါ။",
    brand: "ကားအမှတ်တံဆိပ်",
    name: "ကားအမျိုးအစား",
    size: "အရွယ်အစား",
    category: "အမျိုးအစား",
    choose: "ရွေးချယ်ပါ",
    search: "ပစ္စည်းရှာရန်",
    loading: "ကားအချက်အလက်များ ရယူနေသည်…",
    error: "ကားအချက်အလက်များ ရယူ၍မရသေးပါ။ ထပ်မံကြိုးစားပါ။",
    empty: "ရွေးချယ်စရာ မရှိပါ",
    hint: "ကားအမှတ်တံဆိပ်ကို အရင်ရွေးပြီး ကျန်အချက်အလက်များကို ဆက်ရွေးပါ။",
  },
} as const;

export default function VehicleSearch({ locale }: Props) {
  const router = useRouter();
  const t = locale === "my" ? COPY.my : COPY.en;

  const [options, setOptions] = useState<VehicleOptions>({
    carBrands: [],
    carNames: [],
    sizes: [],
  });
  const [categoryOptions, setCategoryOptions] = useState<CategoryOption[]>([]);
  const [categoryLoading, setCategoryLoading] = useState(true);
  const [category, setCategory] = useState("");
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [carBrand, setCarBrand] = useState("");
  const [carName, setCarName] = useState("");
  const [size, setSize] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    async function loadCategories() {
      try {
        const response = await fetch("/api/products?limit=1", {
          signal: controller.signal,
        });
        if (!response.ok) throw new Error("Unable to load categories");

        const data = (await response.json()) as {
          categories?: CategoryOption[];
        };

        setCategoryOptions(data.categories ?? []);
      } catch {
        if (!controller.signal.aborted) setFailed(true);
      } finally {
        if (!controller.signal.aborted) setCategoryLoading(false);
      }
    }

    void loadCategories();
    return () => controller.abort();
  }, []);

  useEffect(() => {
    let active = true;

    async function loadOptions() {
      setLoading(true);
      setFailed(false);

      try {
        const data = await fetchCatalogFilterOptions(category || undefined);

        if (!active) return;

        setOptions({
          carBrands: data.carBrands ?? [],
          carNames: data.carNames ?? [],
          sizes: data.sizes ?? [],
        });
      } catch {
        if (active) setFailed(true);
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadOptions();

    return () => {
      active = false;
    };
  }, [category]);

  const hasOptions = useMemo(
    () => Object.values(options).some((items) => items.length > 0),
    [options],
  );

  function handleSearch() {
    const params = new URLSearchParams();
    if (category) params.set("category", category);
    if (carBrand) params.set("carBrand", carBrand);
    if (carName) params.set("carName", carName);
    if (size) params.set("size", size);
    params.set("page", "1");
    router.push(`/${locale}/products?${params.toString()}`);
  }

  const fields = [
    {
      key: "carBrand",
      label: t.brand,
      value: carBrand,
      setValue: (value: string) => {
        setCarBrand(value);
        setCarName("");
        setSize("");
      },
      values: options.carBrands,
      disabled: false,
    },
    {
      key: "carName",
      label: t.name,
      value: carName,
      setValue: setCarName,
      values: options.carNames,
      disabled: false,
    },
    {
      key: "size",
      label: t.size,
      value: size,
      setValue: setSize,
      values: options.sizes,
      disabled: false,
    },
  ];

  function clearFilters() {
    setCategory("");
    setCarBrand("");
    setCarName("");
    setSize("");
  }

  return (
    <section className="relative border-b border-border bg-gradient-to-b from-background to-card/70 py-14 md:py-16">
      <div className="mx-auto max-w-7xl px-5 md:px-6">
        <div className="mx-auto mb-8 max-w-3xl text-center">
          <span className="mb-3 inline-flex items-center gap-2 rounded-full border border-accent/20 bg-accent/5 px-3 py-1 text-[11px] font-extrabold tracking-[0.16em] text-accent">
            <CarFront size={14} />
            {t.eyebrow}
          </span>
          <h2 className="text-2xl font-black tracking-tight text-foreground md:text-3xl">
            {t.title}
          </h2>
          <p className="mt-3 text-sm leading-6 text-muted-foreground md:text-base">
            {t.subtitle}
          </p>
        </div>

        <div className="mx-auto max-w-6xl rounded-3xl border border-border bg-background p-5 shadow-[0_18px_55px_-35px_rgba(0,0,0,0.35)] md:p-8">
          <div className="mb-5 flex items-center gap-2 text-sm font-bold text-foreground">
            <SlidersHorizontal size={17} className="text-accent" />
            {t.hint}
          </div>

          {loading || categoryLoading ? (
            <p className="rounded-xl bg-card px-4 py-5 text-center text-sm text-muted-foreground">
              {t.loading}
            </p>
          ) : failed || (!hasOptions && categoryOptions.length === 0) ? (
            <p
              role="status"
              className="rounded-xl border border-red-200 bg-red-50 px-4 py-5 text-center text-sm text-red-700"
            >
              {t.error}
            </p>
          ) : (
            <>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <label className="block min-w-0">
                  <span className="mb-2 block text-xs font-bold text-foreground">
                    {t.category}
                  </span>
                  <select
                    value={category}
                    onChange={(event) => {
                      setCategory(event.target.value);
                      setSize("");
                    }}
                    className="h-12 w-full rounded-xl border border-border bg-card px-3 text-sm text-foreground outline-none transition focus:border-accent focus:ring-2 focus:ring-accent/15"
                  >
                    <option value="">{t.choose}</option>
                    {categoryOptions.map((item) => (
                      <option key={item.id} value={item.id}>
                        {locale === "my" ? item.name_my : item.name_en}
                      </option>
                    ))}
                  </select>
                </label>

                {fields.map((field) => (
                  <label key={field.key} className="block min-w-0">
                    <span className="mb-2 block text-xs font-bold text-foreground">
                      {field.label}
                    </span>
                    <select
                      value={field.value}
                      disabled={field.disabled || field.values.length === 0}
                      onChange={(event) => field.setValue(event.target.value)}
                      className="h-12 w-full rounded-xl border border-border bg-card px-3 text-sm text-foreground outline-none transition focus:border-accent focus:ring-2 focus:ring-accent/15 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <option value="">{t.choose}</option>
                      {field.values.map((value) => (
                        <option key={value} value={value}>
                          {value}
                        </option>
                      ))}
                    </select>
                    {field.key === "size" &&
                      category &&
                      !loading &&
                      options.sizes.length === 0 && (
                        <p className="mt-1.5 text-xs text-gray-500">
                          {locale === "my"
                            ? "ဤအမျိုးအစားအတွက် Size မရှိပါ။"
                            : "No sizes available for this category."}
                        </p>
                      )}
                  </label>
                ))}
              </div>

              <div className="mt-6 flex flex-col items-center justify-between gap-3 border-t border-border pt-5 sm:flex-row">
                <p className="text-xs text-muted-foreground">{t.hint}</p>
                <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
                  <button
                    type="button"
                    onClick={clearFilters}
                    className="inline-flex h-12 w-full items-center justify-center rounded-xl border border-border bg-card px-6 text-sm font-semibold text-foreground transition hover:bg-background sm:w-auto"
                  >
                    {locale === "my" ? "ရှင်းလင်းရန်" : "Clear"}
                  </button>
                  <button
                    type="button"
                    onClick={handleSearch}
                    disabled={!category && !carBrand && !carName && !size}
                    className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-accent px-7 text-sm font-bold text-accent-foreground shadow-md shadow-accent/20 transition hover:brightness-95 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
                  >
                    <Search size={17} />
                    {locale === "my" ? "စစ်ထုတ်ရန်" : "Filter"}
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
