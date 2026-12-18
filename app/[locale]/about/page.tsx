import type { ReactNode } from "react";
import Link from "next/link";
import Image from "next/image";
import { getTranslations, setRequestLocale } from "next-intl/server";
import {
  ArrowUpRight,
  Award,
  CalendarDays,
  Globe2,
  Headset,
  Layers,
  Package,
  Search,
  Target,
  Truck,
} from "lucide-react";
import { parseLocale } from "@/lib/i18n";
import Reveal from "@/components/about/reveal";

const services = [
  { id: "parts", Icon: Package },
  { id: "identification", Icon: Search },
  { id: "delivery", Icon: Truck },
  { id: "support", Icon: Headset },
] as const;

const facts = [
  { id: "since", value: "1995", Icon: CalendarDays },
  { id: "experience", value: "30+", Icon: Award },
  { id: "countries", value: "4", Icon: Globe2 },
  { id: "oem", value: "OEM", Icon: Package },
] as const;

const milestones = ["m1", "m2", "m3"] as const;

const h2 = "text-3xl font-bold tracking-tight text-foreground sm:text-4xl";

const buttonBase =
  "inline-flex min-h-12 items-center justify-center gap-2 rounded-md px-6 py-3 text-sm font-bold transition-all focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";

export default async function AboutPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const locale = parseLocale((await params).locale);
  setRequestLocale(locale);

  const t = await getTranslations({ locale, namespace: "about" });

  const rich = {
    p: (chunks: ReactNode) => (
      <Link
        href={`/${locale}/products`}
        className="font-semibold text-accent underline underline-offset-4"
      >
        {chunks}
      </Link>
    ),
    c: (chunks: ReactNode) => (
      <Link
        href={`/${locale}/contact`}
        className="font-semibold text-accent underline underline-offset-4"
      >
        {chunks}
      </Link>
    ),
  };

  return (
    <main className="overflow-x-hidden">
      {/* 1. Hero */}
      <section className="bg-background">
        <div className="container-custom grid items-center gap-10 py-14 sm:py-20 lg:grid-cols-[1.05fr_0.95fr]">
          <Reveal>
            <p className="inline-flex rounded-full border border-accent/30 bg-accent/5 px-4 py-2 text-xs font-extrabold uppercase tracking-[0.16em] text-accent">
              {t("hero.eyebrow")}
            </p>

            <h1 className="mt-6 max-w-2xl text-4xl font-extrabold leading-tight tracking-tight text-foreground text-balance sm:text-5xl lg:text-6xl">
              {t("hero.title")}
            </h1>

            <p className="mt-6 max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">
              {t.rich("hero.subtitle", rich)}
            </p>

            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href="#services"
                className={`${buttonBase} bg-accent text-accent-foreground shadow-default hover:shadow-hover`}
              >
                {t("hero.servicesButton")}
                <ArrowUpRight className="h-4 w-4" />
              </Link>

              <Link
                href={`/${locale}/contact`}
                className={`${buttonBase} border border-accent text-accent hover:bg-accent/5`}
              >
                {t("hero.contactButton")}
              </Link>
            </div>
          </Reveal>

          <Reveal delay={120}>
            <div className="relative mx-auto w-full max-w-2xl">
              <div className="absolute -inset-3 rounded-2xl bg-accent/10 rotate-2" />
              <Image
                src="/images/auto_parts.png"
                alt="Automotive spare parts supplied by D&W"
                width={1887}
                height={1033}
                priority
                className="relative aspect-[1.55] w-full rounded-2xl object-cover shadow-default"
              />
            </div>
          </Reveal>
        </div>
      </section>

      {/* 2. Company facts */}
      <section className="border-y border-border bg-card">
        <div className="container-custom grid grid-cols-2 divide-x divide-border py-8 sm:grid-cols-4">
          {facts.map(({ id, value, Icon }) => (
            <div
              key={id}
              className="flex items-center justify-center gap-3 px-3 py-4 sm:gap-4"
            >
              <Icon className="h-8 w-8 shrink-0 text-accent sm:h-9 sm:w-9" />
              <div>
                <p className="text-xl font-extrabold text-foreground sm:text-2xl">
                  {value}
                </p>
                <p className="mt-1 text-xs leading-snug text-muted-foreground sm:text-sm">
                  {t(`facts.${id}`)}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 3. Our services */}
      <section
        id="services"
        className="section-padding scroll-mt-24 bg-secondary"
      >
        <div className="container-custom">
          <Reveal>
            <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-accent">
              {t("services.eyebrow")}
            </p>
            <h2 className={`${h2} mt-3`}>{t("services.title")}</h2>
            <p className="mt-3 max-w-2xl leading-relaxed text-muted-foreground">
              {t("services.subtitle")}
            </p>
          </Reveal>

          <ul className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {services.map(({ id, Icon }, index) => (
              <li key={id}>
                <Reveal delay={index * 70} className="h-full">
                  <article className="group flex h-full min-h-48 flex-col rounded-xl border border-border/70 bg-card p-6 shadow-default transition-all duration-300 hover:-translate-y-1 hover:shadow-hover">
                    <Icon className="h-9 w-9 text-accent" />
                    <h3 className="mt-5 text-lg font-bold text-foreground">
                      {t(`services.${id}.title`)}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                      {t(`services.${id}.description`)}
                    </p>
                    <span className="mt-auto block w-8 pt-5">
                      <span className="block h-1 rounded-full bg-accent transition-all group-hover:w-12" />
                    </span>
                  </article>
                </Reveal>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* 4. Our journey */}
      <section className="section-padding bg-background">
        <div className="container-custom">
          <Reveal>
            <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-accent">
              {t("journey.eyebrow")}
            </p>
            <h2 className={`${h2} mt-3 mb-12`}>{t("journey.title")}</h2>
          </Reveal>

          <ol className="relative grid gap-9 md:grid-cols-3 md:gap-8">
            <span
              aria-hidden="true"
              className="absolute left-3 top-3 hidden h-px w-[calc(100%-24px)] bg-border md:block"
            />

            {milestones.map((id, index) => (
              <li key={id} className="relative">
                <Reveal delay={index * 100}>
                  <span className="relative z-10 block h-6 w-6 rounded-full border-2 border-accent bg-background">
                    <span className="absolute inset-1 rounded-full bg-accent" />
                  </span>
                  <p className="mt-5 text-3xl font-extrabold text-accent">
                    {t(`story.${id}.year`)}
                  </p>
                  <h3 className="mt-2 text-lg font-bold text-foreground">
                    {t(`story.${id}.title`)}
                  </h3>
                  <p className="mt-2 max-w-sm text-sm leading-relaxed text-muted-foreground">
                    {t(`journey.${id}`)}
                  </p>
                </Reveal>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* 5. Vision and mission */}
      <section className="bg-secondary py-12 sm:py-16">
        <div className="container-custom">
          <div className="grid gap-8 rounded-2xl border border-border/60 bg-card p-7 shadow-default sm:grid-cols-2 sm:p-10">
            <Reveal className="flex gap-5">
              <Target className="h-11 w-11 shrink-0 text-accent" />
              <div>
                <h2 className="text-2xl font-extrabold text-foreground">
                  {t("vision.heading")}
                </h2>
                <p className="mt-3 leading-relaxed text-muted-foreground">
                  {t("vision.title")}
                </p>
              </div>
            </Reveal>

            <Reveal
              delay={100}
              className="flex gap-5 sm:border-l sm:border-border sm:pl-8"
            >
              <Layers className="h-11 w-11 shrink-0 text-accent" />
              <div>
                <h2 className="text-2xl font-extrabold text-foreground">
                  {t("mission.title")}
                </h2>
                <p className="mt-3 leading-relaxed text-muted-foreground">
                  {t("mission.text")}
                </p>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* 6. Call to action */}
      <section className="py-14 sm:py-20">
        <div className="container-custom">
          <div className="relative overflow-hidden rounded-2xl bg-accent px-6 py-10 text-accent-foreground shadow-default sm:px-10 sm:py-12">
            <div className="pointer-events-none absolute -bottom-20 -right-8 h-48 w-48 rounded-full border-[28px] border-white/10" />

            <div className="relative flex flex-col gap-8 lg:flex-row lg:items-center lg:justify-between">
              <div className="max-w-xl">
                <h2 className="text-2xl font-extrabold text-balance sm:text-3xl">
                  {t("cta.title")}
                </h2>
                <p className="mt-3 leading-relaxed text-white/90">
                  {t("cta.text")}
                </p>
              </div>

              <div className="flex flex-col gap-3 sm:flex-row">
                <Link
                  href={`/${locale}/products`}
                  className={`${buttonBase} bg-white text-accent hover:bg-white/90`}
                >
                  <Search className="h-4 w-4" />
                  {t("cta.findPart")}
                  <ArrowUpRight className="h-4 w-4" />
                </Link>

                <Link
                  href={`/${locale}/contact`}
                  className={`${buttonBase} border border-white/80 text-white hover:bg-white/10`}
                >
                  <Headset className="h-4 w-4" />
                  {t("cta.contact")}
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
