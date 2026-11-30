import Link from "next/link";
import Image from "next/image";
import s from "./auth.module.css";

export default function ReturnToBastah() {
  return <Link prefetch={false} href="/" className={s.returnHome}><Image src="/images/logo-icon.png" width={26} height={26} alt="" />العودة إلى بسطة مارت</Link>;
}
