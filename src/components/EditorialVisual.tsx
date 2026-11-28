import { useState } from 'react';
import { Compass, Utensils, Landmark } from 'lucide-react';

interface EditorialVisualProps {
  imageUrl?: string;
  title: string;
  region?: string;
  subtitle?: string;
  kind?: 'destination' | 'food' | 'culture' | 'business';
  className?: string;
}

const REGION_PALETTES: Record<string, { bg: string; stroke: string; accent: string }> = {
  'Northeast India': { bg: '#E6ECE6', stroke: '#1B4332', accent: '#B68D40' },
  'Central India': { bg: '#EFE8DC', stroke: '#4A3525', accent: '#9A4A2D' },
  'South India': { bg: '#EAE7DC', stroke: '#1F3A30', accent: '#8E6B2E' },
  'West India': { bg: '#F2E8DE', stroke: '#6B3423', accent: '#B68D40' },
  'East India': { bg: '#ECEAE2', stroke: '#233D32', accent: '#9A4A2D' },
  'North India': { bg: '#E9EDE8', stroke: '#1B4332', accent: '#7E5E2A' },
};

export function EditorialVisual({
  imageUrl,
  title,
  region = 'Central India',
  subtitle,
  kind = 'destination',
  className = 'h-56 w-full',
}: EditorialVisualProps) {
  const [imgError, setImgError] = useState(false);

  if (imageUrl && !imgError) {
    return (
      <div className={`relative overflow-hidden bg-[#E8E2D5] ${className}`}>
        <img
          src={imageUrl}
          alt={title}
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
        />
      </div>
    );
  }

  const palette = REGION_PALETTES[region] || REGION_PALETTES['Central India'];
  const Icon = kind === 'food' ? Utensils : kind === 'culture' ? Landmark : Compass;

  return (
    <div
      className={`relative overflow-hidden flex flex-col justify-between p-5 border-b border-[#E2DDD3] ${className}`}
      style={{ backgroundColor: palette.bg }}
      aria-label={title}
    >
      <svg
        viewBox="0 0 400 260"
        className="absolute inset-0 h-full w-full opacity-25 pointer-events-none"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
      >
        <rect x="14" y="14" width="372" height="232" fill="none" stroke={palette.stroke} strokeWidth="1" />
        <rect x="20" y="20" width="360" height="220" fill="none" stroke={palette.accent} strokeWidth="0.75" />
        <path
          d="M 40 210 Q 110 135 190 175 T 360 155"
          fill="none"
          stroke={palette.stroke}
          strokeWidth="1.5"
        />
        <path
          d="M 40 225 Q 140 165 240 195 T 360 185"
          fill="none"
          stroke={palette.accent}
          strokeWidth="1.2"
        />
        <circle cx="305" cy="72" r="24" fill="none" stroke={palette.accent} strokeWidth="1.2" />
        <circle cx="305" cy="72" r="14" fill="none" stroke={palette.stroke} strokeWidth="0.8" />
        <path
          d="M 95 210 L 95 148 L 115 128 L 135 148 L 135 210 M 115 128 L 115 112"
          fill="none"
          stroke={palette.stroke}
          strokeWidth="1.4"
        />
      </svg>

      <div className="relative z-10 flex items-center justify-between text-xs tracking-wide text-[#57615A]">
        <span>{region}</span>
        <Icon className="h-4 w-4 text-[#1B4332]" />
      </div>

      <div className="relative z-10 mt-auto pt-8">
        <p className="font-serif text-xl font-semibold text-[#1A241E] leading-snug">{title}</p>
        {subtitle && <p className="mt-1 text-xs text-[#57615A] line-clamp-1">{subtitle}</p>}
      </div>
    </div>
  );
}
