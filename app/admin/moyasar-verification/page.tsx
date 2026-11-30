import {requireRole} from "@/lib/auth";
import {redirect} from "next/navigation";
import MoyasarVerificationCode from "@/components/dashboard/payment-gateway/MoyasarVerificationCode";
import {uiVars} from "@/components/ui/vars";
import s from "@/components/dashboard/forms.module.css";
export const dynamic="force-dynamic";
export default async function PlatformVerificationPage(){
  try{await requireRole("SUPER_ADMIN");}catch{redirect("/login");}
  return <div style={uiVars} className={s.page}><h1 className={s.title}>توثيق ميسر — اشتراكات المنصة</h1><MoyasarVerificationCode endpoint="/api/admin/moyasar-verification-code"/></div>;
}
