import React from 'react';

export function SonixxLogoMark({className = 'w-8 h-8'}: {className?: string}) {
  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="sonixxS1" x1="4" y1="4" x2="32" y2="32" gradientUnits="userSpaceOnUse">
          <stop stopColor="#8E68FF" />
          <stop offset="1" stopColor="#5D32EE" />
        </linearGradient>
        <linearGradient id="sonixxS2" x1="6" y1="16" x2="30" y2="32" gradientUnits="userSpaceOnUse">
          <stop stopColor="#7248FA" />
          <stop offset="1" stopColor="#4B22D6" />
        </linearGradient>
      </defs>
      {/* Top layered S ribbon */}
      <path
        d="M11 6H27L24 12H13C11.343 12 10 13.343 10 15C10 16.657 11.343 18 13 18H23C27.418 18 31 21.582 31 26C31 26.6 30.92 27.18 30.78 27.74C29.4 24.4 26.15 22.2 22.3 22.2H12.5C8.358 22.2 5 18.842 5 14.7C5 9.895 8.895 6 13.7 6H11Z"
        fill="url(#sonixxS1)"
      />
      {/* Bottom layered S ribbon */}
      <path
        d="M14 14.2H24.5C28.642 14.2 32 17.558 32 21.7C32 26.505 28.105 30.4 23.3 30.4H9L12 24.4H23C24.657 24.4 26 23.057 26 21.4C26 19.743 24.657 18.4 23 18.4H13C8.582 18.4 5 14.818 5 10.4C5 9.8 5.08 9.22 5.22 8.66C6.6 12 9.85 14.2 14 14.2Z"
        fill="url(#sonixxS2)"
        opacity="0.92"
      />
      {/* Crisp highlight facet */}
      <rect x="13" y="6" width="11" height="2.4" rx="1" fill="#C4B0FF" opacity="0.65" />
    </svg>
  );
}

export function PixelSparkle({
  className = 'w-5 h-5',
  color = '#6F44F7',
}: {
  className?: string;
  color?: string;
}) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} shapeRendering="crispEdges" aria-hidden="true">
      <rect x="11" y="2" width="2" height="20" fill={color} />
      <rect x="2" y="11" width="20" height="2" fill={color} />
      <rect x="9" y="6" width="6" height="12" fill={color} />
      <rect x="6" y="9" width="12" height="6" fill={color} />
      <rect x="10" y="10" width="4" height="4" fill="#A98BFF" />
    </svg>
  );
}

