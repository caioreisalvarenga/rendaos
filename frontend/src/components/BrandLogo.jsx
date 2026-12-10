export default function BrandLogo({ size = 36, showText = true, className = '', textClassName = '' }) {
  return (
    <span className={`brand brand-mark ${className}`.trim()} style={{ display: 'inline-flex', alignItems: 'center', gap: 10, textDecoration: 'none' }}>
      <svg width={size} height={size} viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" style={{ flexShrink: 0 }}>
        <defs>
          <linearGradient id="rendaos-g1" x1="0" y1="0" x2="48" y2="48" gradientUnits="userSpaceOnUse">
            <stop stopColor="#34D399" />
            <stop offset="1" stopColor="#4F8CFF" />
          </linearGradient>
          <linearGradient id="rendaos-g2" x1="10" y1="34" x2="38" y2="14" gradientUnits="userSpaceOnUse">
            <stop stopColor="#ECFDF7" stopOpacity="0.95" />
            <stop offset="1" stopColor="#FFFFFF" />
          </linearGradient>
        </defs>
        <rect x="2" y="2" width="44" height="44" rx="14" fill="url(#rendaos-g1)" />
        <path d="M14 31.5L20.2 24.2L25.3 28.1L33.5 17" stroke="url(#rendaos-g2)" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M28.5 17H33.5V22" stroke="url(#rendaos-g2)" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="14" cy="31.5" r="1.8" fill="#FFFFFF" fillOpacity="0.95" />
        <circle cx="20.2" cy="24.2" r="1.8" fill="#FFFFFF" fillOpacity="0.95" />
        <circle cx="25.3" cy="28.1" r="1.8" fill="#FFFFFF" fillOpacity="0.95" />
        <circle cx="33.5" cy="17" r="1.8" fill="#FFFFFF" fillOpacity="0.95" />
      </svg>
      {showText && <span className={textClassName} style={{ fontWeight: 800, letterSpacing: '-0.01em', color: 'var(--text)', lineHeight: 1 }}>Renda<span style={{ color: 'var(--primary-2)' }}>OS</span></span>}
    </span>
  );
}
