"use client";

import { useCallback, useEffect, useState, type ReactNode } from "react";
import { api, ApiError } from "@/lib/api-client";
import { isEnglishStoreName, literalStoreName } from "@/lib/i18n/store-name-en";
import { StallImages } from "./StallImages";
import s from "@/app/en/seller/seller.module.css";
import local from "./settings.module.css";

type PublicInfo = {
  storyAr: string | null;
  storyTags: string[];
  videoUrl: string | null;
  workingHours: string | null;
  licenseNumber: string | null;
  deliveryPartner: string | null;
  paymentMethods: string[];
  returnPolicyDays: number | null;
};
type Store = {
  slug: string;
  nameAr: string;
  nameEn: string | null;
  shortDesc: string | null;
  city: string | null;
  whatsapp: string | null;
  logo: string | null;
  coverImage: string | null;
  pickupEnabled: boolean;
  latitude: number | null;
  longitude: number | null;
  publicInfo: PublicInfo | null;
};
type Result = { message: string; error?: boolean };

function failed(err: unknown): Result {
  const status = err instanceof ApiError ? err.status : 0;
  const message = status === 401 ? "Your session expired. Sign in and try again."
    : status === 403 || status === 404 ? "You don’t have access to update this stall."
    : status === 400 || status === 422 ? "Check the details and try again."
    : "Changes couldn’t be saved. Try again.";
  return { message, error: true };
}

function Section({ id, title, description, children }: { id: string; title: string; description: string; children: ReactNode }) {
  return <section id={id} className={s.panel} aria-labelledby={id + "-title"}>
    <h2 id={id + "-title"} className={local.title}>{title}</h2>
    <p className={s.intro}>{description}</p>
    {children}
  </section>;
}

function Save({ pending, disabled, result, label }: { pending: boolean; disabled?: boolean; result: Result | null; label: string }) {
  return <div className={s.actions}>
    <button className={s.primary} type="submit" disabled={pending || disabled}>{pending ? "Saving…" : label}</button>
    {result && <p role={result.error ? "alert" : "status"} className={result.error ? s.alert : local.success}>{result.message}</p>}
  </div>;
}

function useSave(url: string) {
  const [pending, setPending] = useState(false);
  const [result, setResult] = useState<Result | null>(null);
  async function save(changes: Record<string, unknown>) {
    setPending(true);
    setResult(null);
    try {
      await api.patch(url, changes);
      setResult({ message: "Changes saved." });
      return true;
    } catch (error) {
      setResult(failed(error));
      return false;
    } finally {
      setPending(false);
    }
  }
  return { pending, result, setResult, save };
}

