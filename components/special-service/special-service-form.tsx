
"use client";

import { useTranslations } from "next-intl";
import {
  ArrowUpRight,
  MessageCircle,
  Camera,
  CarFront,
  Search,
  Wrench,
  PackageSearch,
  Check,
} from "lucide-react";

export default function SpecialServiceForm() {
  const t = useTranslations("specialService");
  const viberLink = "viber://chat?number=%2B959765006774";

  const steps = [
    {
      number: "01",
      icon: Camera,
      title: t("service.step1Title"),
      description: t("service.step1Description"),
    },
    {
      number: "02",
      icon: CarFront,
      title: t("service.step2Title"),
      description: t("service.step2Description"),
    },
    {
      number: "03",
      icon: Search,
      title: t("service.step3Title"),
      description: t("service.step3Description"),
    },
  ];

  const contactItems = [
    t("contact.item1"),
    t("contact.item2"),
    t("contact.item3"),
    t("contact.item4"),
  ];

  return (
    <main className="overflow-hidden bg-white text-[#343434]">

      {/* HERO */}
      <section className="relative bg-white">
        <div className="absolute right-0 top-0 h-[420px] w-[420px] rounded-full bg-[#F8EFED] blur-3xl opacity-80" />

        <div className="relative mx-auto max-w-7xl px-6 py-20 lg:px-10 lg:py-28">
          <div className="grid items-center gap-14 lg:grid-cols-[1.05fr_0.95fr]">

            {/* Content */}
            <div className="relative z-10">
              <div className="inline-flex items-center gap-2 rounded-full border border-[#EAD8D4] bg-[#F8EFED] px-4 py-2 text-sm font-semibold text-[#A83232]">
                <Wrench size={16} />
                {t("header.badge")}
              </div>

              <h1 className="mt-7 max-w-xl text-4xl font-bold leading-[1.18] tracking-tight md:text-5xl lg:text-[58px]">
                {t("header.title")}
              </h1>

              <div className="mt-6 flex items-center gap-2">
                <span className="h-1.5 w-12 rounded-full bg-[#B83232]" />
                <span className="h-1.5 w-5 rounded-full bg-[#E8C5BE]" />
                <span className="h-1.5 w-2 rounded-full bg-[#E8C5BE]" />
              </div>

              <p className="mt-6 max-w-lg text-base leading-8 text-[#6F6F6F] md:text-lg">
                {t("header.description")}
              </p>

              <div className="mt-9 flex flex-wrap items-center gap-5">
                <a
                  href={viberLink}
                  className="inline-flex items-center gap-3 rounded-xl bg-[#B83232] px-7 py-4 text-sm font-semibold text-white shadow-md shadow-[#B83232]/20 transition duration-300 hover:-translate-y-0.5 hover:bg-[#982929]"
                >
                  <MessageCircle size={20} />
                  {t("contact.button")}
                  <ArrowUpRight size={18} />
                </a>

                <div>
                  <p className="text-xs text-[#999999]">
                    Contact us directly
                  </p>
                  <p className="mt-1 text-sm font-semibold text-[#343434]">
                    +95 9 765 006 774
                  </p>
                </div>
              </div>
            </div>

            {/* Hero Visual */}
            <div className="relative mx-auto w-full max-w-[520px]">
              <div className="relative overflow-hidden rounded-[2rem] border border-[#F0EAE7] bg-[#F5F2EF] p-8 md:p-12">

                <div className="absolute -right-16 -top-16 h-64 w-64 rounded-full bg-[#EBD5D0]" />
                <div className="absolute -bottom-20 -left-16 h-64 w-64 rounded-full bg-[#E9E6E2]" />

                <div className="relative flex min-h-[350px] items-center justify-center">

                  <div className="relative flex h-64 w-64 items-center justify-center rounded-full border border-[#E7DCD7] bg-white shadow-md md:h-72 md:w-72">
                    <div className="absolute inset-5 rounded-full border border-dashed border-[#D8B4AC]" />

                    <div className="flex h-36 w-36 items-center justify-center rounded-[2rem] bg-[#B83232] shadow-xl shadow-[#B83232]/20">
                      <PackageSearch
                        size={64}
                        strokeWidth={1.5}
                        className="text-white"
                      />
                    </div>

                    <div className="absolute -left-5 top-12 flex h-16 w-16 items-center justify-center rounded-2xl border border-[#EEE8E4] bg-white shadow-lg shadow-black/5">
                      <Camera size={27} className="text-[#B83232]" />
                    </div>

                    <div className="absolute -right-5 bottom-12 flex h-16 w-16 items-center justify-center rounded-2xl border border-[#EEE8E4] bg-white shadow-lg shadow-black/5">
                      <CarFront size={29} className="text-[#343434]" />
                    </div>
                  </div>

                  <div className="absolute bottom-0 left-0 rounded-xl border border-[#EAE3DF] bg-white px-5 py-3 shadow-sm">
                    <p className="text-xs font-bold tracking-[0.2em] text-[#B83232]">
                      D&W
                    </p>
                    <p className="mt-1 text-[10px] tracking-widest text-[#777777]">
                      AUTO PARTS
                    </p>
                  </div>

                  <div className="absolute right-0 top-0 rounded-full bg-white px-4 py-2 text-xs font-semibold text-[#A83232] shadow-sm">
                    PART IDENTIFICATION
                  </div>
                </div>
              </div>
            </div>

          </div>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section className="bg-[#F6F5F3]">
        <div className="mx-auto max-w-7xl px-6 py-20 lg:px-10 lg:py-24">

          <div className="max-w-xl">
            <p className="text-sm font-bold tracking-[0.18em] text-[#B83232]">
              OUR PROCESS
            </p>

            <h2 className="mt-4 text-3xl font-bold tracking-tight md:text-4xl">
              {t("service.howItWorks")}
            </h2>

            <p className="mt-5 leading-8 text-[#737373]">
              {t("service.description")}
            </p>
          </div>

          <div className="mt-14 grid gap-6 md:grid-cols-3">
            {steps.map((step) => {
              const Icon = step.icon;

              return (
                <div
                  key={step.number}
                  className="group rounded-2xl border border-[#EAE6E2] bg-white p-7 transition duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-[#343434]/5 md:p-8"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#F8EFED]">
                      <Icon size={26} className="text-[#B83232]" />
                    </div>

                    <span className="text-4xl font-bold text-[#E8D4CF]">
                      {step.number}
                    </span>
                  </div>

                  <h3 className="mt-7 text-xl font-bold">
                    {step.title}
                  </h3>

                  <p className="mt-4 text-sm leading-7 text-[#737373]">
                    {step.description}
                  </p>

                  <div className="mt-7 h-1 w-10 rounded-full bg-[#B83232] transition-all duration-300 group-hover:w-16" />
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* CONTACT CTA */}
      <section className="bg-white px-6 py-20 lg:px-10 lg:py-24">
        <div className="mx-auto max-w-7xl">
          <div className="relative overflow-hidden rounded-[2rem] border border-[#EAE3DF] bg-[#F8F5F2] px-8 py-12 md:px-14 md:py-16">

            <div className="absolute -right-20 -top-24 h-80 w-80 rounded-full border-[35px] border-white/70" />
            <div className="absolute -bottom-32 -left-24 h-72 w-72 rounded-full bg-[#EDE2DD]" />

            <div className="relative grid gap-10 lg:grid-cols-2 lg:items-center">
              <div>
                <span className="inline-flex rounded-full border border-[#E9D4CF] bg-white px-4 py-2 text-xs font-bold tracking-wider text-[#A83232]">
                  D&W AUTO PARTS
                </span>

                <h2 className="mt-6 max-w-lg text-3xl font-bold leading-tight md:text-4xl">
                  {t("contact.title")}
                </h2>

                <p className="mt-5 max-w-lg leading-8 text-[#737373]">
                  {t("contact.description")}
                </p>
              </div>

              <div className="rounded-2xl border border-[#EAE5E0] bg-white p-7 shadow-lg shadow-[#343434]/5 md:p-9">
                <div className="flex items-center gap-4">
                  <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#F8EFED]">
                    <MessageCircle size={28} className="text-[#B83232]" />
                  </div>

                  <div>
                    <h3 className="text-lg font-bold">
                      {t("contact.sendTitle")}
                    </h3>
                    <p className="mt-1 text-sm text-[#888888]">
                      +95 9 765 006 774
                    </p>
                  </div>
                </div>

                <div className="my-7 h-px bg-[#EEEAE6]" />

                <ul className="space-y-4">
                  {contactItems.map((item, index) => (
                    <li key={index} className="flex items-start gap-3">
                      <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#F8EFED]">
                        <Check size={12} className="text-[#A83232]" />
                      </span>

                      <span className="text-sm leading-7 text-[#626262]">
                        {item}
                      </span>
                    </li>
                  ))}
                </ul>

                <a
                  href={viberLink}
                  className="mt-8 flex w-full items-center justify-center gap-3 rounded-xl bg-[#B83232] px-6 py-4 font-semibold text-white shadow-md shadow-[#B83232]/15 transition hover:bg-[#982929]"
                >
                  <MessageCircle size={20} />
                  {t("contact.button")}
                  <ArrowUpRight size={18} />
                </a>

                <p className="mt-4 text-center text-xs leading-6 text-[#999999]">
                  {t("contact.note")}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* NOTICE */}
      <section className="bg-[#F6F5F3] px-6 py-10 lg:px-10">
        <div className="mx-auto max-w-7xl">
          <div className="rounded-xl border border-[#EAE5E0] bg-white p-6 md:p-8">
            <div className="flex items-start gap-4">
              <div className="h-12 w-1 shrink-0 rounded-full bg-[#B83232]" />

              <div>
                <p className="font-semibold leading-7 text-[#343434]">
                  {t("notice")}
                </p>

                <p className="mt-3 text-sm leading-7 text-[#737373]">
                  {t("privacy")}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

    </main>
  );
}