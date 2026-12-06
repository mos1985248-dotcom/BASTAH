import DesktopHeritageGate from "./DesktopHeritageGate";
import MobileHeritageGate from "./MobileHeritageGate";
import s from "./market.module.css";

export default function HeritageEntrance({ english = false }: { english?: boolean }) {
  return (
    <div className={s.heritageEntrance}>
      <DesktopHeritageGate />
      <MobileHeritageGate />
      <div className={s.welcomeSign}>{english ? "Welcome to our souk" : "حيّاك في ممشى بسطاتنا"}</div>
    </div>
  );
}
