import type { Metadata } from 'next';
import './globals.css';
import { WalletProvider } from '@/components/WalletProvider';
import { ZineShell } from '@/components/ZineShell';

export const metadata: Metadata = {
  title: 'SCALES.TRADE — Solana Execution X-Ray & Swap Guard',
  description:
    "Don't mash swap like a lizard. Audit Solana DEX slippage, compare tokenized stock RWA premiums, and execute guarded swaps via CoinGecko Analyst API & Jupiter.",
  icons: {
    icon: '/gecko-blink.svg',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" data-theme="zine">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Courier+Prime:ital,wght@0,400;0,700;1,400;1,700&family=Silkscreen:wght@400;700&family=Syne:wght@700;800&family=VT323&display=swap"
        />
      </head>
      <body className="min-h-screen antialiased">
        <WalletProvider>
          <ZineShell>{children}</ZineShell>
        </WalletProvider>
      </body>
    </html>
  );
}
