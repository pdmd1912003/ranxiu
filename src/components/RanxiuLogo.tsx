import React from 'react';

interface RanxiuLogoProps {
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_MAP = {
  sm: {
    gap: 'gap-1.5',
    img: 'w-6 h-6',
    text: 'text-[15px]',
  },
  md: {
    gap: 'gap-2',
    img: 'w-9 h-9',
    text: 'text-[22px]',
  },
  lg: {
    gap: 'gap-3',
    img: 'w-14 h-14',
    text: 'text-[38px]',
  },
};

export const RanxiuLogo: React.FC<RanxiuLogoProps> = ({ size = 'md', className = '' }) => {
  const s = SIZE_MAP[size];
  return (
    <span className={`inline-flex items-center select-none ${s.gap} ${className}`}>
      <img
        src="/ranxiu-logo.png"
        alt="Ranxiu"
        className={`${s.img} object-contain shrink-0 drop-shadow-[0_1px_1.5px_rgba(27,122,75,0.2)] transition-transform duration-200 group-hover:scale-105`}
        draggable={false}
      />
      <span
        className={`${s.text} font-extrabold tracking-[-0.03em] leading-none bg-gradient-to-r from-[#1A7A4A] via-[#279A60] to-[#42C07C] bg-clip-text text-transparent`}
        style={{ paddingBottom: '1px' }}
      >
        Ranxiu
      </span>
    </span>
  );
};
