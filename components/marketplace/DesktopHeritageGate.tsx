import s from "./market.module.css";

// Shared wide entrance for the home and marketplace desktop walkways.
export default function DesktopHeritageGate({ welcome = "حيّاك في ممشى بسطاتنا" }: { welcome?: string } = {}) {
  return (
    <div className={s.desktopGate}>
      <svg viewBox="0 0 960 146" preserveAspectRatio="none" className={s.desktopGateArt} aria-hidden="true" focusable="false">
        <path d="M1 145V55h19V43h20v12h20V43h20v102z M880 145V43h20v12h20V43h20v12h19v90z" className={s.gatePillar}/>
        <path d="M75 102Q480 -64 885 102" className={s.desktopGateArchEdge}/>
        <path d="M75 102Q480 -64 885 102" className={s.desktopGateArch}/>
        {Array.from({length: 11}, (_, i) => {
          const x = 110 + i * 74;
          const y = 102 - 166 * ((x - 75) / 810) * (1 - (x - 75) / 810) * 2;
          return <g key={i} transform={`translate(${x} ${y})`}>
            <path d="M-11 -18v-12h22v12" className={s.gateCrown}/>
            <path d="M-10 -4h20L0 9z" className={s.gatePattern}/>
          </g>;
        })}
        {[40, 920].map(x => <g key={x} transform={`translate(${x} 78)`}>
          <circle cy="21" r="23" className={s.lanternGlow}/>
          <path d="M0-15v12M-12 6 0-3 12 6l-3 28h-18z M-10 36h20" className={s.lanternFrame}/>
          <path d="M-6 9h12l-2 21h-8z" className={s.lanternLight}/>
        </g>)}
        <path d="M352 35v35M608 35v35" className={s.gateChains}/>
      </svg>
      <div className={s.desktopWelcomeSign}>{welcome}</div>
    </div>
  );
}