export function PixelHeadphones({className = 'w-full max-w-[390px]'}: {className?: string}) {
  // Crisp pixel-art headphones with floating waveform pill and orbital glow
  return (
    <div className={`relative select-none ${className}`}>
      {/* Soft lavender aura glow */}
      <div
        className="pointer-events-none absolute inset-4 rounded-full blur-3xl opacity-65 dark:opacity-45"
        style={{
          background:
            'radial-gradient(circle at 55% 45%, rgba(124, 77, 255, 0.38), rgba(196, 173, 255, 0.2) 55%, transparent 75%)',
        }}
      />

      {/* Main tilted pixel-art headphones SVG */}
      <svg
        viewBox="0 0 360 310"
        fill="none"
        className="relative z-10 w-full h-auto animate-float-slow drop-shadow-[0_22px_34px_rgba(92,50,224,0.22)]"
        aria-hidden="true"
      >
        {/* Orbital swoosh ring */}
        <ellipse
          cx="228"
          cy="158"
          rx="124"
          ry="44"
          transform="rotate(-14 228 158)"
          stroke="url(#orbitGrad)"
          strokeWidth="2.5"
          strokeDasharray="240 60"
          opacity="0.7"
        />
        <defs>
          <linearGradient id="orbitGrad" x1="100" y1="120" x2="340" y2="190" gradientUnits="userSpaceOnUse">
            <stop stopColor="#FFFFFF" stopOpacity="0.9" />
            <stop offset="0.55" stopColor="#B89BFF" stopOpacity="0.75" />
            <stop offset="1" stopColor="#7C4DFF" stopOpacity="0.2" />
          </linearGradient>
        </defs>

        {/* Pixel Headphones group tilted slightly */}
        <g transform="translate(88, 22) rotate(11 120 120)" shapeRendering="crispEdges">
          {/* Headband Dark Pixel Outline */}
          <rect x="64" y="4" width="88" height="8" fill="#1D1242" />
          <rect x="44" y="12" width="128" height="8" fill="#1D1242" />
          <rect x="32" y="20" width="152" height="12" fill="#1D1242" />
          <rect x="20" y="32" width="176" height="16" fill="#1D1242" />
          <rect x="12" y="48" width="28" height="44" fill="#1D1242" />
          <rect x="176" y="48" width="28" height="44" fill="#1D1242" />
          <rect x="8" y="88" width="24" height="36" fill="#1D1242" />
          <rect x="184" y="88" width="24" height="36" fill="#1D1242" />

          {/* Headband Outer Lavender/Purple Band */}
          <rect x="64" y="12" width="88" height="8" fill="#8C66FF" />
          <rect x="44" y="20" width="128" height="12" fill="#9E7EFF" />
          <rect x="32" y="32" width="152" height="12" fill="#7E55FA" />
          {/* Top White Gloss Highlight */}
          <rect x="68" y="14" width="60" height="6" fill="#EDE7FF" />
          <rect x="48" y="22" width="44" height="6" fill="#FFFFFF" opacity="0.85" />
          <rect x="132" y="22" width="32" height="6" fill="#C2ACFF" />

          {/* Headband Inner Silver/White Arch */}
          <rect x="52" y="36" width="112" height="10" fill="#F2EEFF" />
          <rect x="36" y="44" width="144" height="10" fill="#E3DBFA" />
          <rect x="20" y="54" width="16" height="40" fill="#EAE3FC" />
          <rect x="180" y="54" width="16" height="40" fill="#EAE3FC" />
          <rect x="16" y="88" width="12" height="28" fill="#C9BAFA" />
          <rect x="188" y="88" width="12" height="28" fill="#C9BAFA" />

          {/* Cutout under arch */}
          <rect x="44" y="54" width="128" height="44" fill="none" />

          {/* Left Earcup (angled dark cushion + silver/purple shell) */}
          <rect x="4" y="112" width="52" height="88" fill="#1D1242" />
          <rect x="0" y="124" width="60" height="64" fill="#1D1242" />
          {/* Left Shell Metallic Lavender */}
          <rect x="8" y="124" width="22" height="64" fill="#B59DFF" />
          <rect x="12" y="118" width="18" height="74" fill="#9D7DFF" />
          <rect x="12" y="130" width="8" height="26" fill="#EFEAFF" />
          {/* Left Inner Cushion */}
          <rect x="30" y="118" width="22" height="76" fill="#322752" />
          <rect x="34" y="126" width="14" height="60" fill="#1B1430" />
          <rect x="44" y="132" width="6" height="48" fill="#46386E" />

          {/* Right Earcup (Large Hero Earcup with "S" Emblem) */}
          <rect x="150" y="104" width="66" height="104" fill="#1D1242" />
          <rect x="142" y="116" width="82" height="80" fill="#1D1242" />
          <rect x="136" y="128" width="92" height="56" fill="#1D1242" />

          {/* Right Inner Cushion */}
          <rect x="144" y="120" width="22" height="72" fill="#2A2047" />
          <rect x="148" y="128" width="14" height="56" fill="#18122B" />

          {/* Right Outer Cup Base Purple */}
          <rect x="164" y="112" width="48" height="88" fill="#6B3FF7" />
          <rect x="158" y="122" width="60" height="68" fill="#764BF9" />
          <rect x="168" y="116" width="38" height="12" fill="#A588FF" />
          <rect x="206" y="128" width="12" height="56" fill="#532AD4" />
          <rect x="168" y="188" width="38" height="8" fill="#4922BF" />

          {/* Silver Rim Highlight */}
          <rect x="160" y="126" width="6" height="60" fill="#E6DEFF" />
          <rect x="164" y="120" width="6" height="12" fill="#FFFFFF" />

          {/* Right Earcup Circular S Emblem */}
          <rect x="172" y="132" width="36" height="48" fill="#4F26D6" />
          <rect x="168" y="138" width="44" height="36" fill="#5D33EA" />
          <rect x="174" y="138" width="32" height="36" fill="#7B52FA" />
          {/* Pixel "S" inside earcup */}
          <rect x="182" y="142" width="18" height="5" fill="#FFFFFF" />
          <rect x="178" y="147" width="6" height="6" fill="#FFFFFF" />
          <rect x="182" y="153" width="16" height="5" fill="#FFFFFF" />
          <rect x="194" y="158" width="6" height="6" fill="#FFFFFF" />
          <rect x="178" y="164" width="18" height="5" fill="#FFFFFF" />
        </g>

        {/* Decorative 4-point pixel sparkles around headphones */}
        <g shapeRendering="crispEdges">
          {/* Top-right large sparkle */}
          <rect x="320" y="32" width="3" height="22" fill="#6D41F7" />
          <rect x="310" y="42" width="23" height="3" fill="#6D41F7" />
          <rect x="317" y="38" width="9" height="11" fill="#6D41F7" />
          <rect x="315" y="40" width="13" height="7" fill="#6D41F7" />

          {/* Bottom-center sparkle */}
          <rect x="188" y="218" width="2" height="14" fill="#6D41F7" />
          <rect x="182" y="224" width="14" height="2" fill="#6D41F7" />
          <rect x="186" y="222" width="6" height="6" fill="#8C66FF" />

          {/* Bottom-right large sparkle */}
          <rect x="322" y="258" width="3" height="24" fill="#6D41F7" />
          <rect x="311" y="269" width="25" height="3" fill="#6D41F7" />
          <rect x="318" y="264" width="11" height="13" fill="#6D41F7" />
          <rect x="316" y="266" width="15" height="9" fill="#6D41F7" />

          {/* Small accent dot */}
          <rect x="299" y="290" width="2" height="8" fill="#8E68FF" />
          <rect x="296" y="293" width="8" height="2" fill="#8E68FF" />
        </g>
      </svg>

      {/* Floating Frosted Waveform Pill (matches exact position left of headphones) */}
      <div
        className="absolute left-0 sm:left-2 top-[52%] z-20 -translate-y-1/2 -rotate-6 rounded-full bg-white/80 dark:bg-[#221D35]/85 backdrop-blur-md border border-white/90 dark:border-purple-400/25 shadow-[0_14px_32px_rgba(95,55,235,0.16)] px-4 py-2.5 flex items-center gap-[4px]"
        aria-hidden="true"
      >
        {[12, 20, 14, 28, 36, 18, 32, 24, 14, 20, 10].map((h, idx) => (
          <span
            key={idx}
            className="w-[3.5px] rounded-full bg-gradient-to-b from-[#8A63FF] to-[#582DE8]"
            style={{
              height: `${Math.round(h * 0.72)}px`,
              opacity: idx % 2 === 0 ? 0.95 : 0.75,
            }}
          />
        ))}
      </div>
    </div>
  );
}

