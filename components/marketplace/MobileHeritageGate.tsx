import s from "./market.module.css";

// Same mobile entrance for home and marketplace.
export default function MobileHeritageGate({ welcome = "حيّاك في ممشى بسطاتنا" }: { welcome?: string } = {}) {
  return (
      <div className={s.heritageGate}>
        <svg viewBox="0 0 360 146" className={s.gateArt} aria-hidden="true" focusable="false">
          <path d="M0 146V52h12V41h12v11h12V40h12v106z M312 146V40h12v12h12V41h12v11h12v94z" className={s.gatePillar}/>
          <path d="M40 85Q180 -19 320 85" className={s.gateArchEdge}/>
          <path d="M40 85Q180 -19 320 85" className={s.gateArch}/>
          <path d="M42 56v-13l17-10v14 M75 34V19l18-7v15 M112 19V5l19-3v14 M170 13V0h20v13 M229 16V2l19 3v14 M267 27V12l18 7v15 M301 47V33l17 10v13" className={s.gateCrown}/>
          <path d="M49 69l14-10 2 17z M83 46l16-8-1 18z M119 31l16-5-3 17z M155 22l16-2-6 16z M205 22l-16-2 6 16z M241 31l-16-5 3 17z M277 46l-16-8 1 18z M311 69l-14-10-2 17z" className={s.gatePattern}/>
          {[25, 335].map(x => <g key={x} transform={`translate(${x} 74)`}>
            <circle cy="21" r="22" className={s.lanternGlow}/>
            <path d="M0-15v12M-12 6 0-3 12 6l-3 28h-18z M-10 36h20" className={s.lanternFrame}/>
            <path d="M-6 9h12l-2 21h-8z" className={s.lanternLight}/>
          </g>)}
          <path d="M118 44v25M242 44v25" className={s.gateChains}/>
        </svg>
        <div className={s.welcomeSign}>{welcome}</div>
      </div>
  );
}
