// app/dashboard/products/[id]/edit/page.tsx — المنطق كما كان حرفياً؛ التغيير في التخطيط والعرض فقط.
"use client";
import { useEffect, useRef, useState } from "react";
import { useParams } from "next/navigation";
import { AlertTriangle, ChevronRight } from "lucide-react";
import { api, ApiError } from "@/lib/api-client";
import ProductPricingCalculator from "@/components/dashboard/pricing/ProductPricingCalculator";
import { calculatePricing, type PricingInput } from "@/lib/pricing/product-pricing";
import { uiVars } from "@/components/ui/vars";
import ImageManagerCard from "@/components/dashboard/product-edit/ImageManagerCard";
import DetailsFormCard from "@/components/dashboard/product-edit/DetailsFormCard";
import StockReceiptsCard from "@/components/dashboard/product-edit/StockReceiptsCard";
import VariantsCard, { EditVariant } from "@/components/dashboard/product-edit/VariantsCard";
import { useProductTranslate } from "@/hooks/useProductTranslate";
import { EditProductImage } from "@/components/dashboard/product-edit/ProductImageTile";
import StoreSectionSelect from "@/components/dashboard/StoreSectionSelect";
import MarketCategorySelect from "@/components/dashboard/MarketCategorySelect";
import s from "@/components/dashboard/forms.module.css";

interface ProductDetail {
  id: string; nameAr: string; price: number; quantity: number; trackInventory: boolean; shortDescAr: string | null;
  storeSectionId: string | null; categoryId: string | null; status: string; productImages: EditProductImage[]; variants?: EditVariant[];
}

const emptyVariants: EditVariant[] = [];

interface SavedPricing {
  input: PricingInput;
  updatedAt: string;
}

export default function EditProductPage() {
  const { id } = useParams<{ id: string }>();
  return <ProductEditor key={id} id={id} />;
}

