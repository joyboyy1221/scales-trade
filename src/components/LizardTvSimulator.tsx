/* eslint-disable @next/next/no-img-element */
'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { playGlassShatterSound, playLizardMemeSound, playWarningBeep } from '@/lib/audioEngine';
import {
  StickerGuardShield,
  StickerReceiptRoll,
  StickerRwaNewspaper,
} from './PixelSprites';

type DeskPropId = 'tv' | 'receipt' | 'rwa' | 'shield';

interface SimEvent {
  id: number;
  label: string;
  deltaText: string;
  isBleed: boolean;
}

const APE_EVENTS = [
  { label: 'PumpSwap · BONK', deltaText: '-4.80% (-$48.90 BLEED)' },
  { label: 'Raydium · NVDAx Weekend', deltaText: '+3.40% RWA PREMIUM' },
  { label: 'PumpSwap · PENGU', deltaText: '-6.12% (-$91.40 SANDWICH)' },
  { label: 'Raydium · Micro-Cap', deltaText: '-3.15% (-$32.10 SLIP)' },
];

const GUARD_EVENTS = [
  { label: 'Meteora · JUP/USDC', deltaText: '+0.24% BEAT MID (+$14.20)' },
  { label: 'Orca · WIF/SOL', deltaText: '+0.12% CLEAN FILL (+$8.40)' },
  { label: 'Meteora · SPYx RWA', deltaText: '+0.05% TIGHT PEG (+$6.10)' },
  { label: 'Jupiter Guard · 45bps', deltaText: '+0.31% MEV BLOCKED (+$21.50)' },
];