export function SleepingPixelCat({className = 'w-28 h-16'}: {className?: string}) {
  return (
    <div className={`relative select-none ${className}`} aria-hidden="true">
      {/* Floating Zzz */}
      <span className="animate-sleep-z-1 absolute -top-2 right-4 text-[10px] font-bold text-[#332B4D] dark:text-purple-200 font-display">
        z
      </span>
      <span className="animate-sleep-z-2 absolute -top-5 right-1 text-[12px] font-bold text-[#332B4D] dark:text-purple-200 font-display">
        z
      </span>
      <span className="animate-sleep-z-3 absolute -top-8 -right-2 text-[14px] font-extrabold text-[#332B4D] dark:text-purple-200 font-display">
        Z
      </span>

      <svg viewBox="0 0 96 48" fill="none" className="w-full h-full" shapeRendering="crispEdges">
        {/* Lavender floor pixels */}
        <rect x="0" y="42" width="96" height="6" fill="#C9B3FA" opacity="0.55" />
        <rect x="8" y="38" width="10" height="4" fill="#B295F7" opacity="0.65" />
        <rect x="74" y="38" width="12" height="4" fill="#B295F7" opacity="0.65" />

        {/* Cat Outline (Dark charcoal/indigo) */}
        <rect x="26" y="14" width="6" height="4" fill="#1D123D" />
        <rect x="52" y="14" width="6" height="4" fill="#1D123D" />
        <rect x="22" y="18" width="4" height="10" fill="#1D123D" />
        <rect x="58" y="18" width="4" height="10" fill="#1D123D" />
        <rect x="32" y="18" width="20" height="4" fill="#1D123D" />
        <rect x="16" y="28" width="6" height="10" fill="#1D123D" />
        <rect x="62" y="24" width="14" height="4" fill="#1D123D" />
        <rect x="76" y="28" width="4" height="10" fill="#1D123D" />
        <rect x="18" y="38" width="60" height="4" fill="#1D123D" />

        {/* Cat Fur (White & Soft Lavender) */}
        <rect x="26" y="18" width="6" height="6" fill="#9E7EFF" />
        <rect x="52" y="18" width="6" height="6" fill="#9E7EFF" />
        <rect x="26" y="24" width="32" height="14" fill="#FFFFFF" />
        <rect x="22" y="28" width="4" height="10" fill="#EFEAFF" />
        {/* Head patch */}
        <rect x="36" y="22" width="12" height="4" fill="#A98BFF" />
        {/* Closed sleeping eyes + nose */}
        <rect x="29" y="29" width="6" height="2" fill="#2A1F4D" />
        <rect x="46" y="29" width="6" height="2" fill="#2A1F4D" />
        <rect x="39" y="31" width="4" height="2" fill="#F48FB1" />
        {/* Body & curled tail */}
        <rect x="58" y="28" width="18" height="10" fill="#D4C2FF" />
        <rect x="62" y="30" width="10" height="6" fill="#9B79FA" />
        {/* Paws */}
        <rect x="24" y="35" width="8" height="3" fill="#E4D9FF" />
        <rect x="50" y="35" width="8" height="3" fill="#E4D9FF" />
      </svg>
    </div>
  );
}