function ProductEditor({ id }: { id: string }) {
  const lastLoadedQuantity = useRef("");
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [savedPricing, setSavedPricing] = useState<SavedPricing | null>(null);
  const [pricing, setPricing] = useState<PricingInput | null>(null);
  const [vatRate, setVatRate] = useState<string | null>(null);
  const [pricingError, setPricingError] = useState("");
  const [pricingLoading, setPricingLoading] = useState(false);
  const pricingPending = useRef(false);
  const [product, setProduct] = useState<ProductDetail | null>(null);
  const [form, setForm] = useState({ nameAr: "", nameEn: "", price: "", quantity: "", shortDescAr: "", shortDescEn: "", storeSectionId: "", categoryId: "" });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [savingDetails, setSavingDetails] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [busyImageId, setBusyImageId] = useState<string | null>(null);

  const { translating, translateToEnglish } = useProductTranslate(
    form,
    (r) => setForm((p) => ({ ...p, ...r })),
    setError
  );

  const load = (updateForm = false) => {
    api
      .get<{ product: ProductDetail }>(`/api/products/${id}`)
      .then(({ product }) => {
        setProduct(product);
        const previousQuantity = lastLoadedQuantity.current;
        const currentQuantity = String(product.quantity);
        lastLoadedQuantity.current = currentQuantity;
        if (!updateForm) setForm(current => current.quantity === previousQuantity
          ? { ...current, quantity: currentQuantity } : current);
        if (updateForm) setForm({
          nameAr: product.nameAr,
          storeSectionId: product.storeSectionId ?? "",
          categoryId: product.categoryId ?? "",
          nameEn: (product as any).nameEn ?? "",
          price: String(product.price),
          quantity: String(product.quantity),
          shortDescAr: product.shortDescAr ?? "",
          shortDescEn: (product as any).shortDescEn ?? "",
        });
      })
      .catch((err) => setError(err instanceof ApiError ? err.message : "تعذّر تحميل المنتج"))
      .finally(() => setLoading(false));
  };

  const loadPricing = () => {
    if (pricingPending.current) return;
    pricingPending.current = true; setPricingLoading(true); setPricingError("");
    api.get<{ pricing: SavedPricing | null; vatRate: string }>(`/api/products/${id}/pricing`)
      .then(({ pricing, vatRate }) => {
        setSavedPricing(pricing);
        setVatRate(vatRate);
      })
      .catch((err) => setPricingError(err instanceof ApiError ? err.message : "تعذّر تحميل بيانات التسعير"))
      .finally(() => { pricingPending.current = false; setPricingLoading(false); });
  };

  useEffect(() => {
    load(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const hasVariants = (product?.variants?.length ?? 0) > 0;

  const saveDetails = async () => {
    if (pricing && "error" in calculatePricing(pricing, form.price)) {
      setError("صحّح مدخلات حاسبة التسعير أو تجاهل تغييراتها قبل الحفظ.");
      return;
    }
    setSavingDetails(true);
    setError("");
    try {
      await api.patch(`/api/products/${id}`, {
        pricing: pricing ?? undefined,
        nameAr: form.nameAr,
        categoryId: form.categoryId && form.categoryId !== product?.categoryId ? form.categoryId : undefined,
        storeSectionId: form.storeSectionId === (product?.storeSectionId ?? "") ? undefined : form.storeSectionId || null,
        nameEn: form.nameEn || undefined,
        price: Number(form.price),
        quantity: hasVariants || form.quantity === lastLoadedQuantity.current ? undefined : Number(form.quantity),
        shortDescAr: form.shortDescAr || undefined,
        shortDescEn: form.shortDescEn || undefined,
      });
      if (pricing) {
        setSavedPricing({ input: pricing, updatedAt: savedPricing?.updatedAt ?? "" });
        loadPricing();
        setPricing(null);
      }
      load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "تعذّر حفظ التعديلات");
    } finally {
      setSavingDetails(false);
    }
  };

  const handleFileSelected = async (file: File) => {
    setUploading(true);
    setError("");
    try {
      const fd = new FormData();
      fd.append("productId", id);
      fd.append("file", file);
      const res = await fetch("/api/uploads/products", { method: "POST", body: fd });
      const body = await res.json();
      if (!res.ok) throw new Error(body?.error ?? "فشل رفع الصورة");
      load();
    } catch (err: any) {
      setError(err.message ?? "تعذّر رفع الصورة");
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const setCover = async (imageId: string) => {
    setBusyImageId(imageId);
    try {
      await api.patch(`/api/uploads/products/${imageId}`, { isCover: true });
      load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "تعذّر تعيين الغلاف");
    } finally {
      setBusyImageId(null);
    }
  };

  const moveImage = async (image: EditProductImage, direction: -1 | 1) => {
    const newPosition = image.position + direction;
    if (newPosition < 0 || !product) return;
    setBusyImageId(image.id);
    try {
      await api.patch(`/api/uploads/products/${image.id}`, { position: newPosition });
      load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "تعذّر تغيير الترتيب");
    } finally {
      setBusyImageId(null);
    }
  };

  const deleteImage = async (imageId: string) => {
    if (!confirm("حذف هذه الصورة نهائياً؟")) return;
    setBusyImageId(imageId);
    try {
      await api.delete(`/api/uploads/products/${imageId}`);
      load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "تعذّر حذف الصورة");
    } finally {
      setBusyImageId(null);
    }
  };

  const wrap = (children: React.ReactNode) => <div className={s.page} style={uiVars}>{children}</div>;

  if (loading) return wrap(<p className={s.state} role="status">جاري التحميل...</p>);
  if (!product) {
    return wrap(
      <p className={s.err} role="alert">
        <AlertTriangle size={16} strokeWidth={1.8} aria-hidden="true" />
        {error}
      </p>,
    );
  }

  const sortedImages = [...product.productImages].sort((a, b) => a.position - b.position);

  return wrap(
    <>
      <a href="/dashboard/products" className={s.back}>
        <ChevronRight size={15} strokeWidth={2} aria-hidden="true" />
        رجوع لمنتجاتي
      </a>
      <div className={s.head}>
        <div>
          <h1 className={s.title}>تعديل المنتج</h1>
          <p className={s.sub}>{product.nameAr}</p>
        </div>
      </div>

      {error && <p className={s.err} role="alert" style={{ marginBottom: 14 }}>{error}</p>}

      <div className={s.layout}>
        <div className={s.col}>
          <DetailsFormCard
            form={form}
            onChange={(k, v) => setForm((p) => ({ ...p, [k]: v }))}
            onTranslate={translateToEnglish}
            translating={translating}
            onSave={saveDetails}
            saving={savingDetails}
            quantityLocked={hasVariants}
          >
            <MarketCategorySelect value={form.categoryId} onChange={(value) => setForm(previous => ({ ...previous, categoryId: value }))} disabled={savingDetails} />
            <StoreSectionSelect value={form.storeSectionId} onChange={(value) => setForm((previous) => ({ ...previous, storeSectionId: value }))} disabled={savingDetails} />
            <ProductPricingCalculator
              productName={form.nameAr}
              categoryId={form.categoryId || null}
              vatRate={vatRate}
              onLoad={loadPricing}
              loadError={pricingError}
              loadingData={pricingLoading}
              value={pricing ?? savedPricing?.input ?? null}
              savedAt={savedPricing?.updatedAt}
              onChange={setPricing}
              price={form.price}
              onPrice={v => setForm(p => ({ ...p, price: v }))}
              disabled={savingDetails}
              dirty={pricing !== null}
            />

          </DetailsFormCard>
          <StockReceiptsCard productId={id} variants={product.variants ?? emptyVariants} quantity={product.quantity}
            canReceive={product.trackInventory && product.status !== "ARCHIVED"} onSaved={load} />
          <VariantsCard productId={id} variants={product.variants ?? emptyVariants} basePrice={product.price} onSaved={load} />
        </div>
        <div className={`${s.col} ${s.sticky}`}>
          <ImageManagerCard
            images={sortedImages}
            busyImageId={busyImageId}
            uploading={uploading}
            fileInputRef={fileInputRef}
            onMove={moveImage}
            onSetCover={setCover}
            onDelete={deleteImage}
            onFileSelected={handleFileSelected}
          />
        </div>
      </div>
    </>,
  );
}
