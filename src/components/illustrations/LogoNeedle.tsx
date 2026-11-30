import React from 'react';

export function LogoNeedle({ className = 'w-7 h-7' }: { className?: string }) {
  return (
    <img
      src="/images/logo/sui-dhagaa-icon.png"
      alt="Sui Dhagaa"
      className={`${className} object-contain rounded-full`}
    />
  );
}
