import React from 'react';
import Link from 'next/link';

interface BrandLogoProps {
  variant?: 'full' | 'text' | 'icon' | 'badge';
  size?: 'sm' | 'md' | 'lg' | 'xl';
  theme?: 'light' | 'dark';
  subtitle?: string | null;
  href?: string | null;
  className?: string;
  priority?: boolean;
}

export function BrandLogo({
  variant = 'full',
  size = 'md',
  theme = 'light',
  subtitle,
  href = '/',
  className = '',
}: BrandLogoProps) {
  // Dimensions map
  const iconSizes = {
    sm: 'w-7 h-7',
    md: 'w-9 h-9 sm:w-10 sm:h-10',
    lg: 'w-11 h-11 sm:w-12 sm:h-12',
    xl: 'w-14 h-14 sm:w-16 sm:h-16',
  };

  const textHeights = {
    sm: 'h-6 sm:h-7',
    md: 'h-7 sm:h-9',
    lg: 'h-9 sm:h-11',
    xl: 'h-12 sm:h-14',
  };

  const textSrc =
    theme === 'dark'
      ? '/images/logo/sui-dhagaa-text-light.png'
      : '/images/logo/sui-dhagaa-text.png';

  const content = (
    <div
      className={`inline-flex items-center gap-2.5 sm:gap-3 group min-w-0 max-w-full ${className}`}
    >
      {/* Emblem Icon */}
      {(variant === 'full' || variant === 'icon' || variant === 'badge') && (
        <div
          className={`relative ${iconSizes[size]} shrink-0 flex items-center justify-center transition-transform duration-200 group-hover:scale-105`}
        >
          <img
            src="/images/logo/sui-dhagaa-icon.png"
            alt="Sui Dhagaa"
            className="w-full h-full object-contain"
          />
        </div>
      )}

      {/* Wordmark & Optional Subtitle */}
      {variant !== 'icon' && (
        <div className="flex flex-col justify-center min-w-0 flex-1">
          <img
            src={textSrc}
            alt="Sui Dhagaa"
            className={`${textHeights[size]} w-auto max-w-full object-contain object-left transition-opacity duration-200 group-hover:opacity-90`}
          />
          {subtitle && (
            <span
              className={`text-[8px] sm:text-[8.5px] uppercase tracking-[0.12em] font-semibold mt-0.5 leading-tight truncate block ${
                theme === 'dark' ? 'text-gray-300' : 'text-[#7E153A]/80'
              }`}
            >
              {subtitle}
            </span>
          )}
        </div>
      )}
    </div>
  );

  if (href) {
    return (
      <Link
        href={href}
        className="inline-flex min-w-0 max-w-full focus:outline-none focus-visible:ring-2 focus-visible:ring-[#7E153A] rounded-lg"
      >
        {content}
      </Link>
    );
  }

  return content;
}
