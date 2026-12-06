// components/home/CategoryNav.tsx
import Image from "next/image";
import Link from "next/link";
import {
  ArrowLeft,
  ChefHat,
  Droplet,
  FlaskConical,
  Home,
  Leaf,
  MoreHorizontal,
  Palmtree,
  Shirt,
  type LucideIcon,
  Tags,
} from "lucide-react";
import { t } from "@/theme";
import { uiVars } from "@/components/ui/vars";
import type { MarketCategory } from "@/components/categories/useMarketCategories";
import { homeImages } from "./homeImages";
import s from "./categories.module.css";

const ICONS: Record<string, LucideIcon> = { dates: Palmtree, honey: Droplet, "oud-perfumes": FlaskConical, "abayas-accessories": Shirt, "home-decor": Home, "natural-products": Leaf, kitchen: ChefHat };

export default function CategoryNav({ categories }: { categories: MarketCategory[] | null }) {
  const tiles = [
    ...(categories ?? []).map(category => ({ slug: category.slug, label: category.nameAr, Icon: ICONS[category.slug] ?? Tags, photo: category.image?.startsWith("/images/categories/") ? category.image : homeImages.categories[category.slug], href: `/marketplace?category=${encodeURIComponent(category.slug)}` })),
    { slug: "", label: "المزيد", Icon: MoreHorizontal, photo: undefined, href: "/marketplace" },
  ];
  return (
    <section
      aria-labelledby="categories-heading"
      className={s.section}
      style={{ ...uiVars, maxWidth: t.layout.containerMaxWidth }}
    >
      <h2 data-home-reveal id="categories-heading" className={s.title} style={{ fontFamily: t.typography.fontFamily.display }}>
        التسوّق حسب الفئة
      </h2>

      {categories === null && <p role="status">تعذّر عرض الفئات الآن. يمكنك تصفّح السوق.</p>}
      <div className={s.grid} data-home-reveal-group>
        {tiles.map(({ slug, label, Icon, href, photo }) => {
          return (
            <Link prefetch={false} key={slug || "more"} href={href} className={s.tile} data-home-reveal>
              <span className={s.media}>
                {photo ? (
                  <Image
                    src={photo}
                    alt=""
                    fill
                    loading="lazy"
                    sizes="(max-width: 767px) 50vw, (max-width: 900px) 33vw, 25vw"
                    className={`${s.photo} ${s.photoTone}`}
                    data-category-photo={slug}
                  />
                ) : (
                  <Icon size={36} strokeWidth={1.4} className={s.icon} aria-hidden="true" />
                )}
              </span>
              <span className={s.row}>
                <span className={s.label}>{label}</span>
                <ArrowLeft size={18} strokeWidth={1.9} className={s.arrow} aria-hidden="true" />
              </span>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
