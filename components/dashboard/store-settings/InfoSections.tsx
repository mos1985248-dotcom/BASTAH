// components/dashboard/store-settings/InfoSections.tsx
// معلومات البسطة (واتساب، مدينة، فيديو) وقصة البسطة (نص وشارات الثقة).
import { BookOpen, Film, MapPin, MessageCircle, Sparkles, Store } from "lucide-react";
import f from "../forms.module.css";
import Panel from "./Panel";
import { Field, IconLabel, TagField } from "./fields";
import s from "./settings.module.css";
import type { StoreSettingsCtx } from "./useStoreSettings";

export function ContactSection({ ctx }: { ctx: StoreSettingsCtx }) {
  const { form, set, translateStoreName, translatingName, translationStatus, saving } = ctx;

  return (
    <Panel
      icon={Store}
      title="معلومات البسطة"
      description="المعلومات الأساسية التي تظهر للزوار والعملاء."
    >
      <div className={s.grid2}>
        <div className={s.full}>
          <Field
            label={<IconLabel icon={Store} text="اسم البسطة" />}
            value={form.nameAr}
            onChange={(value) => set("nameAr", value)}
            dir="rtl"
            placeholder="اسم بسطتك كما يظهر للعملاء"
          />
          <span className={s.note}>رابط بسطتك لا يتغير عند تعديل الاسم، فتبقى الروابط المشاركة تعمل.</span>
        </div>

        <div className={s.full}>
          <label className={f.fieldWrap} htmlFor="store-name-english">
            <span className={s.lblBlock}>اسم البسطة بالإنجليزية (اختياري)</span>
          </label>
          <div className={s.translationRow}>
            <input
              id="store-name-english"
              className={`${f.field} ${f.ltr}`}
              value={form.nameEn}
              onChange={(event) => set("nameEn", event.target.value)}
              maxLength={100}
              dir="ltr"
              lang="en"
              aria-describedby="store-name-english-hint"
              placeholder="Al Qassim Dates"
            />
            <button
              type="button"
              className={s.addBtn}
              onClick={() => void translateStoreName()}
              disabled={translatingName || saving || form.nameAr.trim().length < 2 || form.nameAr.trim().length > 100}
            >
              {translatingName ? "جاري الترجمة…" : "اقترح ترجمة حرفية"}
            </button>
          </div>
          <span id="store-name-english-hint" className={s.note}>الاقتراح لا يُنشر حتى تحفظه. يمكن تعديله يدويًا.</span>
          <span role="status" className={s.note}>{translationStatus}</span>
        </div>

        <label className={`${f.fieldWrap} ${s.full}`}>
          <span className={s.lblBlock}>نبذة البسطة (البايو)</span>
          <textarea
            className={`${f.field} ${f.area}`}
            value={form.shortDesc}
            onChange={(event) => set("shortDesc", event.target.value)}
            maxLength={160}
            rows={2}
            dir="rtl"
            placeholder="مثال: نقدم تمور القصيم من مزارع الأسرة."
          />
          <span className={s.note}>تظهر تحت اسم بسطتك للزوار. حتى 160 حرفًا.</span>
        </label>

        <Field
          label={<IconLabel icon={MessageCircle} text="واتساب البسطة" />}
          value={form.whatsapp}
          onChange={(value) => set("whatsapp", value)}
          dir="rtl"
          placeholder="+9665XXXXXXXX"
        />

        <Field
          label={<IconLabel icon={MapPin} text="المدينة" />}
          value={form.city}
          onChange={(value) => set("city", value)}
          dir="rtl"
          placeholder="بريدة"
        />

        <div className={s.full}>
          <Field
            label={<IconLabel icon={Film} text="فيديو البسطة — رابط" />}
            value={form.videoUrl}
            onChange={(value) => set("videoUrl", value)}
            dir="ltr"
            placeholder="https://youtube.com/..."
          />
          <span className={s.note}>أضف رابط YouTube أو Vimeo أو ملف فيديو MP4 عبر HTTPS ليظهر بجوار قصة البسطة.</span>
        </div>
      </div>
    </Panel>
  );
}

export function StorySection({ ctx }: { ctx: StoreSettingsCtx }) {
  const { form, set, tagInput, setTagInput, addTag, removeTag } = ctx;

  return (
    <Panel
      icon={BookOpen}
      title="قصة البسطة"
      description="عرّف العملاء بقصتك وشغفك والمنتجات التي تقدمها."
    >
      <label className={f.fieldWrap}>
        <span className={s.lblBlock}>
          <IconLabel icon={BookOpen} text="قصة الأسرة" />
        </span>
        <textarea
          value={form.storyAr}
          onChange={(event) => set("storyAr", event.target.value)}
          rows={5}
          placeholder="اكتب قصة بسطتك وشغف أسرتك..."
          className={`${f.field} ${f.area}`}
        />
      </label>

      <TagField
        label={<IconLabel icon={Sparkles} text="شارات الثقة" />}
        items={form.storyTags}
        onRemove={removeTag}
        inputValue={tagInput}
        onInputChange={setTagInput}
        onAdd={addTag}
        placeholder="مثال: صناعة يدوية"
      />
    </Panel>
  );
}
