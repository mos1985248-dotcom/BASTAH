import { Suspense } from "react";
import EnglishAuth from "@/components/i18n/EnglishAuth";
export default function Page(){return <Suspense fallback={<p>Loading…</p>}><EnglishAuth register/></Suspense>}
