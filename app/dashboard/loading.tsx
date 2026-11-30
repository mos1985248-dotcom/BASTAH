import { uiVars } from "@/components/ui/vars";
import s from "@/components/dashboard/forms.module.css";

export default function DashboardLoading() {
  return <div className={s.page} style={uiVars}><p className={s.state} role="status">جاري تحميل الصفحة…</p></div>;
}
