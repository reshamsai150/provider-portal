const svgProps = {
  width: 18,
  height: 18,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.75,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': true,
};

export const CheckIcon = ({ size = 14 }) => (
  <svg {...svgProps} width={size} height={size} strokeWidth={2.2}>
    <path d="M20 6 9 17l-5-5" />
  </svg>
);

export const CameraIcon = ({ size = 18 }) => (
  <svg {...svgProps} width={size} height={size}>
    <path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z" />
    <circle cx="12" cy="13" r="3" />
  </svg>
);

export const UploadIcon = ({ size = 20 }) => (
  <svg {...svgProps} width={size} height={size}>
    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
    <polyline points="17 8 12 3 7 8" />
    <line x1="12" y1="3" x2="12" y2="15" />
  </svg>
);

export const FilePdfIcon = ({ size = 20 }) => (
  <svg {...svgProps} width={size} height={size}>
    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
    <polyline points="14 2 14 8 20 8" />
    <line x1="9" y1="15" x2="15" y2="15" />
    <line x1="9" y1="11" x2="11" y2="11" />
  </svg>
);

export const FileImageIcon = ({ size = 20 }) => (
  <svg {...svgProps} width={size} height={size}>
    <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
    <circle cx="8.5" cy="8.5" r="1.5" />
    <polyline points="21 15 16 10 5 21" />
  </svg>
);

export const UserIcon = ({ size = 18 }) => (
  <svg {...svgProps} width={size} height={size}>
    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
    <circle cx="12" cy="7" r="4" />
  </svg>
);

export const BriefcaseIcon = ({ size = 18 }) => (
  <svg {...svgProps} width={size} height={size}>
    <rect x="2" y="7" width="20" height="14" rx="2" ry="2" />
    <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16" />
  </svg>
);

export const MapPinIcon = ({ size = 18 }) => (
  <svg {...svgProps} width={size} height={size}>
    <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
    <circle cx="12" cy="10" r="3" />
  </svg>
);

export const ShieldCheckIcon = ({ size = 18 }) => (
  <svg {...svgProps} width={size} height={size}>
    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
    <path d="m9 12 2 2 4-4" />
  </svg>
);

export const TrashIcon = ({ size = 16 }) => (
  <svg {...svgProps} width={size} height={size}>
    <polyline points="3 6 5 6 21 6" />
    <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
  </svg>
);

/** Friendly, minimal illustration of a service provider with a tool bag for the welcome screen. */
export function ProviderWelcomeIllustration() {
  return (
    <svg
      className="welcome-illustration"
      viewBox="0 0 280 200"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label="Service provider with a tool bag"
    >
      {/* Soft blush backdrop */}
      <circle cx="140" cy="104" r="78" fill="var(--accent-soft)" />
      <rect x="44" y="166" width="192" height="2" rx="1" fill="var(--line)" />

      {/* Verification badge floating top-right */}
      <rect x="182" y="34" width="66" height="34" rx="10" fill="var(--card)" stroke="var(--line)" strokeWidth="1.5" />
      <circle cx="198" cy="51" r="8" fill="var(--success-bg)" />
      <path d="M194.5 51l2.2 2.2 4.3-4.4" stroke="var(--success)" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="212" y="47" width="24" height="3.5" rx="1.75" fill="var(--ink)" opacity="0.75" />
      <rect x="212" y="53.5" width="16" height="2.5" rx="1.25" fill="var(--muted)" opacity="0.6" />

      {/* Provider figure */}
      {/* Legs */}
      <path d="M118 134v32M138 134v32" stroke="var(--ink)" strokeWidth="8" strokeLinecap="round" />
      {/* Torso / work shirt */}
      <path d="M104 92c0-10 8-17 18-17h12c10 0 18 7 18 17v42h-48V92z" fill="var(--accent)" />
      {/* Collar / pocket detail */}
      <path d="M122 75l6 10 6-10" stroke="#fff" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" opacity="0.9" />
      <rect x="134" y="96" width="10" height="8" rx="2" fill="#fff" opacity="0.25" />

      {/* Head & cap */}
      <circle cx="128" cy="55" r="15" fill="#F3C6AE" />
      <path d="M113 52c0-9 7-15 15-15s15 6 15 15H113z" fill="var(--ink)" />
      <path d="M112 52h35" stroke="var(--accent)" strokeWidth="3.5" strokeLinecap="round" />

      {/* Right arm holding tool bag */}
      <path d="M150 92l16 24" stroke="#F3C6AE" strokeWidth="7" strokeLinecap="round" />

      {/* Tool bag */}
      <rect x="152" y="118" width="46" height="34" rx="7" fill="var(--card)" stroke="var(--ink)" strokeWidth="2" />
      <path d="M167 118v-5a4 4 0 0 1 4-4h8a4 4 0 0 1 4 4v5" stroke="var(--ink)" strokeWidth="2" strokeLinecap="round" />
      <path d="M152 130h46" stroke="var(--line)" strokeWidth="1.75" />
      <rect x="171" y="127" width="8" height="6" rx="1.5" fill="var(--accent)" />
    </svg>
  );
}
