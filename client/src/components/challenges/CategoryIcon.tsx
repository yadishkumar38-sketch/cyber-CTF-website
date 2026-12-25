import React from 'react';
import { 
  Globe, 
  KeyRound, 
  Search, 
  Cpu, 
  Terminal, 
  Crosshair, 
  EyeOff, 
  Boxes, 
  ShieldCheck,
  Flag
} from 'lucide-react';

interface CategoryIconProps {
  category: string;
  className?: string;
}

export const CategoryIcon: React.FC<CategoryIconProps> = ({ category, className = 'w-4 h-4' }) => {
  const normalized = category.toLowerCase();

  if (normalized.includes('web')) {
    return <Globe className={`${className} text-[#00F0FF]`} />;
  }
  if (normalized.includes('crypto')) {
    return <KeyRound className={`${className} text-[#F59E0B]`} />;
  }
  if (normalized.includes('forensic')) {
    return <Search className={`${className} text-[#00FF88]`} />;
  }
  if (normalized.includes('reverse')) {
    return <Cpu className={`${className} text-[#8B5CF6]`} />;
  }
  if (normalized.includes('binary') || normalized.includes('pwn')) {
    return <Terminal className={`${className} text-[#EF4444]`} />;
  }
  if (normalized.includes('osint')) {
    return <Crosshair className={`${className} text-[#38BDF8]`} />;
  }
  if (normalized.includes('steg')) {
    return <EyeOff className={`${className} text-[#EC4899]`} />;
  }
  if (normalized.includes('secure') || normalized.includes('code')) {
    return <ShieldCheck className={`${className} text-[#10B981]`} />;
  }
  if (normalized.includes('misc')) {
    return <Boxes className={`${className} text-[#A855F7]`} />;
  }

  return <Flag className={`${className} text-[#00FF88]`} />;
};

export const getDifficultyColor = (difficulty: string) => {
  switch (difficulty?.toUpperCase()) {
    case 'EASY':
      return 'text-[#00FF88] bg-[#00FF88]/10 border-[#00FF88]/30';
    case 'MEDIUM':
      return 'text-[#00F0FF] bg-[#00F0FF]/10 border-[#00F0FF]/30';
    case 'HARD':
      return 'text-[#F59E0B] bg-[#F59E0B]/10 border-[#F59E0B]/30';
    case 'INSANE':
      return 'text-[#EF4444] bg-[#EF4444]/10 border-[#EF4444]/30 animate-pulse';
    default:
      return 'text-slate-300 bg-slate-800 border-slate-700';
  }
};
