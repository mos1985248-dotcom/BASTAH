import Image from "next/image";
import Link from "next/link";
import {
  ArrowLeft, ChefHat, Droplet, FlaskConical, Home, Leaf, Palmtree,
  Shirt, ShoppingBasket, Tags, Wheat, type LucideIcon,
} from "lucide-react";
import { t } from "@/theme";
import { uiVars } from "@/components/ui/vars";
import type { MarketCategory } from "@/components/categories/useMarketCategories";
import { displayCategory } from "@/lib/i18n/catalog-en";
import { homeImages } from "./homeImages";
import s from "./categories.module.css";

const icons: Record<string, LucideIcon> = {
  dates: Palmtree,
  honey: Droplet,
  "oud-perfumes": FlaskConical,
  "abayas-accessories": Shirt,
  "home-decor": Home,
  "natural-products": Leaf,
  kitchen: ChefHat,
};

const ticketPhotos = new Map(
  ["dates", "honey", "oud-perfumes", "kitchen", "natural-products", "abayas-accessories", "home-decor"]
    .map((slug) => [slug, `/images/category-tickets/${slug}.webp`]),
);

const labels = {
  ar: {
    title: "التسوّق حسب الفئة",
    viewAll: "عرض الكل",
    multiple: "بسطات متعددة",
    more: "كل الأقسام",
    explore: "استكشف المزيد من البسطات",
    unavailable: "تعذّر عرض الفئات الآن. يمكنك تصفّح السوق.",
  },
  en: {
    title: "Shop by category",
    viewAll: "View all",
    multiple: "Multiple stalls",
    more: "All categories",
    explore: "Explore more stalls",
    unavailable: "Categories could not be loaded. You can still browse the souk.",
  },
};

export default function CategoryNav({ categories, locale = "ar" }: {
  categories: MarketCategory[] | null;
  locale?: "ar" | "en";
}) {
  const english = locale === "en";
  const copy = labels[locale];
  const marketplace = english ? "/en/marketplace" : "/marketplace";
  const headingId = english ? "en-categories-heading" : "categories-heading";

  return (
    <section
      id={english ? "categories" : undefined}
      aria-labelledby={headingId}
      dir={english ? "ltr" : "rtl"}
      className={s.section}
      style={{ ...uiVars, maxWidth: t.layout.containerMaxWidth }}
    >
      <header className={s.header}>
        <div className={s.heading}>
          <h2 data-home-reveal id={headingId} className={s.title} style={{ fontFamily: t.typography.fontFamily.display }}>
            {copy.title}
          </h2>
          <span className={s.ornament} aria-hidden="true">
            <Wheat size={22} strokeWidth={1.25} />
            <Wheat size={22} strokeWidth={1.25} />
          </span>
        </div>
        <Link prefetch={false} href={marketplace} className={s.viewAll}>
          {copy.viewAll}
          <ArrowLeft size={17} strokeWidth={1.6} className={s.arrow} aria-hidden="true" />
        </Link>
      </header>

      {categories === null && <p role="status">{copy.unavailable}</p>}
      <div className={s.grid} data-home-reveal-group>
        {categories?.map((category) => {
          const { slug } = category;
          const Icon = icons[slug] ?? Tags;
          const photo = ticketPhotos.get(slug) ?? (category.image?.startsWith("/images/categories/")
            ? category.image
            : homeImages.categories[slug]);
          const missingEnglishName = english && displayCategory(category) === category.nameAr;

          return (
            <Link prefetch={false} key={slug} href={`${marketplace}?category=${encodeURIComponent(slug)}`} className={s.tile} data-home-reveal>
              <span className={s.media}>
                {photo ? (
                  <Image src={photo} alt="" fill loading="lazy" sizes="(max-width: 767px) 50vw, 25vw"
                    className={s.photo} data-category-photo={slug} />
                ) : <Icon className={s.icon} size={42} strokeWidth={1.4} aria-hidden="true" />}
              </span>
              <span className={s.ticket}>
                <Wheat className={s.sprig} size={21} strokeWidth={1.25} aria-hidden="true" />
                <span className={s.ticketCopy}>
                  <strong className={s.label} lang={missingEnglishName ? "ar" : undefined} dir="auto">
                    {english ? displayCategory(category) : category.nameAr}
                  </strong>
                  <span className={s.note}>{copy.multiple}</span>
                </span>
                <Wheat className={s.sprig} size={21} strokeWidth={1.25} aria-hidden="true" />
              </span>
            </Link>
          );
        })}

        <Link prefetch={false} href={marketplace} className={`${s.tile} ${s.more}`} data-home-reveal>
          <span className={s.moreInner}>
            <ShoppingBasket size={48} strokeWidth={1.35} className={s.icon} aria-hidden="true" />
            <strong className={s.label}><span aria-hidden="true">+ </span>{copy.more}</strong>
            <span className={s.note}>{copy.explore}</span>
          </span>
        </Link>
      </div>
    </section>
  );
}
