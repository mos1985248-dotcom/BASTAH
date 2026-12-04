import type { ReactNode } from "react";
import { t } from "@/theme";
import s from "./market.module.css";

// Shared heading keeps the mobile ornament, welcome and typography identical.
export default function WalkwayHeading({ id, titleClassName, desktopDescription, english = false }: {
  id: string;
  english?: boolean;
  titleClassName: string;
  desktopDescription?: ReactNode;
}) {
  return (
    <div className={s.walkwayHeading}>
      <div className={s.walkwayHeadingOrnament} aria-hidden="true">
        <svg viewBox="0 0 192 24" fill="none" focusable="false">
          <path d="M1 13H53L61 5L69 13H77M115 13H123L131 5L139 13H191" className={s.ornamentLine}/>
          <path d="M53 13L61 21L69 13M123 13L131 21L139 13" className={s.ornamentGold}/>
          <path d="M82 17V11Q89 4 96 1Q103 4 110 11V17" className={s.ornamentLine}/>
          <path d="M88 17V12L96 6L104 12V17" className={s.ornamentGold}/>
          <path d="M96 13L100 17L96 21L92 17Z" className={s.ornamentDiamond}/>
          <path d="M37 10L40 13L37 16L34 13Z M155 10L158 13L155 16L152 13Z" className={s.ornamentDiamond}/>
        </svg>
      </div>
      <h2 id={id} className={`${titleClassName} ${s.walkwayHeadingTitle}`} style={english ? undefined : { fontFamily: t.typography.fontFamily.display }}>
        {english ? "Stall walkway" : "ممشى البسطات"}
      </h2>
      <p className={s.walkwayWelcome}>{english ? "Take a stroll and see what catches your eye." : "يا هلا.. مرّ على البسطات وشوف اللي يطيب خاطرك"}</p>
      {desktopDescription && <div className={s.walkwayDesktopDescription}>{desktopDescription}</div>}
    </div>
  );
}
