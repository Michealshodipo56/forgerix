export function LogoIcon({ size = 32 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none">
      <defs>
        <linearGradient id="logoGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#007BFF" />
          <stop offset="50%" stopColor="#00D2FF" />
          <stop offset="100%" stopColor="#8A2BE2" />
        </linearGradient>
      </defs>
      <polygon
        points="16,2 28,9 28,23 16,30 4,23 4,9"
        stroke="url(#logoGrad)"
        strokeWidth="1.5"
        fill="rgba(0,123,255,0.08)"
      />
      <polygon
        points="16,8 22,12 22,20 16,24 10,20 10,12"
        stroke="url(#logoGrad)"
        strokeWidth="1"
        fill="none"
        opacity="0.6"
      />
    </svg>
  );
}

export function OpenAILogo() {
  return (
    <svg className="" viewBox="0 0 100 24" height="22" fill="currentColor">
      <text x="0" y="18" fontSize="16" fontWeight="600" fontFamily="system-ui">
        OpenAI
      </text>
    </svg>
  );
}

export function GoogleCloudLogo() {
  return (
    <svg viewBox="0 0 140 24" height="22" fill="currentColor">
      <text x="0" y="18" fontSize="15" fontWeight="500" fontFamily="system-ui">
        Google Cloud
      </text>
    </svg>
  );
}

export function AWSLogo() {
  return (
    <svg viewBox="0 0 60 24" height="22" fill="currentColor">
      <text x="0" y="18" fontSize="18" fontWeight="700" fontFamily="system-ui" letterSpacing="1">
        aws
      </text>
    </svg>
  );
}

export function MicrosoftLogo() {
  return (
    <svg viewBox="0 0 110 24" height="22" fill="currentColor">
      <text x="0" y="18" fontSize="15" fontWeight="500" fontFamily="system-ui">
        Microsoft
      </text>
    </svg>
  );
}

export function NVIDIALogo() {
  return (
    <svg viewBox="0 0 90 24" height="22" fill="currentColor">
      <text x="0" y="18" fontSize="16" fontWeight="700" fontFamily="system-ui" letterSpacing="2">
        NVIDIA
      </text>
    </svg>
  );
}

export function StripeLogo() {
  return (
    <svg viewBox="0 0 70 24" height="22" fill="currentColor">
      <text x="0" y="18" fontSize="17" fontWeight="600" fontFamily="system-ui">
        stripe
      </text>
    </svg>
  );
}

export function NotionLogo() {
  return (
    <svg viewBox="0 0 70 24" height="22" fill="currentColor">
      <text x="0" y="18" fontSize="16" fontWeight="500" fontFamily="system-ui">
        Notion
      </text>
    </svg>
  );
}

export function RobotHead() {
  return (
    <svg viewBox="0 0 120 120" width="120" height="120" fill="none">
      <defs>
        <linearGradient id="robotGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#00D2FF" />
          <stop offset="100%" stopColor="#007BFF" />
        </linearGradient>
        <filter id="robotGlow">
          <feGaussianBlur stdDeviation="4" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>
      <ellipse cx="60" cy="95" rx="35" ry="8" fill="rgba(0,123,255,0.2)" />
      <rect
        x="30"
        y="35"
        width="60"
        height="55"
        rx="16"
        fill="url(#robotGrad)"
        opacity="0.9"
        filter="url(#robotGlow)"
      />
      <rect x="38" y="42" width="44" height="38" rx="10" fill="rgba(2,4,10,0.6)" />
      <circle cx="50" cy="58" r="6" fill="#00D2FF" />
      <circle cx="70" cy="58" r="6" fill="#00D2FF" />
      <rect x="52" y="70" width="16" height="4" rx="2" fill="#00D2FF" opacity="0.7" />
      <rect x="52" y="20" width="16" height="18" rx="4" fill="url(#robotGrad)" opacity="0.8" />
      <circle cx="60" cy="14" r="5" fill="#00D2FF" />
      <line x1="42" y1="35" x2="30" y2="25" stroke="#00D2FF" strokeWidth="2" />
      <line x1="78" y1="35" x2="90" y2="25" stroke="#00D2FF" strokeWidth="2" />
      <circle cx="28" cy="23" r="4" fill="#00D2FF" />
      <circle cx="92" cy="23" r="4" fill="#00D2FF" />
    </svg>
  );
}
