import type { Metadata } from "next";
import EnglishPaymentSettings from "@/components/i18n/seller-payment-settings/EnglishPaymentSettings";
export const metadata:Metadata={title:"Checkout payment settings"};
export default function Page(){return <EnglishPaymentSettings/>;}
