import { Suspense } from "react";
import EnglishTerms from "@/components/i18n/EnglishTerms";
export default function Page(){return <Suspense fallback={<p>Loading…</p>}><EnglishTerms/></Suspense>}
