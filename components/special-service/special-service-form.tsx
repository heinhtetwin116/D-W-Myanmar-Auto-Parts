"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Image from "next/image";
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
  Images,
  X,
  Send,
} from "lucide-react";

type PreviewImage = { file: File; url: string };

const MAX_PHOTOS = 5;
const MAX_FILE_SIZE = 5 * 1024 * 1024;

export default function SpecialServiceForm() {
  const t = useTranslations("specialService");
  const viberLink = "viber://chat?number=%2B959259820420";
  const fileInputRef = useRef<HTMLInputElement>(null);
  const photosRef = useRef<PreviewImage[]>([]);
  const [photos, setPhotos] = useState<PreviewImage[]>([]);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    name: "",
    phone: "",
    carBrand: "",
    carModel: "",
    year: "",
    partName: "",
    oem: "",
    details: "",
  });

  useEffect(() => {
    return () =>
      photosRef.current.forEach((photo) => URL.revokeObjectURL(photo.url));
  }, []);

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

  function updateField(field: keyof typeof form, value: string) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  function handlePhotoChange(event: React.ChangeEvent<HTMLInputElement>) {
    setError("");
    const selected = Array.from(event.target.files ?? []);
    if (photos.length + selected.length > MAX_PHOTOS) {
      setError(t("form.tooMany"));
      event.target.value = "";
      return;
    }
    const valid: PreviewImage[] = [];
    for (const file of selected) {
      if (
        !file.type.startsWith("image/") ||
        !["image/jpeg", "image/png", "image/webp"].includes(file.type)
      ) {
        setError(t("form.invalidType"));
        continue;
      }
      if (file.size > MAX_FILE_SIZE) {
        setError(t("form.tooLarge"));
        continue;
      }
      valid.push({ file, url: URL.createObjectURL(file) });
    }
    setPhotos((current) => {
      const next = [...current, ...valid];
      photosRef.current = next;
      return next;
    });
    event.target.value = "";
  }

  function removePhoto(index: number) {
    setPhotos((current) => {
      const target = current[index];
      if (target) URL.revokeObjectURL(target.url);
      const next = current.filter((_, photoIndex) => photoIndex !== index);
      photosRef.current = next;
      return next;
    });
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSubmitting(true);
    const message = [
      t("form.messageTitle"),
      `${t("form.messageCustomer")}: ${form.name}`,
      `${t("form.messagePhone")}: ${form.phone}`,
      `${t("form.messageVehicle")}: ${[form.carBrand, form.carModel, form.year].filter(Boolean).join(" / ") || "-"}`,
      `${t("form.messagePart")}: ${form.partName}`,
      `${t("form.messageOem")}: ${form.oem || "-"}`,
      `${t("form.messageDetails")}: ${form.details || "-"}`,
      `${t("form.messagePhotos")}: ${photos.length}`,
      t("form.messageClosing"),
    ].join("\n");

    try {
      const shareData = {
        title: t("form.shareTitle"),
        text: message,
        files: photos.map((photo) => photo.file),
      };
      if (
        photos.length > 0 &&
        navigator.canShare?.({ files: shareData.files })
      ) {
        await navigator.share(shareData);
      } else {
        try {
          await navigator.clipboard.writeText(message);
        } catch {
          /* clipboard may be unavailable */
        }
        window.location.href = viberLink;
        if (photos.length > 0)
          window.setTimeout(() => window.alert(t("form.shareFallback")), 500);
      }
    } catch (shareError) {
      if (shareError instanceof Error && shareError.name === "AbortError")
        return;
      try {
        await navigator.clipboard.writeText(message);
      } catch {
        /* clipboard may be unavailable */
      }
      window.location.href = viberLink;
      if (photos.length > 0)
        window.setTimeout(() => window.alert(t("form.shareFallback")), 500);
    } finally {
      setSubmitting(false);
    }
  }

  const inputClass =
    "mt-2 w-full rounded-xl border border-[#E8E2DE] bg-white px-4 py-3 text-sm text-[#343434] outline-none transition placeholder:text-[#AAA] focus:border-[#B83232] focus:ring-2 focus:ring-[#B83232]/10";

  return (
    <main className="overflow-hidden bg-white text-[#343434]">
      <section className="relative bg-white">
        <div className="absolute right-0 top-0 h-[420px] w-[420px] rounded-full bg-[#F8EFED] opacity-80 blur-3xl" />
        <div className="relative mx-auto max-w-7xl px-6 py-20 lg:px-10 lg:py-28">
          <div className="grid items-center gap-14 lg:grid-cols-[1.05fr_0.95fr]">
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
                  <p className="text-xs text-[#999999]">{t("form.direct")}</p>
                  <p className="mt-1 text-sm font-semibold text-[#343434]">
                    +95 9 765 006 774
                  </p>
                </div>
              </div>
            </div>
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
                    {t("header.visualLabel")}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="bg-[#F6F5F3]">
        <div className="mx-auto max-w-7xl px-6 py-20 lg:px-10 lg:py-24">
          <div className="max-w-xl">
            <p className="text-sm font-bold tracking-[0.18em] text-[#B83232]">
              {t("service.processLabel")}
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
                  <h3 className="mt-7 text-xl font-bold">{step.title}</h3>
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

      <section className="bg-white px-6 py-20 lg:px-10 lg:py-24">
        <div className="mx-auto max-w-7xl">
          <div className="relative overflow-hidden rounded-[2rem] border border-[#EAE3DF] bg-[#F8F5F2] px-6 py-10 md:px-14 md:py-16">
            <div className="absolute -right-20 -top-24 h-80 w-80 rounded-full border-[35px] border-white/70" />
            <div className="absolute -bottom-32 -left-24 h-72 w-72 rounded-full bg-[#EDE2DD]" />
            <div className="relative grid gap-10 lg:grid-cols-[0.8fr_1.2fr] lg:items-start">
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
                <ul className="mt-7 space-y-4">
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
                <p className="mt-8 text-sm font-semibold text-[#343434]">
                  +95 9 765 006 774
                </p>
              </div>
              <form
                onSubmit={handleSubmit}
                className="rounded-2xl border border-[#EAE5E0] bg-white p-6 shadow-lg shadow-[#343434]/5 md:p-8"
              >
                <div className="mb-6 flex items-center gap-4">
                  <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#F8EFED]">
                    <MessageCircle size={28} className="text-[#B83232]" />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold">{t("form.formTitle")}</h3>
                    <p className="mt-1 text-sm text-[#888888]">
                      {t("form.formIntro")}
                    </p>
                  </div>
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="text-sm font-medium">
                    {t("form.name")} *
                    <input
                      required
                      autoComplete="name"
                      value={form.name}
                      onChange={(e) => updateField("name", e.target.value)}
                      className={inputClass}
                      placeholder={t("form.name")}
                    />
                  </label>
                  <label className="text-sm font-medium">
                    {t("form.phone")} *
                    <input
                      required
                      type="tel"
                      autoComplete="tel"
                      value={form.phone}
                      onChange={(e) => updateField("phone", e.target.value)}
                      className={inputClass}
                      placeholder="09xxxxxxxxx"
                    />
                  </label>
                </div>
                <h4 className="mb-3 mt-6 text-sm font-bold text-[#A83232]">
                  {t("form.vehicle")}
                </h4>
                <div className="grid gap-4 sm:grid-cols-3">
                  <label className="text-sm font-medium">
                    {t("form.brand")}
                    <input
                      value={form.carBrand}
                      onChange={(e) => updateField("carBrand", e.target.value)}
                      className={inputClass}
                      placeholder={t("form.brand")}
                    />
                  </label>
                  <label className="text-sm font-medium">
                    {t("form.model")}
                    <input
                      value={form.carModel}
                      onChange={(e) => updateField("carModel", e.target.value)}
                      className={inputClass}
                      placeholder={t("form.model")}
                    />
                  </label>
                  <label className="text-sm font-medium">
                    {t("form.year")}
                    <input
                      value={form.year}
                      onChange={(e) => updateField("year", e.target.value)}
                      className={inputClass}
                      placeholder={t("form.yearPlaceholder")}
                    />
                  </label>
                </div>
                <h4 className="mb-3 mt-6 text-sm font-bold text-[#A83232]">
                  {t("form.partInfo")}
                </h4>
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="text-sm font-medium">
                    {t("form.part")} *
                    <input
                      required
                      value={form.partName}
                      onChange={(e) => updateField("partName", e.target.value)}
                      className={inputClass}
                      placeholder={t("form.part")}
                    />
                  </label>
                  <label className="text-sm font-medium">
                    {t("form.oem")}
                    <input
                      value={form.oem}
                      onChange={(e) => updateField("oem", e.target.value)}
                      className={inputClass}
                      placeholder={t("form.oemPlaceholder")}
                    />
                  </label>
                </div>
                <label className="mt-4 block text-sm font-medium">
                  {t("form.details")}
                  <textarea
                    rows={3}
                    value={form.details}
                    onChange={(e) => updateField("details", e.target.value)}
                    className={`${inputClass} resize-y`}
                    placeholder={t("form.details")}
                  />
                </label>
                <div className="mt-6">
                  <div className="flex flex-wrap items-end justify-between gap-2">
                    <div>
                      <h4 className="text-sm font-bold">{t("form.photos")}</h4>
                      <p className="mt-1 text-xs text-[#888888]">
                        {t("form.photoHint")}
                      </p>
                    </div>
                    <span className="text-xs font-semibold text-[#A83232]">
                      {photos.length}/{MAX_PHOTOS}
                    </span>
                  </div>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    multiple
                    onChange={handlePhotoChange}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={photos.length >= MAX_PHOTOS}
                    className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-[#D9B8B1] bg-[#FDF9F8] px-4 py-5 text-sm font-semibold text-[#A83232] transition hover:bg-[#F8EFED] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <Images size={20} />
                    {t("form.choose")}
                  </button>
                  {photos.length > 0 && (
                    <div className="mt-3 grid grid-cols-3 gap-3 sm:grid-cols-5">
                      {photos.map((photo, index) => (
                        <div
                          key={`${photo.file.name}-${index}`}
                          className="group relative aspect-square overflow-hidden rounded-xl border border-[#EEE5E1] bg-[#F8F5F2]"
                        >
                          <Image
                            src={photo.url}
                            alt={`${t("form.selectedPhoto")} ${index + 1}`}
                            fill
                            unoptimized
                            sizes="(max-width: 640px) 33vw, 20vw"
                            className="object-cover"
                          />
                          <button
                            type="button"
                            onClick={() => removePhoto(index)}
                            aria-label={t("form.removePhoto")}
                            className="absolute right-1 top-1 rounded-full bg-black/70 p-1.5 text-white hover:bg-black"
                          >
                            <X size={14} />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
                {error && (
                  <p
                    role="alert"
                    className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700"
                  >
                    {error}
                  </p>
                )}
                <button
                  type="submit"
                  disabled={submitting}
                  className="mt-7 flex w-full items-center justify-center gap-3 rounded-xl bg-[#B83232] px-6 py-4 font-semibold text-white shadow-md shadow-[#B83232]/15 transition hover:bg-[#982929] disabled:cursor-wait disabled:opacity-60"
                >
                  <Send size={19} />
                  {submitting ? t("form.sending") : t("form.submit")}
                  <ArrowUpRight size={18} />
                </button>
                <p className="mt-4 text-center text-xs leading-6 text-[#999999]">
                  {t("form.contactNote")}
                </p>
              </form>
            </div>
          </div>
        </div>
      </section>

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