function Identity({ store, url }: { store: Store; url: string }) {
  const [baseline, setBaseline] = useState({ nameAr: store.nameAr, nameEn: store.nameEn?.trim() || "", shortDesc: store.shortDesc ?? "", city: store.city ?? "", whatsapp: store.whatsapp ?? "" });
  const [form, setForm] = useState(baseline);
  const [translating, setTranslating] = useState(false);
  const [translation, setTranslation] = useState("");
  const { pending, result, setResult, save } = useSave(url);
  const change = (key: keyof typeof form, value: string) => setForm(previous => ({ ...previous, [key]: value }));
  async function suggest() {
    setTranslation("");
    setTranslating(true);
    try {
      const title = form.nameAr.trim();
      const suggestion = literalStoreName(title) ?? (await api.post<{ title: string }>("/api/ai/translate", { title, from: "ar", to: "en", purpose: "store-name" })).title;
      if (typeof suggestion !== "string" || !isEnglishStoreName(suggestion)) throw new Error("No suggestion");
      change("nameEn", suggestion.trim());
      setTranslation("Review or edit the suggestion before saving.");
    } catch { setTranslation("No suggestion is available now. You can enter the name yourself."); }
    finally { setTranslating(false); }
  }
  return <Section id="identity" title="Stall profile" description="Update the name and bio shoppers see, along with your public contact details. Your stall link stays the same.">
    <form className={s.form} onSubmit={async event => {
      event.preventDefault();
      const values = { nameAr: form.nameAr.trim(), nameEn: form.nameEn.trim(), shortDesc: form.shortDesc.trim(), city: form.city.trim(), whatsapp: form.whatsapp.trim() };
      if (values.nameAr.length < 2 || !values.city) { setResult({ message: "Enter an Arabic stall name and a city.", error: true }); return; }
      if (values.nameEn !== baseline.nameEn && values.nameEn && !isEnglishStoreName(values.nameEn)) {
        setResult({ message: "Use an English name between 2 and 100 characters.", error: true }); return;
      }
      if (values.whatsapp !== baseline.whatsapp && !/^\+?9665\d{8}$/.test(values.whatsapp)) {
        setResult({ message: baseline.whatsapp && !values.whatsapp ? "The current WhatsApp number can be replaced, but not removed here." : "Enter a Saudi mobile number such as +9665XXXXXXXX.", error: true }); return;
      }
      const changes: Record<string, unknown> = {};
      for (const key of Object.keys(values) as (keyof typeof values)[]) {
        if (values[key] !== baseline[key]) changes[key] = values[key] || null;
      }
      if (!Object.keys(changes).length) { setResult({ message: "No changes to save." }); return; }
      if (await save(changes)) { setForm(values); setBaseline(values); }
    }}>
      <fieldset className={local.fields} disabled={pending || translating}>
        <legend>Identity and contact</legend>
        <label>Stall name in Arabic<input value={form.nameAr} onChange={e => change("nameAr", e.target.value)} required minLength={2} maxLength={100} dir="rtl" lang="ar" /></label>
        <label>Stall name in English (optional)<input value={form.nameEn} onChange={e => change("nameEn", e.target.value)} maxLength={100} dir="ltr" lang="en" /></label>
        <div className={s.actions}><button className={s.secondary} type="button" disabled={form.nameAr.trim().length < 2} onClick={() => void suggest()}>{translating ? "Finding a suggestion…" : "Suggest an English name"}</button></div>
        <small role="status">{translation}</small>
        <label>Short bio<textarea value={form.shortDesc} onChange={e => change("shortDesc", e.target.value)} maxLength={160} rows={2} dir="auto" /></label>
        <small>Up to 160 characters. The English storefront may translate Arabic text when a translation is available.</small>
        <label>City<input value={form.city} onChange={e => change("city", e.target.value)} maxLength={50} required dir="auto" /></label>
        <label>WhatsApp number<input value={form.whatsapp} onChange={e => change("whatsapp", e.target.value)} type="tel" dir="ltr" maxLength={13} placeholder="+9665XXXXXXXX" /></label>
      </fieldset>
      <Save pending={pending} disabled={translating} result={result} label="Save stall profile" />
    </form>
  </Section>;
}

function parseList(input: string) {
  return [...new Set(input.split(/[,،\n]/).map(value => value.trim()).filter(Boolean))];
}

