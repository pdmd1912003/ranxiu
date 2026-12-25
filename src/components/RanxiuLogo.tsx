import React from 'react';

interface RanxiuLogoProps {
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_MAP = {
  sm: {
    gap: 'gap-2',
    img: 'w-6 h-6',
    px: 24,
    text: 'text-[15px]',
  },
  md: {
    gap: 'gap-2.5',
    img: 'w-8 h-8',
    px: 32,
    text: 'text-[19px]',
  },
  lg: {
    gap: 'gap-3',
    img: 'w-11 h-11',
    px: 44,
    text: 'text-[28px]',
  },
};

export const RanxiuLogo: React.FC<RanxiuLogoProps> = ({ size = 'md', className = '' }) => {
  const s = SIZE_MAP[size];
  return (
    <span
      translate="no"
      className={`inline-flex items-center select-none ${s.gap} ${className}`}
    >
      <img
        src="/ranxiu-logo.png"
        alt="Ranxiu"
        width={s.px}
        height={s.px}
        className={`${s.img} object-contain shrink-0 transition-transform duration-200 group-hover:scale-[1.03]`}
        draggable={false}
      />
      <span
        className={`${s.text} font-extrabold tracking-[-0.025em] leading-none text-[#0F5230]`}
      >
        Ranxiu
      </span>
    </span>
  );
};
