import React from 'react';
import { Link } from 'react-router-dom';

interface CyberLogoProps {
  size?: 'sm' | 'md' | 'lg';
  showWordmark?: boolean;
  className?: string;
}

export const CyberLogo: React.FC<CyberLogoProps> = ({
  size = 'md',
  showWordmark = true,
  className = ''
}) => {
  const sizeMap = {
    sm: { icon: 28, text: 'text-lg', sub: 'text-[9px]' },
    md: { icon: 38, text: 'text-xl', sub: 'text-[10px]' },
    lg: { icon: 54, text: 'text-3xl', sub: 'text-xs' },
  };

  const current = sizeMap[size];

  return (
    <Link to="/" className={`inline-flex items-center gap-3 group select-none ${className}`}>
      {/* Original Cyber Shield Icon */}
      <div className="relative flex items-center justify-center">
        <svg
          width={current.icon}
          height={current.icon}
          viewBox="0 0 100 100"
          fill="none"
          className="transition-transform duration-300 group-hover:scale-105"
        >
          <defs>
            <linearGradient id="shieldGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#00F0FF" />
              <stop offset="50%" stopColor="#00FF88" />
              <stop offset="100%" stopColor="#3B82F6" />
            </linearGradient>
            <filter id="cyberGlow" x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation="3" result="blur" />
              <feComposite in="SourceGraphic" in2="blur" operator="over" />
            </filter>
          </defs>

          {/* Hexagonal Cyber Shield Outer */}
          <polygon
            points="50,6 90,24 90,68 50,94 10,68 10,24"
            fill="#090E1B"
            stroke="url(#shieldGrad)"
            strokeWidth="3.5"
            className="group-hover:stroke-[#00FF88] transition-colors"
          />

          {/* Inner Inset Shield */}
          <polygon
            points="50,15 82,31 82,63 50,85 18,63 18,31"
            fill="#0F172A"
            stroke="#1E293B"
            strokeWidth="1.5"
          />

          {/* Cyber Circuit Traces */}
          <path
            d="M50 15 L50 34 M50 66 L50 85 M18 48 L34 48 M66 48 L82 48"
            stroke="#00F0FF"
            strokeWidth="1.5"
            strokeDasharray="2,2"
            opacity="0.7"
          />

          {/* Stylized CN Glyphs */}
          <path
            d="M41 38 L29 38 L29 62 L41 62"
            stroke="#00FF88"
            strokeWidth="3.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M59 62 L59 38 L71 62 L71 38"
            stroke="#00F0FF"
            strokeWidth="3.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Glowing Reactor Core */}
          <circle cx="50" cy="50" r="3" fill="#00FF88" filter="url(#cyberGlow)" />
        </svg>

        {/* Outer subtle halo on hover */}
        <div className="absolute inset-0 bg-[#00FF88]/10 blur-xl rounded-full opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none" />
      </div>

      {/* Brand Wordmark */}
      {showWordmark && (
        <div className="flex flex-col">
          <div className="flex items-center tracking-wider font-extrabold font-mono">
            <span className="text-white">CYBER</span>
            <span className="text-[#00FF88] group-hover:text-[#00F0FF] transition-colors">NOVE</span>
            <span className="text-[10px] ml-1.5 px-1.5 py-0.5 rounded bg-[#00FF88]/15 text-[#00FF88] border border-[#00FF88]/30 font-bold uppercase tracking-widest">
              CTF
            </span>
          </div>
          <span className={`text-slate-400 font-mono tracking-widest uppercase ${current.sub}`}>
            ARENA // V2.0
          </span>
        </div>
      )}
    </Link>
  );
};