function PublicDetails({ info, url }: { info: PublicInfo | null; url: string }) {
  const [baseline, setBaseline] = useState({
    storyAr: info?.storyAr ?? "", videoUrl: info?.videoUrl ?? "", storyTags: info?.storyTags?.join(", ") ?? "",
    workingHours: info?.workingHours ?? "", licenseNumber: info?.licenseNumber ?? "", deliveryPartner: info?.deliveryPartner ?? "",
    paymentMethods: info?.paymentMethods?.join(", ") ?? "", returnPolicyDays: info?.returnPolicyDays != null ? String(info.returnPolicyDays) : "",
  });
  const [form, setForm] = useState(baseline);
  const { pending, result, setResult, save } = useSave(url + "/public-info");
  const change = (key: keyof typeof form, value: string) => setForm(previous => ({ ...previous, [key]: value }));
  return <Section id="story" title="Story and public details" description="Tell shoppers about your stall and publish useful information about hours, payment options and returns. These details don’t change how checkout or delivery rates work.">
    <form className={s.form} onSubmit={async event => {
      event.preventDefault();
      const tagsChanged = form.storyTags !== baseline.storyTags;
      const methodsChanged = form.paymentMethods !== baseline.paymentMethods;
      const storyTags = tagsChanged ? parseList(form.storyTags) : [];
      const paymentMethods = methodsChanged ? parseList(form.paymentMethods) : [];
      if (storyTags.length > 10 || storyTags.some(tag => tag.length > 30)) { setResult({ message: "Use up to 10 story tags, no more than 30 characters each.", error: true }); return; }
      if (paymentMethods.length > 8 || paymentMethods.some(method => method.length > 20)) { setResult({ message: "Use up to 8 payment labels, no more than 20 characters each.", error: true }); return; }
      const values = { ...form, storyTags: tagsChanged ? storyTags.join(", ") : baseline.storyTags, paymentMethods: methodsChanged ? paymentMethods.join(", ") : baseline.paymentMethods };
      const changes: Record<string, unknown> = {};
      for (const key of Object.keys(values) as (keyof typeof values)[]) {
        const value = values[key].trim();
        if (value === baseline[key].trim()) continue;
        if (key === "returnPolicyDays" && value === "") { setResult({ message: "Enter a return period from 0 to 90 days. An existing period can’t be removed here.", error: true }); return; }
        changes[key] = key === "returnPolicyDays" ? Number(value) : key === "storyTags" ? storyTags : key === "paymentMethods" ? paymentMethods : value;
      }
      if (!Object.keys(changes).length) { setResult({ message: "No changes to save." }); return; }
      if (await save(changes)) { setForm(values); setBaseline(values); }
    }}>
      <fieldset className={local.fields} disabled={pending}>
        <legend>Storefront information</legend>
        <label>Stall story in Arabic<textarea value={form.storyAr} onChange={e => change("storyAr", e.target.value)} maxLength={2000} rows={5} lang="ar" dir="rtl" /></label>
        <label>Story tags<input value={form.storyTags} onChange={e => change("storyTags", e.target.value)} dir="auto" /></label>
        <small>Separate up to 10 tags with commas.</small>
        <label>Stall video link<input value={form.videoUrl} onChange={e => change("videoUrl", e.target.value)} type="url" placeholder="https://…" /></label>
        <label>Opening hours<input value={form.workingHours} onChange={e => change("workingHours", e.target.value)} maxLength={100} dir="auto" /></label>
        <label>Public license number<input value={form.licenseNumber} onChange={e => change("licenseNumber", e.target.value)} maxLength={50} /></label>
        <label>Public delivery partner name<input value={form.deliveryPartner} onChange={e => change("deliveryPartner", e.target.value)} maxLength={60} dir="auto" /></label>
        <label>Displayed payment methods<input value={form.paymentMethods} onChange={e => change("paymentMethods", e.target.value)} dir="auto" /></label>
        <small>Separate up to 8 labels with commas. This does not enable payment methods at checkout.</small>
        <label>Return period in days<input value={form.returnPolicyDays} onChange={e => change("returnPolicyDays", e.target.value)} type="number" min={0} max={90} step={1} /></label>
      </fieldset>
      <Save pending={pending} result={result} label="Save public details" />
    </form>
  </Section>;
}

