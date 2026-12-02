"use client";

import { useMemo, useState } from "react";
import ProductCard from "@/components/catalog/product-card";
import type { ProductCardProps } from "@/types/index.type";

type HomeProductCard = ProductCardProps & { categoryId: string };
type CategoryKey = "all" | "engine" | "brakes" | "suspension" | "other";

const TABS: { key: CategoryKey; label: string }[] = [
  { key: "all", label: "All" },
  { key: "engine", label: "Engine" },
  { key: "brakes", label: "Brakes" },
  { key: "suspension", label: "Suspension" },
  { key: "other", label: "Other Parts" },
];

export default function HomepageProductSections({
  featuredProducts,
  categoryProducts,
  latestProducts,
}: {
  featuredProducts: HomeProductCard[];
  categoryProducts: Record<Exclude<CategoryKey, "all">, HomeProductCard[]>;
  latestProducts: HomeProductCard[];
}) {
  const [activeCategory, setActiveCategory] = useState<CategoryKey>("all");
  const visibleProducts = useMemo(
    () =>
      activeCategory === "all"
        ? featuredProducts
        : categoryProducts[activeCategory],
    [activeCategory, categoryProducts, featuredProducts],
  );

  return (
    <>
      <section className="max-w-7xl mx-auto px-6 py-16 w-full">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-8 border-b border-border pb-4 gap-4">
          <h2 className="text-2xl font-bold text-foreground">
            Featured Products
          </h2>
          <div
            className="flex flex-wrap gap-2 text-sm font-medium"
            role="group"
            aria-label="Filter featured products"
          >
            {TABS.map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveCategory(tab.key)}
                aria-pressed={activeCategory === tab.key}
                className={
                  activeCategory === tab.key
                    ? "text-foreground bg-card px-4 py-1.5 rounded shadow-default border border-border"
                    : "text-muted-foreground hover:text-foreground px-4 py-1.5 rounded border border-transparent"
                }
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {visibleProducts.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {visibleProducts.map((card) => (
              <ProductCard key={card.product.id} {...card} />
            ))}
          </div>
        ) : (
          <p className="py-10 text-center text-sm text-muted-foreground">
            No products in this category yet.
          </p>
        )}
      </section>

      <section className="py-16 border-t border-border w-full">
        <div className="max-w-7xl mx-auto px-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-8 border-b border-border pb-4 gap-4">
            <h2 className="text-2xl font-bold text-foreground">
              Latest Products
            </h2>
            <div className="flex flex-wrap gap-4 text-sm font-medium">
              <span className="text-foreground bg-background px-4 py-1.5 rounded shadow-default border border-border">
                New Arrivals
              </span>
              <button
                type="button"
                disabled
                aria-disabled="true"
                title="Available after sales invoices are entered"
                className="text-muted-foreground/50 cursor-not-allowed"
              >
                Best Sellers (Coming Soon)
              </button>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {latestProducts.map((card) => (
              <ProductCard key={card.product.id} {...card} />
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
