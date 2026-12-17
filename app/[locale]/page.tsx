import { Truck, Tag, PhoneCall, ShieldCheck } from "lucide-react";
import { getMessages } from "next-intl/server";
import HomepageProductSections from "@/components/marketing/homepage-product-sections";
import Hero from "@/components/marketing/hero";
import VehicleSearch from "@/components/marketing/vehicle-search";
import FAQ from "@/components/marketing/faq";
import Testimonials from "@/components/marketing/testimonials";
import { searchProducts } from "@/lib/catalog/search-products";
import { toProductCardItem } from "@/lib/catalog/product-card-item";
import { getStockStatus, stockBadgeTone } from "@/lib/catalog/stock";
import { parseLocale } from "@/lib/i18n";
import type { HomePageProps, Product } from "@/types/index.type";

export const revalidate = 60;

const HOME_SECTION_SIZE = 8;

export default async function HomePage({ params }: HomePageProps) {
  const { locale: rawLocale } = await params;
  const locale = parseLocale(rawLocale);
  const messages = await getMessages({ locale });
  const currency = messages.common.currency;
  const stockLabels = messages.common.stock;

  // These are ERPNext Item Group names. Any group not listed here is
  // automatically included in the Other Parts tab.
  const engineGroups = [
    "Engine Mounting",
    "Exhaust",
    "Fan",
    "Fuel Filter",
    "Gasket",
    "Gear Filter",
    "Manifold",
    "Nozzle Tube",
    "Oil Hose",
    "Oil Seal",
    "Piston boot",
    "Radiator",
    "Tensioner Pulley",
    "Thermostat (SEAL)",
    "Valve Cover Clip",
    "Valve Cover Gasket",
    "Water Inlet",
    "Water Pipe",
  ];
  const brakeGroups = [
    "Brake Master Cylinder",
    "Brake Washer",
    "Brake Wheel Cylinder",
    "Disc Brake Piston",
    "Fusan Toko Shoe",
    "Hoku Brake Shoe",
    "Shoe Clip",
    "U Pad",
  ];
  const suspensionGroups = [
    "Arm Bushing",
    "Boot",
    "CV Boot Clamp",
    "CV Joint",
    "HLC (TIE Rod-Ball Joint)",
    "Joint Ball (GMG)",
    "King Pin Kit",
    "Link",
    "Makit Hub Ball",
    "Pin Boot",
    "Shock Absorber",
    "Spring Bumber & Shock Absorber Boot",
    "Stabilizer Rubber",
    "Steering Gear",
    "Steering Pump",
    "Strut Mounting",
    "Suspension Arm",
    "Upper & Lower (Control) Arm",
  ];
  const mappedGroups = [...engineGroups, ...brakeGroups, ...suspensionGroups];

  const [
    { products: featuredRaw },
    { products: engineRaw },
    { products: brakesRaw },
    { products: suspensionRaw },
    { products: otherRaw },
    { products: latestRaw },
  ] = await Promise.all([
    searchProducts({ pageSize: HOME_SECTION_SIZE }),
    searchProducts({ categoryIds: engineGroups, pageSize: HOME_SECTION_SIZE }),
    searchProducts({ categoryIds: brakeGroups, pageSize: HOME_SECTION_SIZE }),
    searchProducts({
      categoryIds: suspensionGroups,
      pageSize: HOME_SECTION_SIZE,
    }),
    searchProducts({
      excludeCategoryIds: mappedGroups,
      pageSize: HOME_SECTION_SIZE,
    }),
    searchProducts({ pageSize: HOME_SECTION_SIZE, sort: "newest" }),
  ]);

  function stockBadgeText(quantity: number): string {
    const status = getStockStatus(quantity);
    if (status === "out_of_stock") return stockLabels.out_of_stock;
    if (status === "low_stock") return stockLabels.low_stock;
    return stockLabels.in_stock;
  }

  function toCard(product: Product) {
    return {
      categoryId: product.category_id,
      product: toProductCardItem(product, locale, currency),
      badge: {
        text: stockBadgeText(product.stock_quantity),
        tone: stockBadgeTone(product.stock_quantity),
      },
      detailsHref: `/${locale}/products/${product.id}`,
    };
  }

  const featuredProducts = featuredRaw.map(toCard);
  const categoryProducts = {
    engine: engineRaw.map(toCard),
    brakes: brakesRaw.map(toCard),
    suspension: suspensionRaw.map(toCard),
    other: otherRaw.map(toCard),
  };
  const latestProducts = latestRaw.map(toCard);

  return (
    <div className="min-h-screen flex flex-col font-manrope">
      <main className="flex-grow">
        {/* Hero Section */}
        <Hero />

        {/* Vehicle-based parts finder */}
        <VehicleSearch locale={locale} />

        {/* Features Bar */}
        <section className="border-b border-border py-6">
          <div className="max-w-7xl mx-auto px-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {/* Delivery */}
            <div className="flex items-center gap-4">
              <div className="text-accent">
                <Truck size={32} strokeWidth={1.5} />
              </div>
              <div>
                <h4 className="font-bold text-foreground text-sm">
                  {messages.features.fast_delivery}
                </h4>
                <p className="text-xs text-muted-foreground">
                  {messages.features.fast_delivery_desc}
                </p>
              </div>
            </div>

            {/* Support */}
            <div className="flex items-center gap-4">
              <div className="text-accent">
                <PhoneCall size={32} strokeWidth={1.5} />
              </div>
              <div>
                <h4 className="font-bold text-foreground text-sm">
                  {messages.features.support}
                </h4>
                <p className="text-xs text-muted-foreground">
                  {messages.features.support_desc}
                </p>
              </div>
            </div>

            {/* Quality / Warranty */}
            <div className="flex items-center gap-4">
              <div className="text-accent">
                <ShieldCheck size={32} strokeWidth={1.5} />
              </div>
              <div>
                <h4 className="font-bold text-foreground text-sm">
                  {messages.features.warranty}
                </h4>
                <p className="text-xs text-muted-foreground">
                  {messages.features.warranty_desc}
                </p>
              </div>
            </div>

            {/* Price */}
            <div className="flex items-center gap-4">
              <div className="text-accent">
                <Tag size={32} strokeWidth={1.5} />
              </div>
              <div>
                <h4 className="font-bold text-foreground text-sm">
                  {messages.features.best_price}
                </h4>
                <p className="text-xs text-muted-foreground">
                  {messages.features.best_price_desc}
                </p>
              </div>
            </div>
          </div>
        </section>

        <HomepageProductSections
          featuredProducts={featuredProducts}
          categoryProducts={categoryProducts}
          latestProducts={latestProducts}
        />
      </main>

      <FAQ />

      <Testimonials messages={messages.whyChoose} />
    </div>
  );
}
