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
import { useMarketCategories } from "@/components/categories/useMarketCategories";
import { homeImages } from "./homeImages";
import Skeleton from "@/components/ui/Skeleton";
import s from "./categories.module.css";

const ICONS: Record<string, LucideIcon> = { dates: Palmtree, honey: Droplet, "oud-perfumes": FlaskConical, "abayas-accessories": Shirt, "home-decor": Home, "natural-products": Leaf, kitchen: ChefHat };

export default function CategoryNav() {
  const { categories, loading, error, reload } = useMarketCategories();
  const tiles = [
    ...categories.map(category => ({ slug: category.slug, label: category.slug === "home-decor" && category.nameAr === "أزياء وديكور منزلي" ? "ديكور منزلي" : category.nameAr, Icon: ICONS[category.slug] ?? Tags, photo: category.image?.startsWith("/images/categories/") ? category.image : homeImages.categories[category.slug], href: `/marketplace?category=${encodeURIComponent(category.slug)}` })),
    { slug: "", label: "المزيد", Icon: MoreHorizontal, photo: undefined, href: "/marketplace" },
  ];
  return (
    <section
      aria-labelledby="categories-heading"
      className={s.section}
      style={{ ...uiVars, maxWidth: t.layout.containerMaxWidth }}
    >
      <h2 data-home-reveal id="categories-heading" className={s.title} style={{ fontFamily: t.typography.fontFamily.display }}>
        تسوّق حسب الفئة
      </h2>

      {error && !loading && <p role="alert">تعذّر تحميل الفئات. <button type="button" onClick={reload}>إعادة المحاولة</button></p>}
      <div className={s.grid} aria-busy={loading} aria-label={loading ? "تحميل الفئات" : undefined} data-home-reveal-group>
        {loading ? Array.from({ length: 4 }, (_, i) => <div key={i} aria-hidden="true" className={s.tile}><Skeleton height={84} /><Skeleton height={18} width="75%" /></div>) : tiles.map(({ slug, label, Icon, href, photo }) => {
          return (
            <Link prefetch={false} key={slug || "more"} href={href} className={s.tile} data-home-reveal>
              <span className={s.media}>
                {photo ? (
                  <Image
                    src={photo}
                    alt=""
                    fill
                    sizes="(max-width: 767px) 50vw, (max-width: 900px) 33vw, 25vw"
                    className={s.photo}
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