export function PeekingPixelCat({className = 'w-28 h-14'}: {className?: string}) {
  return (
    <svg
      viewBox="0 0 112 52"
      fill="none"
      className={`select-none ${className}`}
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      {/* Ambient pixel confetti */}
      <rect x="14" y="26" width="6" height="6" fill="#D5C2FB" />
      <rect x="92" y="12" width="6" height="6" fill="#B899FA" />
      <rect x="102" y="28" width="6" height="6" fill="#D5C2FB" />

      {/* Ears outline */}
      <rect x="30" y="10" width="8" height="4" fill="#1D123D" />
      <rect x="74" y="10" width="8" height="4" fill="#1D123D" />
      <rect x="26" y="14" width="4" height="14" fill="#1D123D" />
      <rect x="38" y="14" width="4" height="4" fill="#1D123D" />
      <rect x="70" y="14" width="4" height="4" fill="#1D123D" />
      <rect x="82" y="14" width="4" height="14" fill="#1D123D" />
      {/* Top head outline */}
      <rect x="42" y="18" width="28" height="4" fill="#1D123D" />
      {/* Side cheeks outline */}
      <rect x="22" y="28" width="4" height="20" fill="#1D123D" />
      <rect x="86" y="28" width="4" height="20" fill="#1D123D" />
      {/* Bottom paws/edge */}
      <rect x="26" y="48" width="60" height="4" fill="#1D123D" />

      {/* Ears purple inner */}
      <rect x="30" y="14" width="8" height="8" fill="#8C66FF" />
      <rect x="74" y="14" width="8" height="8" fill="#8C66FF" />
      <rect x="32" y="18" width="4" height="4" fill="#E3D7FF" />
      <rect x="76" y="18" width="4" height="4" fill="#E3D7FF" />

      {/* Face white */}
      <rect x="26" y="22" width="60" height="26" fill="#FFFFFF" />
      {/* Purple ear/forehead markings */}
      <rect x="26" y="22" width="12" height="8" fill="#A687FF" />
      <rect x="74" y="22" width="12" height="8" fill="#A687FF" />
      <rect x="52" y="22" width="8" height="6" fill="#B9A0FF" />

      {/* Eyes */}
      <rect x="38" y="34" width="6" height="6" fill="#1D123D" />
      <rect x="40" y="35" width="2" height="2" fill="#FFFFFF" />
      <rect x="68" y="34" width="6" height="6" fill="#1D123D" />
      <rect x="70" y="35" width="2" height="2" fill="#FFFFFF" />

      {/* Cute nose & paws */}
      <rect x="54" y="41" width="4" height="3" fill="#2A1F4D" />
      <rect x="34" y="44" width="8" height="4" fill="#DDD0FF" />
      <rect x="70" y="44" width="8" height="4" fill="#DDD0FF" />
    </svg>
  );
}

