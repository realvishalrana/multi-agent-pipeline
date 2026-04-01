import React from 'react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

type GlassCardProps = {
  children: React.ReactNode;
  className?: string;
  variant?: 'light' | 'dark' | 'accent';
} & Omit<React.HTMLAttributes<HTMLDivElement>, 'children' | 'className'>;

export function GlassCard({ children, className, variant = 'light', ...rest }: GlassCardProps) {
  const variants = {
    light: 'bg-white/5 border-white/10 hover:bg-white/10',
    dark: 'bg-black/20 border-white/5 shadow-inner',
    accent: 'bg-indigo-500/10 border-indigo-400/20 shadow-indigo-500/5',
  };

  return (
    <div
      {...rest}
      className={cn(
        'backdrop-blur-xl border rounded-2xl transition-all duration-300',
        variants[variant],
        className
      )}
    >
      {children}
    </div>
  );
}