export function LizardTvSimulator() {
  const [mashCount, setMashCount] = useState(0);
  const [guardOn, setGuardOn] = useState(false);
  const [isPressing, setIsPressing] = useState(false);
  const [cracked, setCracked] = useState(false);
  const [shaking, setShaking] = useState(false);
  const [hoveredProp, setHoveredProp] = useState<DeskPropId>('tv');
  const [fullscreen, setFullscreen] = useState(false);
  const [savedTotal, setSavedTotal] = useState(412);
  const [bleedTotal, setBleedTotal] = useState(189);
  const [events, setEvents] = useState<SimEvent[]>([
    { id: 1, label: 'Meteora · JUP/USDC', deltaText: '+0.24% Beat Mid', isBleed: false },
    { id: 2, label: 'PumpSwap · Ape Mash', deltaText: '-4.80% Slippage', isBleed: true },
  ]);
  const [bubbles, setBubbles] = useState<{ id: number; text: string }[]>([]);

  const handleLizardMash = () => {
    setIsPressing(true);
    window.setTimeout(() => setIsPressing(false), 140);

    playLizardMemeSound(guardOn);
    setMashCount((c) => c + 1);
    window.dispatchEvent(new Event('scales:swap-event'));

    const id = Date.now() + Math.random();
    setBubbles((prev) => [
      ...prev.slice(-2),
      { id, text: guardOn ? 'guarded.' : 'lizard.' },
    ]);

    if (guardOn) {
      const pick = GUARD_EVENTS[mashCount % GUARD_EVENTS.length];
      setSavedTotal((s) => s + 14);
      setCracked(false);
      setEvents((prev) => [
        { id, label: pick.label, deltaText: pick.deltaText, isBleed: false },
        ...prev.slice(0, 3),
      ]);
    } else {
      const nextCount = mashCount + 1;
      const pick = APE_EVENTS[mashCount % APE_EVENTS.length];
      setBleedTotal((b) => b + 48);
      // Reel-inspired CRT Glass Shatter when mashing 2+ times in Ape Mode
      if (nextCount >= 2) {
        setCracked(true);
        setShaking(true);
        window.setTimeout(() => setShaking(false), 260);
        playGlassShatterSound();
      } else if (mashCount % 3 === 2) {
        playWarningBeep();
      }
      setEvents((prev) => [
        { id, label: pick.label, deltaText: pick.deltaText, isBleed: true },
        ...prev.slice(0, 3),
      ]);
    }
  };

  return (
    <div
      className={
        fullscreen
          ? 'fixed inset-0 z-50 bg-black/90 p-4 overflow-y-auto flex flex-col items-center justify-center'
          : 'relative space-y-3'
      }
    >
      {/* MAIN HERO ROW: REAL PIXEL-ART 3D BEIGE CRT MONITOR + FLOATING DESK STICKERS */}
      <div className="w-full max-w-[760px] mx-auto grid grid-cols-1 md:grid-cols-[1fr_132px] gap-2 items-center">
        {/* CENTERPIECE CRT MONITOR */}
        <div className={`relative w-full max-w-[490px] mx-auto select-none ${shaking ? 'scales-crt-shake' : ''}`}>
          {/* Top-right subtle ZOOM & MASH HUD */}
          <div className="flex items-center justify-between px-2 mb-1 text-[10px] font-pixel text-[var(--ink-muted)]">
            <span>
              MASHES: <strong className="text-[var(--ink)]">{String(mashCount).padStart(4, '0')}</strong> ·{' '}
              <span className="text-[#00a854]">+${savedTotal}</span> /{' '}
              <span className="text-[#e61e3a]">-${bleedTotal}</span>
            </span>
            <div className="flex items-center gap-1.5">
              {cracked && (
                <button
                  type="button"
                  data-sfx="success"
                  onClick={() => setCracked(false)}
                  className="px-1.5 py-0.5 text-[9px] bg-[#fde047] text-[#0b1a10] border border-[#0b1a10] cursor-pointer"
                  title="Repair cracked CRT glass"
                >
                  REPAIR
                </button>
              )}
              <button
                type="button"
                data-sfx="toggle"
                onClick={() => {
                  setGuardOn((g) => {
                    const next = !g;
                    if (next) setCracked(false);
                    return next;
                  });
                }}
                className={`px-1.5 py-0.5 text-[9px] border border-[var(--border-main)] cursor-pointer ${
                  guardOn ? 'bg-[#16d959] text-[#0b1a10]' : 'bg-[#e61e3a] text-white'
                }`}
              >
                {guardOn ? 'GUARD: ON' : 'APE MODE'}
              </button>
              <button
                type="button"
                onClick={() => setFullscreen((f) => !f)}
                className="win95-btn px-1.5 py-0.5 text-[9px] font-pixel cursor-pointer"
              >
                {fullscreen ? 'EXIT' : 'ZOOM'}
              </button>
            </div>
          </div>

          {/* ACTUAL EXTRACTED 16-BIT PIXEL ART 3D BEIGE CRT MONITOR */}
          <div className="relative group" data-sfx="custom">
            <img
              src="/art/crt-lizard-tv.png"
              alt="Lizard pressing red LIZARD button on retro CRT monitor"
              onClick={handleLizardMash}
              className={`w-full h-auto block cursor-pointer transition-transform duration-75 ${
                isPressing ? 'scale-[0.985] translate-y-[2px]' : ''
              }`}
              style={{ imageRendering: 'pixelated' }}
            />

            {/* Comic Speech Bubble cleanly inside CRT upper screen (never overlaps HUD buttons) */}
            {bubbles.length > 0 && (
              <div
                style={{ left: '31%', top: '20%' }}
                className="absolute z-20 flex gap-1 pointer-events-none"
              >
                {bubbles.slice(-1).map((b) => (
                  <span
                    key={b.id}
                    className="px-2 py-0.5 bg-[#fffdf4] text-[#0b1a10] border-2 border-[#0b1a10] text-[10px] font-pixel shadow-[2px_2px_0_#0b1a10]"
                  >
                    {b.text}
                  </span>
                ))}
              </div>
            )}

            {/* Reel-inspired Glass Shatter Overlay inside CRT Glass when mashing Ape Mode */}
            {cracked && (
              <svg
                viewBox="0 0 200 150"
                style={{ left: '28%', top: '17%', width: '59%', height: '58%' }}
                className="absolute z-10 pointer-events-none"
                aria-hidden="true"
              >
                <g stroke="#ffffff" strokeWidth="1.5" strokeOpacity="0.85" fill="none">
                  <path d="M128 96 L96 72 L52 44 L18 18" />
                  <path d="M128 96 L156 54 L188 16" />
                  <path d="M128 96 L174 106 L195 128" />
                  <path d="M128 96 L84 122 L38 142" />
                  <path d="M128 96 L118 38 L126 8" />
                  <path d="M96 72 L78 96 L98 114" />
                  <path d="M156 54 L132 42 L106 52" />
                  <polygon points="122,92 135,90 131,103" fill="#ffffff" fillOpacity="0.35" />
                </g>
              </svg>
            )}

            {/* Precision Interactive Hitbox right on top of the Red LIZARD Dome Button */}
            <button
              type="button"
              onClick={handleLizardMash}
              aria-label="Press the red LIZARD button to hear lizard meme and test swap bleed"
              style={{
                left: '59%',
                top: '51%',
                width: '20%',
                height: '14%',
              }}
              className={`absolute rounded-full cursor-pointer transition-all focus:outline-none ${
                isPressing
                  ? 'ring-4 ring-[#fef08a] bg-[#ef4444]/35'
                  : 'hover:ring-2 hover:ring-[#fef08a]/80 hover:bg-[#ef4444]/15'
              }`}
              title="Click to press RED LIZARD BUTTON 🔊"
            />

            {/* Hover Preview Overlay inside CRT Screen when hovering Receipt / Newspaper / Shield */}
            {hoveredProp !== 'tv' && (
              <div
                style={{ left: '29%', top: '20%', width: '58%', height: '52%' }}
                className="absolute z-10 pointer-events-none rounded bg-[#0c140f]/92 border-2 border-[#4ade80] p-3 flex flex-col justify-center text-[#74ff74] font-mono text-[11px] shadow-inner"
              >
                {hoveredProp === 'receipt' && (
                  <>
                    <div className="font-pixel text-[10px] text-[#fde047] mb-1">
                      CH-02 // AUDIT RECEIPT
                    </div>
                    <div>• Grade A–D execution score</div>
                    <div>• PumpSwap -4.8% bleed X-Ray</div>
                  </>
                )}
                {hoveredProp === 'rwa' && (
                  <>
                    <div className="font-pixel text-[10px] text-[#38bdf8] mb-1">
                      CH-03 // RWA STOCK ORACLE
                    </div>
                    <div>• NVDAx +1.8% vs Nasdaq</div>
                    <div>• TSLAx · AAPLx · SPYx · COINx</div>
                  </>
                )}
                {hoveredProp === 'shield' && (
                  <>
                    <div className="font-pixel text-[10px] text-[#4ade80] mb-1">
                      CH-04 // SWAP GUARD + BLINK
                    </div>
                    <div>• Safe bps via 1m volatility</div>
                    <div>• Blocks sandwich traps</div>
                  </>
                )}
              </div>
            )}
          </div>
        </div>

        {/* FLOATING PIXEL STICKER PROPS (EXACT EXTRACTED CONCEPT ART) */}
        <div className="flex md:flex-col items-center justify-center gap-3 sm:gap-4">
          <Link
            href="/audit"
            onMouseEnter={() => setHoveredProp('receipt')}
            onMouseLeave={() => setHoveredProp('tv')}
            className="group flex flex-col items-center cursor-pointer transition-transform hover:-translate-y-1 hover:-rotate-3"
            title="Hover to preview Wallet Receipt · Click to open /audit"
          >
            <StickerReceiptRoll className="w-[82px] sm:w-[96px] h-auto drop-shadow-[2px_3px_0_rgba(11,26,16,0.5)]" />
          </Link>

          <Link
            href="/dexes?filter=rwa"
            onMouseEnter={() => setHoveredProp('rwa')}
            onMouseLeave={() => setHoveredProp('tv')}
            className="group flex flex-col items-center cursor-pointer transition-transform hover:-translate-y-1 hover:rotate-3"
            title="Hover to preview RWA Stocks · Click to open /dexes"
          >
            <StickerRwaNewspaper className="w-[104px] sm:w-[122px] h-auto drop-shadow-[2px_3px_0_rgba(11,26,16,0.5)]" />
          </Link>

          <Link
            href="/guard"
            onMouseEnter={() => setHoveredProp('shield')}
            onMouseLeave={() => setHoveredProp('tv')}
            className="group flex flex-col items-center cursor-pointer transition-transform hover:-translate-y-1 hover:-rotate-3"
            title="Hover to preview Swap Guard · Click to open /guard"
          >
            <StickerGuardShield className="w-[70px] sm:w-[82px] h-auto drop-shadow-[2px_3px_0_rgba(11,26,16,0.5)]" />
          </Link>
        </div>
      </div>

      {/* STITCHED CREAM WARNING COUPON CUTOUT */}
      <div className="max-w-[650px] mx-auto relative">
        <div
          className="relative bg-[#fdf6dc] text-[#0b1a10] border-2 border-[#0b1a10] px-5 py-2.5 text-center shadow-[4px_4px_0_var(--border-main)]"
          style={{
            outline: '2px dashed #0b1a10',
            outlineOffset: '-6px',
          }}
        >
          <span
            className="hidden sm:block w-3.5 h-3.5 rounded-full bg-[var(--bg-grid)] border-r-2 border-[#0b1a10] absolute -left-2 top-1/2 -translate-y-1/2"
            aria-hidden="true"
          />
          <span
            className="hidden sm:block w-3.5 h-3.5 rounded-full bg-[var(--bg-grid)] border-l-2 border-[#0b1a10] absolute -right-2 top-1/2 -translate-y-1/2"
            aria-hidden="true"
          />

          <div className="font-pixel text-[10px] sm:text-xs tracking-wide uppercase">
            {guardOn
              ? `✓ GUARD ACTIVE · SAVED +$${savedTotal} · LATEST: ${events[0]?.label} (${events[0]?.deltaText})`
              : `⚠ CLICK RED LIZARD BUTTON ON TV · LATEST: ${events[0]?.label} (${events[0]?.deltaText})`}
          </div>
          <div className="mt-1 flex flex-wrap items-center justify-center gap-4 text-[10px] font-pixel">
            <Link href="/audit" className="underline text-[#9e0b1c] hover:text-[#e61e3a]">
              [X-RAY MY WALLET →]
            </Link>
            <Link href="/guard" className="underline text-[#047857] hover:text-[#00a854]">
              [PROTECT NEXT SWAP →]
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
