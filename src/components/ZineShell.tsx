'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { WalletMultiButton } from '@solana/wallet-adapter-react-ui';
import {
  playClickSound,
  playNavSound,
  playSuccessSound,
  playToggleSound,
  setSfxEnabledState,
} from '@/lib/audioEngine';
import { GeckoRadio } from './GeckoRadio';
import {
  PixelGeckoAvatar,
  ScalepediaGlobe,
} from './PixelSprites';

type ThemeMode = 'zine' | 'dark' | 'crt' | 'punk';

interface ShoutItem {
  handle: string;
  color: string;
  text: string;
}

const INITIAL_SHOUTS: ShoutItem[] = [
  { handle: 'gecko#99a1', color: '#74FF74', text: 'meteora saved me +$14.20 lol' },
  { handle: 'anon#f8fd', color: '#FF6B6B', text: 'pumpswap ate -4.8% on my buy' },
  { handle: 'sol#42bc', color: '#5EEAD4', text: 'nvdax +1.8% vs nasdaq today' },
  { handle: 'lizard#01', color: '#FACC15', text: 'stop mashing swap!!' },
];

function isNyseOpenNow(date: Date): boolean {
  try {
    const etStr = date.toLocaleString('en-US', { timeZone: 'America/New_York' });
    const et = new Date(etStr);
    const day = et.getDay();
    if (day === 0 || day === 6) return false;
    const mins = et.getHours() * 60 + et.getMinutes();
    return mins >= 9 * 60 + 30 && mins < 16 * 60;
  } catch {
    return false;
  }
}

