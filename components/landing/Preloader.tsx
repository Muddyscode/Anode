/** A short preloader: the mark draws its ring, then the screen lifts away. CSS only, under a second. */
export function Preloader() {
  return (
    <div aria-hidden="true" className="ds-preloader fixed inset-0 z-50 flex items-center justify-center bg-ground">
      <svg width="64" height="64" viewBox="0 0 44 44">
        <circle className="ds-preloader-ring" cx="19" cy="19" r="13" fill="none" stroke="var(--ink)" strokeWidth="4" pathLength={100} />
        <line x1="28.5" y1="28.5" x2="33" y2="33" stroke="var(--ink)" strokeWidth="3" strokeLinecap="round" />
        <rect className="ds-preloader-anode" x="31" y="31" width="11" height="11" rx="2.5" fill="var(--cobalt)" />
      </svg>
    </div>
  );
}