function Pickup({ store, url }: { store: Store; url: string }) {
  const [form, setForm] = useState({ pickupEnabled: store.pickupEnabled, latitude: store.latitude == null ? "" : String(store.latitude), longitude: store.longitude == null ? "" : String(store.longitude) });
  const [locating, setLocating] = useState(false);
  const [locationNote, setLocationNote] = useState("");
  const { pending, result, setResult, save } = useSave(url);
  function useDeviceLocation() {
    if (!navigator.geolocation) { setLocationNote("This browser can’t share your location. Enter the coordinates manually."); return; }
    setLocating(true);
    setLocationNote("");
    navigator.geolocation.getCurrentPosition(({coords}) => {
      setForm(previous => ({ ...previous, latitude: String(coords.latitude), longitude: String(coords.longitude) }));
      setLocationNote("Location added to the form. Save to apply it.");
      setLocating(false);
    }, () => {
      setLocationNote("Your location couldn’t be found. Check browser permissions or enter coordinates.");
      setLocating(false);
    }, { timeout: 10000 });
  }
  return <Section id="pickup" title="Pickup at your stall" description="Offer local pickup when shoppers place an order. If enabled, shoppers may see this location, so use a pickup point you’re comfortable sharing.">
    <form className={s.form} onSubmit={async event => {
      event.preventDefault();
      const { latitude, longitude, pickupEnabled } = form;
      const coordinates = latitude !== "" && longitude !== "";
      if ((pickupEnabled || !!latitude || !!longitude) && !coordinates) {
        setResult({ message: "Enter both latitude and longitude to save a pickup location.", error: true }); return;
      }
      if (coordinates && (!Number.isFinite(Number(latitude)) || !Number.isFinite(Number(longitude)) || Math.abs(Number(latitude)) > 90 || Math.abs(Number(longitude)) > 180)) {
        setResult({ message: "Enter a latitude between −90 and 90 and a longitude between −180 and 180.", error: true }); return;
      }
      await save({ pickupEnabled, ...(coordinates ? { latitude: Number(latitude), longitude: Number(longitude) } : {}) });
    }}>
      <fieldset className={local.fields} disabled={pending || locating}>
        <legend>Pickup location</legend>
        <label className={local.checkbox}><input type="checkbox" checked={form.pickupEnabled} onChange={e => setForm({ ...form, pickupEnabled: e.target.checked })} /> Allow pickup at my stall</label>
        <div className={local.coordinates}>
          <label>Latitude<input value={form.latitude} onChange={e => setForm({ ...form, latitude: e.target.value })} type="number" min={-90} max={90} step="any" /></label>
          <label>Longitude<input value={form.longitude} onChange={e => setForm({ ...form, longitude: e.target.value })} type="number" min={-180} max={180} step="any" /></label>
        </div>
        <small>Disabling pickup keeps the saved coordinates for later.</small>
        <div className={s.actions}><button className={s.secondary} type="button" onClick={useDeviceLocation}>{locating ? "Finding your location…" : "Use my device location"}</button></div>
        {locationNote && <small role="status">{locationNote}</small>}
      </fieldset>
      <Save pending={pending} disabled={locating} result={result} label="Save pickup settings" />
    </form>
  </Section>;
}

export default function EnglishSellerSettings() {
  const [store, setStore] = useState<Store | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    let active = true;
    api.get<{ store: Store }>("/api/dashboard/store")
      .then(data => { if (active) setStore(data.store); })
      .catch(() => { if (active) setLoadError(true); });
    return () => { active = false; };
  }, [retry]);
  const changeImage = useCallback((field: "logo" | "coverImage", url: string) => {
    setStore(previous => previous ? { ...previous, [field]: url } : previous);
  }, []);
  const stallLoaded = !!store;
  useEffect(() => {
    if (!stallLoaded || !["#identity", "#story", "#images", "#pickup"].includes(window.location.hash)) return;
    document.getElementById(window.location.hash.slice(1))?.scrollIntoView();
  }, [stallLoaded]);
  const endpoint = store ? "/api/stores/" + encodeURIComponent(store.slug) : null;
  return <>
    <header className={s.panel}>
      <h1 className={s.heading}>Stall settings</h1>
      <p className={s.intro}>Manage how shoppers see your stall and where they can pick up their orders.</p>
      {store && <div className={s.actions}>
        <a className={s.secondary} href={"/en/store/" + encodeURIComponent(store.slug)}>View your English storefront</a>
        <a className={s.secondary} href="#pickup">Jump to pickup</a>
        <a className={s.secondary} href="/en/seller/settings/payments">Checkout payment settings</a>
      </div>}
    </header>
    {loadError ? <section className={s.panel}><p role="alert">We couldn’t load your stall settings.</p><button type="button" className={s.secondary} onClick={() => { setLoadError(false); setRetry(value => value + 1); }}>Try again</button></section>
      : !store || !endpoint ? <p className={s.panel} role="status">Loading stall settings…</p> : <>
        <Identity store={store} url={endpoint} />
        <Section id="images" title="Logo and cover image" description="Choose images that help shoppers recognize your stall. Each successful upload updates your storefront.">
          <StallImages store={store} onImageSaved={changeImage} />
        </Section>
        <PublicDetails info={store.publicInfo} url={endpoint} />
        <Pickup store={store} url={endpoint} />
      </>}
  </>;
}