export function ZineShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [theme, setTheme] = useState<ThemeMode>('zine');
  const [swapsWeighed, setSwapsWeighed] = useState(14820);
  const [nyseOpen, setNyseOpen] = useState(false);
  const [etClock, setEtClock] = useState('--:--:--');
  const [shouts, setShouts] = useState<ShoutItem[]>(INITIAL_SHOUTS);
  const [shoutDraft, setShoutDraft] = useState('');
  const [badgeCopied, setBadgeCopied] = useState(false);
  const [fxEnabled, setFxEnabled] = useState(true);
  const [sfxEnabled, setSfxEnabled] = useState(true);
  const [ripples, setRipples] = useState<{ x: number; y: number; id: number }[]>([]);
  const [crumbs, setCrumbs] = useState<{ x: number; y: number; icon: string; id: number }[]>([]);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const fxIdRef = useRef(0);
  const lastCrumbRef = useRef({ t: 0, x: -999, y: -999, idx: 0 });

  // Sync theme + SFX mute preference to DOM & audioEngine
  useEffect(() => {
    const saved = window.localStorage.getItem('scales_theme') as ThemeMode | null;
    const savedSfx = window.localStorage.getItem('scales_sfx');
    if (saved && ['zine', 'dark', 'crt', 'punk'].includes(saved)) {
      document.documentElement.setAttribute('data-theme', saved);
    }
    if (savedSfx === 'off') {
      setSfxEnabledState(false);
    }
    const t = window.setTimeout(() => {
      if (saved && ['zine', 'dark', 'crt', 'punk'].includes(saved)) {
        setTheme(saved);
      }
      if (savedSfx === 'off') {
        setSfxEnabled(false);
      }
    }, 0);
    return () => window.clearTimeout(t);
  }, []);

  const toggleSfx = () => {
    setSfxEnabled((prev) => {
      const next = !prev;
      setSfxEnabledState(next);
      window.localStorage.setItem('scales_sfx', next ? 'on' : 'off');
      if (next) playToggleSound(true);
      return next;
    });
  };

  const switchTheme = (next: ThemeMode) => {
    setTheme(next);
    document.documentElement.setAttribute('data-theme', next);
    window.localStorage.setItem('scales_theme', next);
  };

  // Listen to custom swap events from the Lizard TV button to increment LCD counter
  useEffect(() => {
    const onSwapCount = () => setSwapsWeighed((c) => c + 1);
    window.addEventListener('scales:swap-event', onSwapCount);
    return () => window.removeEventListener('scales:swap-event', onSwapCount);
  }, []);

  // Dual Market Clock (NYC Eastern vs Solana 24/7)
  useEffect(() => {
    const tick = () => {
      const now = new Date();
      setNyseOpen(isNyseOpenNow(now));
      setEtClock(
        now.toLocaleTimeString('en-US', {
          timeZone: 'America/New_York',
          hour12: false,
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        }),
      );
    };
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, []);

  // Reel-inspired Pond Ripple click, CRT Phosphor Flashlight, and subtle Zine Crumbs trail
  useEffect(() => {
    const crumbIcons = ['🦎', '🧾', '🪙', '🛡️', '★'];

    const handlePointerDown = (e: PointerEvent) => {
      const target = e.target as HTMLElement | null;

      // Global tactile UI SFX dispatcher across every interactive action
      if (target && !target.closest('[data-sfx="custom"]')) {
        const actionEl = target.closest(
          'button, a[href], summary, [role="button"], tr.cursor-pointer'
        ) as HTMLElement | null;
        if (actionEl) {
          const mode = actionEl.getAttribute('data-sfx');
          if (mode === 'success') playSuccessSound();
          else if (mode === 'toggle') playToggleSound(true);
          else if (actionEl.tagName === 'A' || actionEl.tagName === 'SUMMARY') playNavSound();
          else playClickSound();
        }
      }

      if (!fxEnabled) return;
      if (target && ['INPUT', 'TEXTAREA', 'SELECT', 'CANVAS'].includes(target.tagName)) return;
      const id = ++fxIdRef.current;
      setRipples((prev) => [...prev.slice(-3), { x: e.clientX, y: e.clientY, id }]);
      window.setTimeout(() => {
        setRipples((prev) => prev.filter((r) => r.id !== id));
      }, 540);
    };

    const handlePointerMove = (e: MouseEvent) => {
      if (!fxEnabled) return;
      // Zero-rerender CSS var update for [CRT] phosphor flashlight
      document.documentElement.style.setProperty('--mx', `${e.clientX}px`);
      document.documentElement.style.setProperty('--my', `${e.clientY}px`);

      const now = performance.now();
      const dist = Math.hypot(e.clientX - lastCrumbRef.current.x, e.clientY - lastCrumbRef.current.y);
      if (now - lastCrumbRef.current.t > 125 && dist > 56) {
        const nextIdx = (lastCrumbRef.current.idx + 1) % crumbIcons.length;
        lastCrumbRef.current = { t: now, x: e.clientX, y: e.clientY, idx: nextIdx };
        const cid = ++fxIdRef.current;
        setCrumbs((prev) => [
          ...prev.slice(-5),
          { x: e.clientX, y: e.clientY, icon: crumbIcons[nextIdx], id: cid },
        ]);
        window.setTimeout(() => {
          setCrumbs((prev) => prev.filter((c) => c.id !== cid));
        }, 650);
      }
    };

    window.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('mousemove', handlePointerMove, { passive: true });
    return () => {
      window.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('mousemove', handlePointerMove);
    };
  }, [fxEnabled]);

  const submitShout = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = shoutDraft.trim();
    if (!clean) return;
    setShouts((prev) => [
      { handle: 'you#lizr', color: '#16D959', text: clean.slice(0, 80) },
      ...prev.slice(0, 7),
    ]);
    setShoutDraft('');
  };

  const copyBadgeHtml = () => {
    const html = `<a href="https://scales.trade" title="SCALES - Weigh Every Solana Fill"><img src="https://scales.trade/gecko-blink.svg" width="88" height="31" alt="SCALES" /></a>`;
    navigator.clipboard?.writeText(html);
    setBadgeCopied(true);
    window.setTimeout(() => setBadgeCopied(false), 1800);
  };

  const navLinkClass = (href: string) => {
    const active = pathname === href || (href !== '/' && pathname.startsWith(href));
    return `block w-full text-left px-2.5 py-1 text-[12px] font-bold border-b border-[var(--border-main)] transition-all ${
      active
        ? 'bg-[var(--accent-primary)] text-[#0B1A10] tracking-wider'
        : 'hover:tracking-wider hover:bg-[var(--surface-muted)]'
    }`;
  };

  return (
    <div className="min-h-screen flex flex-col relative">
      {/* CRT Phosphor Flashlight Beam (visible in [CRT] theme when FX is ON) */}
      {fxEnabled && (
        <div
          aria-hidden="true"
          className="crt-flashlight-overlay fixed inset-0 pointer-events-none z-[85]"
        />
      )}

      {/* Subtle Fading Zine Crumb Trail */}
      {crumbs.map((c) => (
        <span
          key={c.id}
          aria-hidden="true"
          className="scales-crumb fixed pointer-events-none z-[95] text-xs select-none"
          style={{ left: c.x, top: c.y }}
        >
          {c.icon}
        </span>
      ))}

      {/* Pond Ripple Click Rings + Pixel Gecko Spark */}
      {ripples.map((r) => (
        <div
          key={r.id}
          aria-hidden="true"
          className="fixed pointer-events-none z-[100] -translate-x-1/2 -translate-y-1/2 flex items-center justify-center"
          style={{ left: r.x, top: r.y }}
        >
          <span
            className="scales-ripple-ring rounded-full border-2"
            style={{ borderColor: 'var(--accent-primary)' }}
          />
          <span className="absolute text-xs font-pixel" style={{ color: 'var(--accent-hot)' }}>
            🦎
          </span>
        </div>
      ))}

      {/* TOP MARQUEE BAR */}
      <header
        className="w-full border-b-2 border-[var(--border-main)] overflow-hidden py-1.5 select-none"
        style={{ background: 'var(--ticker-bg)', color: 'var(--ticker-ink)' }}
      >
        <div className="marquee-track font-pixel text-[11px] sm:text-xs gap-8">
          <span>
            ★ DON&apos;T MASH SWAP LIKE A LIZARD ★ WEIGH EVERY FILL ON THE SCALES ★{' '}
            {nyseOpen ? 'NYSE: OPEN' : 'NYSE: CLOSED'} · SOLANA RWA STOCKS LIVE 24/7 ★ POWERED BY
            COINGECKO ANALYST API ★
          </span>
          <span aria-hidden="true">
            ★ DON&apos;T MASH SWAP LIKE A LIZARD ★ WEIGH EVERY FILL ON THE SCALES ★{' '}
            {nyseOpen ? 'NYSE: OPEN' : 'NYSE: CLOSED'} · SOLANA RWA STOCKS LIVE 24/7 ★ POWERED BY
            COINGECKO ANALYST API ★
          </span>
        </div>
      </header>

      {/* MOBILE TOP BAR */}
      <div className="lg:hidden flex items-center justify-between px-3 py-2 border-b-2 border-[var(--border-main)] bg-[var(--surface)]">
        <Link href="/" className="font-display font-extrabold text-lg tracking-tight">
          🦎 SCALES.TRADE
        </Link>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => switchTheme('zine')}
            className={`px-2 py-1 text-[10px] font-pixel border-2 border-[#0b1a10] cursor-pointer ${
              theme === 'zine' ? 'bg-[#fff59d] text-[#0b1a10] underline' : 'bg-[var(--surface-muted)] text-[var(--ink)]'
            }`}
          >
            ☀️ LIGHT
          </button>
          <button
            type="button"
            onClick={() => switchTheme('dark')}
            className={`px-2 py-1 text-[10px] font-pixel border-2 border-[#0b1a10] cursor-pointer ${
              theme === 'dark' ? 'bg-[#1e293b] text-[#f8fafc] underline' : 'bg-[var(--surface-muted)] text-[var(--ink)]'
            }`}
          >
            🌙 DARK
          </button>
          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            className="win95-btn px-2.5 py-1 text-[10px] font-pixel"
          >
            {mobileMenuOpen ? 'CLOSE ✕' : 'MENU ☰'}
          </button>
        </div>
      </div>

      {/* 3-COLUMN INDIE-WEB DESKTOP FRAME */}
      <div className="flex-1 w-full max-w-[1440px] mx-auto px-2 sm:px-4 py-3 grid grid-cols-1 lg:grid-cols-[236px_minmax(0,1fr)_248px] gap-3.5 items-start">
        {/* ==================== LEFT SIDEBAR ==================== */}
        <aside
          className={`${
            mobileMenuOpen ? 'flex' : 'hidden'
          } lg:flex flex-col gap-3 candy-stripes p-2.5 border-2 border-[var(--border-main)] shadow-[var(--shadow-hard)]`}
        >
          {/* Gecko Avatar + Sleeping WebGecko pet baked cleanly */}
          <div className="pt-1 pb-0.5 flex flex-col items-center">
            <PixelGeckoAvatar mood={pathname === '/guard' ? 'guard' : 'cold'} />
          </div>

          {/* Wallet Connect (Wrapped for Zine styling) */}
          <div className="scales-wallet-wrap">
            <WalletMultiButton />
          </div>

          {/* NomnomNami-style Color-Coded Rounded Dropdown Pills */}
          <nav aria-label="Zine navigation" className="flex flex-col gap-2">
            <details open className="rounded-md border-2 border-[var(--border-main)] bg-[var(--surface)] shadow-[2px_2px_0_var(--border-main)] overflow-hidden">
              <summary className="cursor-pointer px-3 py-1.5 font-pixel text-[11px] bg-[#D9B8FF] text-[#0B1A10] flex items-center justify-between select-none">
                <span>X-RAY</span>
                <span>▼</span>
              </summary>
              <div className="flex flex-col border-t-2 border-[var(--border-main)]">
                <Link href="/" className={navLinkClass('/')}>
                  🏠 HOME / LIZARD TV
                </Link>
                <Link href="/audit" className={navLinkClass('/audit')}>
                  🧾 AUDIT WALLET
                </Link>
              </div>
            </details>

            <details open className="rounded-md border-2 border-[var(--border-main)] bg-[var(--surface)] shadow-[2px_2px_0_var(--border-main)] overflow-hidden">
              <summary className="cursor-pointer px-3 py-1.5 font-pixel text-[11px] bg-[#FFD39E] text-[#0B1A10] flex items-center justify-between select-none">
                <span>STOCKS</span>
                <span>▼</span>
              </summary>
              <div className="flex flex-col border-t-2 border-[var(--border-main)]">
                <Link href="/guard?tab=rwa" className={navLinkClass('/guard')}>
                  📈 RWA STOCK GUARD
                </Link>
                <Link href="/dexes" className={navLinkClass('/dexes')}>
                  📊 DEX BENCHMARK
                </Link>
              </div>
            </details>

            <details open className="rounded-md border-2 border-[var(--border-main)] bg-[var(--surface)] shadow-[2px_2px_0_var(--border-main)] overflow-hidden">
              <summary className="cursor-pointer px-3 py-1.5 font-pixel text-[11px] bg-[#B5F59C] text-[#0B1A10] flex items-center justify-between select-none">
                <span>LIZARDS</span>
                <span>▼</span>
              </summary>
              <div className="flex flex-col border-t-2 border-[var(--border-main)]">
                <Link href="/guard" className={navLinkClass('/guard')}>
                  🛡️ SWAP GUARD
                </Link>
                <Link href="/scalepedia" className={navLinkClass('/scalepedia')}>
                  🌐 SCALEPEDIA
                </Link>
              </div>
            </details>
          </nav>

          {/* Velvet-Blue Dual Market Clocks */}
          <div className="rounded-md bg-[var(--surface)] border-2 border-[var(--border-main)] shadow-[2px_2px_0_var(--border-main)] p-2 text-[11px]">
            <div className="font-pixel text-[10px] border-b border-[var(--border-main)] pb-1 mb-1.5 flex items-center justify-between">
              <span>Dual Market Clock</span>
              <span className="font-mono text-[9px]">{etClock}</span>
            </div>
            <div className="flex items-center justify-between py-0.5 font-mono text-xs">
              <span>NYSE:</span>
              <span
                className={`font-pixel text-[10px] px-1.5 py-0.5 border border-[var(--border-main)] ${
                  nyseOpen ? 'bg-[#16D959] text-[#0B1A10]' : 'bg-[#FF5C6C] text-white'
                }`}
              >
                {nyseOpen ? 'OPEN' : 'CLOSED'}
              </span>
            </div>
            <div className="flex items-center justify-between py-0.5 mt-1 font-mono text-xs">
              <span>SOL RWA:</span>
              <span className="font-pixel text-[10px] px-1.5 py-0.5 border border-[var(--border-main)] bg-[#16D959] text-[#0B1A10]">
                24/7
              </span>
            </div>
          </div>

          {/* Retro LCD Swaps Counter */}
          <div className="text-center">
            <div className="font-pixel text-[9px] tracking-wider mb-1 text-[var(--ink)]">
              LCD Swaps Weighed:
            </div>
            <div className="bg-[#08120B] border-[3px] border-[#475569] outline outline-2 outline-[#0B1A10] py-1 px-2 font-lcd text-2xl tracking-[0.22em] text-[#4ade80] shadow-[2px_2px_0_var(--border-main)]">
              {String(swapsWeighed).padStart(6, '0')}
            </div>
          </div>

          {/* 4-Theme Switcher: [ZINE] [DARK] [CRT] [PUNK] + FX Toggle */}
          <div className="space-y-1.5 pt-0.5">
            <div className="grid grid-cols-2 gap-1.5">
              {(
                [
                  { id: 'zine', label: '☀️ LIGHT', bg: '#fff59d', fg: '#0b1a10' },
                  { id: 'dark', label: '🌙 DARK', bg: '#1e293b', fg: '#f8fafc' },
                  { id: 'crt', label: '📺 CRT', bg: '#86efac', fg: '#0b1a10' },
                  { id: 'punk', label: '⚡ PUNK', bg: '#e9d5ff', fg: '#0b1a10' },
                ] as { id: ThemeMode; label: string; bg: string; fg: string }[]
              ).map(({ id, label, bg, fg }) => (
                <button
                  key={id}
                  type="button"
                  data-sfx="toggle"
                  onClick={() => switchTheme(id)}
                  style={{ backgroundColor: bg, color: fg }}
                  className={`py-1 text-[10px] font-pixel border-2 border-[#0b1a10] cursor-pointer transition-transform ${
                    theme === id
                      ? 'shadow-[0_0_0_#0b1a10] translate-x-[1px] translate-y-[1px] underline'
                      : 'shadow-[2px_2px_0_#0b1a10] hover:-translate-y-0.5'
                  }`}
                >
                  [{label}]
                </button>
              ))}
            </div>
            <div className="grid grid-cols-2 gap-1">
              <button
                type="button"
                data-sfx="toggle"
                onClick={() => setFxEnabled((f) => !f)}
                className={`py-0.5 text-[9px] font-pixel border border-[var(--border-main)] cursor-pointer ${
                  fxEnabled
                    ? 'bg-[#0b1a10] text-[#b4f900]'
                    : 'bg-[var(--surface-muted)] text-[var(--ink-muted)]'
                }`}
                title="Toggle Pond Ripple, CRT Flashlight & Sticker Trail effects"
              >
                {fxEnabled ? '✨ FX: ON' : '○ FX: OFF'}
              </button>
              <button
                type="button"
                data-sfx="custom"
                onClick={toggleSfx}
                className={`py-0.5 text-[9px] font-pixel border border-[var(--border-main)] cursor-pointer ${
                  sfxEnabled
                    ? 'bg-[#0b1a10] text-[#3DDC97]'
                    : 'bg-[var(--surface-muted)] text-[var(--ink-muted)]'
                }`}
                title="Toggle tactile UI action sound effects"
              >
                {sfxEnabled ? '🔊 SFX: ON' : '🔇 SFX: OFF'}
              </button>
            </div>
          </div>
        </aside>

        {/* ==================== CENTER STAGE ==================== */}
        <main className="zine-grid-bg border-2 border-[var(--border-main)] shadow-[var(--shadow-hard)] p-3 sm:p-5 min-w-0">
          {/* Quick Top Light / Dark Switcher Bar */}
          <div className="hidden lg:flex items-center justify-end gap-1.5 mb-2">
            <span className="text-[9px] font-pixel text-[var(--ink-muted)] mr-1">MODE:</span>
            <button
              type="button"
              data-sfx="toggle"
              onClick={() => switchTheme('zine')}
              className={`px-2 py-0.5 text-[9px] font-pixel border-2 border-[#0b1a10] cursor-pointer transition-transform ${
                theme === 'zine'
                  ? 'bg-[#fff59d] text-[#0b1a10] font-bold underline'
                  : 'bg-[var(--surface)] text-[var(--ink)] hover:-translate-y-0.5'
              }`}
            >
              [☀️ LIGHT]
            </button>
            <button
              type="button"
              data-sfx="toggle"
              onClick={() => switchTheme('dark')}
              className={`px-2 py-0.5 text-[9px] font-pixel border-2 border-[#0b1a10] cursor-pointer transition-transform ${
                theme === 'dark'
                  ? 'bg-[#1e293b] text-[#f8fafc] font-bold underline'
                  : 'bg-[var(--surface)] text-[var(--ink)] hover:-translate-y-0.5'
              }`}
            >
              [🌙 DARK]
            </button>
          </div>
          {children}
        </main>

        {/* ==================== RIGHT SIDEBAR ==================== */}
        <aside className="flex flex-col gap-3">
          {/* Winamp Gecko Radio */}
          <GeckoRadio />

          {/* Shoutbox / Dark Terminal inside Win95 Chrome */}
          <div className="win95-window p-1.5">
            <div className="bg-[#c0c0c0] text-[#0b1a10] border-b border-[#808080] px-2 py-0.5 flex items-center justify-between text-[11px] font-pixel">
              <span>SHOUTBOX</span>
              <div className="flex gap-0.5 text-[9px]">
                <span className="win95-btn px-1 leading-none">_</span>
                <span className="win95-btn px-1 leading-none">□</span>
                <span className="win95-btn px-1 leading-none text-[#e61e3a]">✕</span>
              </div>
            </div>
            <div className="mt-1.5 bg-[#121614] text-[#e8ffe8] border-2 border-[#475569] p-2 h-44 overflow-y-auto text-[11px] font-mono space-y-1.5">
              {shouts.map((s, idx) => (
                <div key={idx} className="leading-snug border-b border-white/10 pb-1 last:border-0">
                  <span className="font-bold mr-1" style={{ color: s.color }}>
                    {s.handle}:
                  </span>
                  <span className="text-[#e8ffe8]">{s.text}</span>
                </div>
              ))}
            </div>
            <form onSubmit={submitShout} className="mt-1.5 flex gap-1">
              <input
                type="text"
                value={shoutDraft}
                onChange={(e) => setShoutDraft(e.target.value)}
                placeholder="shout slippage..."
                maxLength={80}
                aria-label="Shoutbox message"
                className="flex-1 min-w-0 px-1.5 py-0.5 text-[11px] bg-[#121614] text-[#e8ffe8] placeholder:text-[#64748b] border border-[#0B1A10]"
              />
              <button
                type="submit"
                data-sfx="success"
                className="win95-btn px-2 py-0.5 text-[10px] font-pixel cursor-pointer"
              >
                ➤
              </button>
            </form>
          </div>

          {/* Scalepedia Mini Wiki Card */}
          <Link
            href="/scalepedia"
            className="rounded-md bg-[var(--surface-paper)] border-2 border-[var(--border-main)] shadow-[3px_3px_0_var(--border-main)] p-2.5 flex items-center gap-2.5 hover:-translate-y-0.5 transition-transform"
          >
            <ScalepediaGlobe />
            <div className="min-w-0">
              <div className="font-display font-extrabold text-sm tracking-wide text-[var(--ink)]">
                SCALEPEDIA
              </div>
              <div className="text-[11px] text-[var(--ink-muted)] leading-tight">
                Free Slippage &amp; RWA Wiki →
              </div>
            </div>
          </Link>

          {/* 88x31 Dark-Framed Neon Badges (Concept Art match) */}
          <div className="space-y-1.5">
            <div className="grid grid-cols-2 gap-1.5 font-pixel text-[9px] text-center">
              <a
                href="https://www.coingecko.com/en/api"
                target="_blank"
                rel="noreferrer"
                className="bg-[#0b140d] text-[#a3e635] border-2 border-[#a3e635] outline outline-1 outline-[#0b1a10] py-1.5 px-1 hover:translate-y-[-1px]"
              >
                COINGECKO
              </a>
              <Link
                href="/guard"
                className="bg-[#0b1014] text-[#38bdf8] border-2 border-[#38bdf8] outline outline-1 outline-[#0b1a10] py-1.5 px-1 hover:translate-y-[-1px]"
              >
                SOLANA
              </Link>
              <Link
                href="/scalepedia"
                className="bg-[#160b14] text-[#f472b6] border-2 border-[#f472b6] outline outline-1 outline-[#0b1a10] py-1.5 px-1 hover:translate-y-[-1px]"
              >
                NO AI SLOP
              </Link>
              <Link
                href="/dexes?filter=rwa"
                className="bg-[#0b1410] text-[#4ade80] border-2 border-[#4ade80] outline outline-1 outline-[#0b1a10] py-1.5 px-1 hover:translate-y-[-1px]"
              >
                RWA STOCKS
              </Link>
            </div>
            <button
              type="button"
              data-sfx="success"
              onClick={copyBadgeHtml}
              className="w-full win95-btn py-1 text-[9px] font-pixel cursor-pointer"
            >
              {badgeCopied ? '✓ COPIED 88×31 HTML!' : 'COPY 88×31 LINK BADGE'}
            </button>
          </div>
        </aside>
      </div>

      {/* BOTTOM MARQUEE + MANDATORY COINGECKO ATTRIBUTION FOOTER */}
      <footer className="mt-auto border-t-2 border-[var(--border-main)] bg-[var(--ticker-bg)] text-[var(--ticker-ink)]">
        <div className="overflow-hidden py-1 border-b border-white/15">
          <div className="marquee-track font-pixel text-[11px] gap-10">
            <span>
              🦎 LIZARD. LIZARD. LIZARD. 🦎 AUDIT YOUR SOLANA WALLET 🦎 CHECK RWA STOCK PREMIUMS 🦎
              EXECUTE GUARDED SWAPS VIA JUPITER 🦎
            </span>
            <span aria-hidden="true">
              🦎 LIZARD. LIZARD. LIZARD. 🦎 AUDIT YOUR SOLANA WALLET 🦎 CHECK RWA STOCK PREMIUMS 🦎
              EXECUTE GUARDED SWAPS VIA JUPITER 🦎
            </span>
          </div>
        </div>
        <div className="max-w-[1440px] mx-auto px-4 py-2.5 flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] font-sans text-white/90">
          <div>
            <strong>Powered by CoinGecko</strong> · On-chain data provided by{' '}
            <a
              href="https://www.geckoterminal.com/"
              target="_blank"
              rel="noreferrer"
              className="underline text-[#3DDC97]"
            >
              GeckoTerminal
            </a>
          </div>
          <div className="text-white/75 text-center sm:text-right">
            Execution Grades, Slippage Scores &amp; Swap Guard rules are computed by SCALES, not
            CoinGecko.
          </div>
        </div>
      </footer>
    </div>
  );
}