export function TextToSpeechIcon({className = 'w-12 h-12'}: {className?: string}) {
  return (
    <svg viewBox="0 0 56 56" fill="none" className={className} aria-hidden="true">
      {/* Top-left speech bubble with A */}
      <rect x="6" y="8" width="26" height="22" rx="6" stroke="#2D235A" strokeWidth="2.5" fill="#F5F0FF" className="dark:fill-[#272042] dark:stroke-purple-200" />
      <path d="M13 30L10 36L19 30" fill="#F5F0FF" stroke="#2D235A" strokeWidth="2.5" strokeLinejoin="round" className="dark:fill-[#272042] dark:stroke-purple-200" />
      <text x="19" y="23" textAnchor="middle" fill="#2D235A" className="dark:fill-purple-100" fontSize="14" fontWeight="800" fontFamily="Plus Jakarta Sans, sans-serif">
        A
      </text>
      {/* Arrow */}
      <path d="M37 12C41 12 43 15 43 19M43 19L40 16M43 19L46 16" stroke="#6F44F7" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      {/* Bottom-right purple mic bubble */}
      <rect x="24" y="24" width="26" height="22" rx="6" fill="#7146F8" />
      <path d="M40 46L44 51L35 46" fill="#7146F8" />
      <rect x="34.5" y="29" width="5" height="9" rx="2.5" fill="#FFFFFF" />
      <path d="M32 35C32 37.76 34.24 40 37 40C39.76 40 42 37.76 42 35M37 40V43" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

export function MultiLanguageIcon({className = 'w-12 h-12'}: {className?: string}) {
  return (
    <svg viewBox="0 0 56 56" fill="none" className={className} aria-hidden="true">
      {/* Globe */}
      <circle cx="24" cy="26" r="16" fill="#6F44F7" stroke="#2D235A" strokeWidth="2.3" className="dark:stroke-purple-200" />
      <ellipse cx="24" cy="26" rx="7.5" ry="16" stroke="#D5C4FF" strokeWidth="1.8" />
      <path d="M8.5 21H39.5M8.5 31H39.5" stroke="#D5C4FF" strokeWidth="1.8" />
      {/* Overlapping translation card */}
      <rect x="26" y="24" width="24" height="22" rx="4" fill="#FFFFFF" stroke="#2D235A" strokeWidth="2.3" className="dark:fill-[#221C38] dark:stroke-purple-200" />
      <text x="38" y="39.5" textAnchor="middle" fill="#6F44F7" className="dark:fill-purple-300" fontSize="14" fontWeight="700" fontFamily="sans-serif">
        文
      </text>
    </svg>
  );
}

export function ScriptWriterIcon({className = 'w-12 h-12'}: {className?: string}) {
  return (
    <svg viewBox="0 0 56 56" fill="none" className={className} aria-hidden="true">
      {/* Document */}
      <rect x="8" y="9" width="28" height="36" rx="5" fill="#FFFFFF" stroke="#2D235A" strokeWidth="2.4" className="dark:fill-[#221C38] dark:stroke-purple-200" />
      {/* Sparkle inside doc */}
      <path d="M18 16L19.4 19.6L23 21L19.4 22.4L18 26L16.6 22.4L13 21L16.6 19.6L18 16Z" fill="#7D54FA" />
      <line x1="14" y1="31" x2="29" y2="31" stroke="#6F44F7" strokeWidth="2.4" strokeLinecap="round" />
      <line x1="14" y1="37" x2="25" y2="37" stroke="#A68BFF" strokeWidth="2.4" strokeLinecap="round" />
      {/* Tilted pencil */}
      <g transform="rotate(35 39 30)">
        <rect x="35" y="13" width="8" height="26" rx="2" fill="#6F44F7" stroke="#2D235A" strokeWidth="2" className="dark:stroke-purple-200" />
        <path d="M35 39L39 46L43 39H35Z" fill="#E3D7FF" stroke="#2D235A" strokeWidth="2" strokeLinejoin="round" className="dark:stroke-purple-200" />
        <rect x="35" y="13" width="8" height="5" rx="1" fill="#A68BFF" />
      </g>
    </svg>
  );
}

export function VoiceLibraryIcon({className = 'w-12 h-12'}: {className?: string}) {
  return (
    <svg viewBox="0 0 56 56" fill="none" className={className} aria-hidden="true">
      {/* Equalizer bars */}
      <rect x="8" y="23" width="3.5" height="10" rx="1.75" fill="#9A7BFF" />
      <rect x="14" y="16" width="3.5" height="22" rx="1.75" fill="#6F44F7" />
      <rect x="20" y="19" width="3.5" height="16" rx="1.75" fill="#8C66FF" />
      <rect x="26" y="11" width="3.5" height="26" rx="1.75" fill="#6F44F7" />
      <rect x="32" y="18" width="3.5" height="14" rx="1.75" fill="#A285FF" />
      <rect x="38" y="20" width="3.5" height="12" rx="1.75" fill="#6F44F7" />
      <rect x="44" y="23" width="3.5" height="8" rx="1.75" fill="#9A7BFF" />

      {/* Mini headphones arch at bottom */}
      <path d="M27 42C27 35.9 31.9 31 38 31C44.1 31 49 35.9 49 42" stroke="#2D235A" strokeWidth="2.4" strokeLinecap="round" className="dark:stroke-purple-200" />
      <rect x="24" y="40" width="6" height="9" rx="2.5" fill="#6F44F7" />
      <rect x="46" y="40" width="6" height="9" rx="2.5" fill="#6F44F7" />
    </svg>
  );
}
