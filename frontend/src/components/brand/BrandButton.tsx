'use client';

import React from 'react';

export type BrandButtonVariant = 'primary' | 'secondary' | 'dark' | 'ghost' | 'danger';

interface BrandButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: BrandButtonVariant;
  size?: 'sm' | 'md' | 'lg';
}

const VARIANT_STYLES: Record<BrandButtonVariant, string> = {
  primary:
    'bg-[#1FD67A] hover:bg-[#19BE6B] text-[#0E1512] font-semibold border border-[#1FD67A] shadow-2xs',
  secondary: 'bg-white hover:bg-[#FAF8F4] text-[#0E1512] font-medium border border-[#E3DDD2]',
  dark: 'bg-[#0E1512] hover:bg-[#151F1B] text-[#1FD67A] font-semibold border border-[#0E1512]',
  ghost:
    'bg-transparent hover:bg-[#EAE5DC]/70 text-[#4A5550] hover:text-[#0E1512] font-medium border border-transparent',
  danger: 'bg-red-50 hover:bg-red-100 text-red-700 font-medium border border-red-200',
};

const SIZE_STYLES: Record<'sm' | 'md' | 'lg', string> = {
  sm: 'h-8 px-3 text-xs rounded-[9px]',
  md: 'h-9 px-4 text-xs rounded-[10px]',
  lg: 'h-10 px-5 text-sm rounded-[10px]',
};

export function BrandButton({
  variant = 'primary',
  size = 'md',
  className = '',
  type = 'button',
  children,
  ...props
}: BrandButtonProps) {
  return (
    <button
      type={type}
      className={`inline-flex items-center justify-center gap-2 transition-colors focus:outline-none focus:ring-2 focus:ring-[#1FD67A]/40 disabled:opacity-50 disabled:pointer-events-none ${VARIANT_STYLES[variant]} ${SIZE_STYLES[size]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
