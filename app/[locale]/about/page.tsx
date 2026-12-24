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

const buttonBase =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-lg px-5 py-3 text-sm font-bold transition-all duration-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#a92718]";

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
        className="font-semibold text-[#a92718] underline underline-offset-4"
      >
        {chunks}
      </Link>
    ),
    c: (chunks: ReactNode) => (
      <Link
        href={`/${locale}/contact`}
        className="font-semibold text-[#a92718] underline underline-offset-4"
      >
        {chunks}
      </Link>
    ),
  };

  return (
    <main className="overflow-hidden bg-white text-[#20212a]">
      {/* Hero */}
      <section className="bg-white">
        <div className="mx-auto grid w-full max-w-[1240px] items-center gap-8 px-5 pb-9 pt-9 sm:px-8 sm:pb-11 sm:pt-12 lg:grid-cols-[1fr_1.04fr] lg:gap-10 lg:px-10 lg:pb-10">
          <Reveal>
            <p className="inline-flex rounded-full border border-[#a92718]/20 bg-[#a92718]/[0.06] px-3.5 py-1.5 text-[11px] font-extrabold uppercase tracking-[0.12em] text-[#a92718]">
              {t("hero.eyebrow")}
            </p>

            <h1 className="mt-4 max-w-[590px] text-[2.25rem] font-extrabold leading-[1.08] tracking-[-0.04em] text-[#20212a] sm:text-5xl lg:text-[3.15rem]">
              {t("hero.title")}
            </h1>

            <p className="mt-4 max-w-[500px] text-sm leading-6 text-[#55545a] sm:text-[15px]">
              {t.rich("hero.subtitle", rich)}
            </p>

            <div className="mt-6 flex flex-wrap gap-3">
              <Link
                href="#services"
                className={`${buttonBase} bg-[#a92718] text-white shadow-[0_5px_14px_rgba(169,39,24,0.16)] hover:bg-[#8f2015]`}
              >
                {t("hero.servicesButton")}
                <ArrowUpRight className="h-4 w-4" />
              </Link>
              <Link
                href={`/${locale}/contact`}
                className={`${buttonBase} border border-[#a92718] bg-white text-[#a92718] hover:bg-[#a92718]/[0.05]`}
              >
                {t("hero.contactButton")}
              </Link>
            </div>
          </Reveal>

          <Reveal delay={120}>
            <div className="relative mx-auto w-full max-w-[610px] px-2 py-3 sm:px-4">
              <div
                aria-hidden="true"
                className="absolute inset-x-5 inset-y-4 -rotate-[5deg] rounded-[26px] bg-[#f7e9e6]"
              />
              <div
                aria-hidden="true"
                className="absolute -bottom-1 right-1 h-[76%] w-[13%] -skew-x-[24deg] rounded-2xl bg-[#f4e2de]"
              />
              <Image
                src="/images/auto_parts.png"
                alt="Automotive spare parts supplied by D&W"
                width={1887}
                height={1033}
                priority
                className="relative aspect-[1.55] w-full object-cover drop-shadow-[0_12px_18px_rgba(32,33,42,0.14)] [clip-path:polygon(13%_0,96%_0,100%_8%,88%_92%,84%_100%,4%_100%,0_92%,10%_8%)]"
              />
            </div>
          </Reveal>
        </div>
      </section>

      {/* Company facts */}
      <section className="border-y border-[#eee9e6] bg-white">
        <div className="mx-auto grid w-full max-w-[1160px] grid-cols-2 divide-x divide-y divide-[#eee9e6] px-5 py-5 sm:grid-cols-4 sm:divide-y-0 sm:px-8 sm:py-6 lg:px-10">
          {facts.map(({ id, value, Icon }) => (
            <div
              key={id}
              className="flex min-h-[66px] items-center justify-center gap-3 px-3 py-3 sm:gap-4 sm:px-4"
            >
              <Icon
                className="h-7 w-7 shrink-0 text-[#a92718] sm:h-8 sm:w-8"
                strokeWidth={1.8}
              />
              <div>
                <p className="text-xl font-extrabold leading-tight text-[#20212a] sm:text-2xl">
                  {value}
                </p>
                <p className="mt-0.5 text-[11px] leading-snug text-[#66636a] sm:text-xs">
                  {t(`facts.${id}`)}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Services */}
      <section
        id="services"
        className="scroll-mt-24 bg-[#faf7f5] py-10 sm:py-12"
      >
        <div className="mx-auto w-full max-w-[1160px] px-5 sm:px-8 lg:px-10">
          <Reveal>
            <p className="text-[11px] font-extrabold uppercase tracking-[0.17em] text-[#a92718]">
              {t("services.eyebrow")}
            </p>
            <h2 className="mt-1.5 text-2xl font-extrabold tracking-tight text-[#20212a] sm:text-[28px]">
              {t("services.title")}
            </h2>
            <p className="mt-2 max-w-[620px] text-sm leading-6 text-[#66636a]">
              {t("services.subtitle")}
            </p>
          </Reveal>

          <ul className="mt-7 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {services.map(({ id, Icon }, index) => (
              <li key={id}>
                <Reveal delay={index * 70} className="h-full">
                  <article className="group flex h-full min-h-[166px] flex-col rounded-xl border border-[#eee9e6] bg-white p-5 shadow-[0_3px_12px_rgba(32,33,42,0.035)] transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_10px_24px_rgba(32,33,42,0.09)] sm:min-h-[176px]">
                    <Icon
                      className="h-7 w-7 text-[#a92718]"
                      strokeWidth={1.9}
                    />
                    <h3 className="mt-4 text-[14px] font-extrabold leading-snug text-[#20212a]">
                      {t(`services.${id}.title`)}
                    </h3>
                    <p className="mt-1.5 text-xs leading-[1.55] text-[#66636a]">
                      {t(`services.${id}.description`)}
                    </p>
                    <span className="mt-auto block w-7 pt-4">
                      <span className="block h-[3px] rounded-full bg-[#a92718] transition-all duration-300 group-hover:w-11" />
                    </span>
                  </article>
                </Reveal>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Journey */}
      <section className="bg-white py-10 sm:py-12">
        <div className="mx-auto w-full max-w-[1160px] px-5 sm:px-8 lg:px-10">
          <Reveal>
            <p className="text-[11px] font-extrabold uppercase tracking-[0.17em] text-[#a92718]">
              {t("journey.eyebrow")}
            </p>
            <h2 className="mt-1.5 mb-9 text-2xl font-extrabold tracking-tight text-[#20212a] sm:text-[28px]">
              {t("journey.title")}
            </h2>
          </Reveal>

          <ol className="relative grid gap-7 md:grid-cols-3 md:gap-8">
            <span
              aria-hidden="true"
              className="absolute left-3 right-3 top-[11px] hidden h-px bg-[#e6dfdc] md:block"
            />
            {milestones.map((id, index) => (
              <li key={id} className="relative">
                <Reveal delay={index * 100}>
                  <span className="relative z-10 block h-[22px] w-[22px] rounded-full border-2 border-[#a92718] bg-white">
                    <span className="absolute inset-[5px] rounded-full bg-[#a92718]" />
                  </span>
                  <p className="mt-3 text-[26px] font-extrabold leading-none text-[#a92718]">
                    {t(`story.${id}.year`)}
                  </p>
                  <h3 className="mt-2 text-sm font-extrabold text-[#20212a]">
                    {t(`story.${id}.title`)}
                  </h3>
                  <p className="mt-1.5 max-w-[290px] text-xs leading-[1.6] text-[#66636a]">
                    {t(`journey.${id}`)}
                  </p>
                </Reveal>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Vision and mission */}
      <section className="bg-white pb-5 sm:pb-7">
        <div className="mx-auto w-full max-w-[1200px] px-5 sm:px-8 lg:px-10">
          <div className="relative grid gap-7 overflow-hidden rounded-2xl border border-[#f0e9e6] bg-[#faf7f5] px-6 py-7 sm:grid-cols-2 sm:px-9 sm:py-8">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-14 -right-8 h-36 w-36 rotate-12 rounded-[30px] bg-[#f4e7e3]/70"
            />
            <Reveal className="relative flex gap-4 sm:pr-5">
              <Target
                className="h-10 w-10 shrink-0 text-[#a92718]"
                strokeWidth={1.8}
              />
              <div>
                <h2 className="text-xl font-extrabold text-[#20212a]">
                  {t("vision.heading")}
                </h2>
                <p className="mt-1.5 max-w-[390px] text-xs leading-[1.65] text-[#66636a]">
                  {t("vision.title")}
                </p>
              </div>
            </Reveal>

            <Reveal
              delay={100}
              className="relative flex gap-4 border-t border-[#e9dfdb] pt-6 sm:border-l sm:border-t-0 sm:pl-8 sm:pt-0"
            >
              <Layers
                className="h-10 w-10 shrink-0 text-[#a92718]"
                strokeWidth={1.8}
              />
              <div>
                <h2 className="text-xl font-extrabold text-[#20212a]">
                  {t("mission.title")}
                </h2>
                <p className="mt-1.5 max-w-[390px] text-xs leading-[1.65] text-[#66636a]">
                  {t("mission.text")}
                </p>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* Bottom CTA */}
      <section className="bg-white py-5 sm:py-7">
        <div className="mx-auto w-full max-w-[1200px] px-5 sm:px-8 lg:px-10">
          <div className="relative overflow-hidden rounded-xl bg-gradient-to-r from-[#a92718] via-[#b52b19] to-[#9e2418] px-6 py-7 text-white shadow-[0_8px_24px_rgba(169,39,24,0.16)] sm:px-8 sm:py-8">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-20 -right-5 h-44 w-44 rounded-full border-[24px] border-white/[0.09]"
            />
            <div className="relative flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
              <div className="max-w-[570px]">
                <h2 className="text-xl font-extrabold leading-tight text-balance sm:text-2xl">
                  {t("cta.title")}
                </h2>
                <p className="mt-1.5 text-xs leading-relaxed text-white/90 sm:text-sm">
                  {t("cta.text")}
                </p>
              </div>

              <div className="flex flex-col gap-2.5 sm:flex-row">
                <Link
                  href={`/${locale}/products`}
                  className={`${buttonBase} bg-white text-[#a92718] hover:bg-[#fff4f1]`}
                >
                  <Search className="h-4 w-4" />
                  {t("cta.findPart")}
                  <ArrowUpRight className="h-4 w-4" />
                </Link>
                <Link
                  href={`/${locale}/contact`}
                  className={`${buttonBase} border border-white/80 bg-transparent text-white hover:bg-white/10`}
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
