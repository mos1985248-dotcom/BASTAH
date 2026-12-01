// components/auth/reset-steps/DoneStep.tsx
import { CheckCircle2, ArrowLeft } from "lucide-react";
import s from "../auth.module.css";

export default function DoneStep({ onGoToLogin, sessionsRevoked }: { onGoToLogin: () => void; sessionsRevoked: boolean }) {
  return (
    <div className={s.step}>
      <div className={`${s.stepIcon} ${s.stepOk}`}>
        <CheckCircle2 size={34} strokeWidth={1.8} />
      </div>

      <h2 className={s.stepTitle}>تم تغيير كلمة المرور بنجاح</h2>
      <p className={s.stepText}>يمكنك الآن تسجيل الدخول باستخدام كلمة المرور الجديدة.</p>

      {!sessionsRevoked && <p role="alert" className={s.stepText}>تغيّرت كلمة المرور، لكن لم يتأكد إنهاء الجلسات الأخرى. أعد تسجيل الدخول وتواصل مع الدعم إذا لزم الأمر.</p>}
      <button type="button" onClick={onGoToLogin} className={s.btn}>
        تسجيل الدخول
        <ArrowLeft size={16} strokeWidth={2} />
      </button>
    </div>
  );
}
