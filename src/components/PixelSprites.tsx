/* eslint-disable @next/next/no-img-element */
import React from 'react';

export function PixelGeckoAvatar({ mood = 'cold' }: { mood?: 'cold' | 'mash' | 'guard' }) {
  return (
    <div className="relative w-[158px] mx-auto select-none" title="Tom the Lizard — Cold-Blooded Execution">
      <img
        src="/art/avatar-gecko.png"
        alt="Tom the Pixel Gecko Mascot"
        className="w-full h-auto block drop-shadow-[2px_3px_0_rgba(11,26,16,0.75)]"
        style={{ imageRendering: 'pixelated' }}
      />
      {mood === 'guard' && (
        <span className="absolute bottom-2 right-2 px-1.5 py-0.5 bg-[#00a854] text-white border border-[#0b1a10] font-pixel text-[8px]">
          GUARDED
        </span>
      )}
      {mood === 'mash' && (
        <span className="absolute bottom-2 right-2 px-1.5 py-0.5 bg-[#e61e3a] text-white border border-[#0b1a10] font-pixel text-[8px]">
          MASH!
        </span>
      )}
    </div>
  );
}

export function SleepingWebGecko() {
  return null;
}

export function StickerReceiptRoll({ className = 'w-[96px] h-auto' }: { className?: string }) {
  return (
    <img
      src="/art/sticker-receipt.png"
      alt="Wallet Audit Receipt"
      className={className}
      style={{ imageRendering: 'pixelated' }}
    />
  );
}

export function StickerRwaNewspaper({ className = 'w-[118px] h-auto' }: { className?: string }) {
  return (
    <img
      src="/art/sticker-rwa.png"
      alt="RWA Stocks +1.8% Newspaper"
      className={className}
      style={{ imageRendering: 'pixelated' }}
    />
  );
}

export function StickerGuardShield({ className = 'w-[82px] h-auto' }: { className?: string }) {
  return (
    <img
      src="/art/sticker-shield.png"
      alt="Swap Guard Shield"
      className={className}
      style={{ imageRendering: 'pixelated' }}
    />
  );
}

export function PixelGrassSilhouette() {
  return (
    <div className="relative w-full h-11 overflow-hidden select-none pointer-events-none" aria-hidden="true">
      <img
        src="/art/grass-banner.png"
        alt=""
        className="w-full h-full object-cover object-bottom block"
        style={{ imageRendering: 'pixelated' }}
      />
    </div>
  );
}

export function ScalepediaGlobe() {
  return (
    <img
      src="/art/scalepedia-globe.png"
      alt="Scalepedia Globe"
      className="w-12 h-12 shrink-0 object-contain"
      style={{ imageRendering: 'pixelated' }}
    />
  );
}
