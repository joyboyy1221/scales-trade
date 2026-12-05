'use client';

import React, { useState } from 'react';
import { AnalyzedSwap, OhlcvCandle } from '@/lib/executionMath';

interface CandleAutopsyChartProps {
  swap: AnalyzedSwap;
  onPopOut?: () => void;
  isPoppedOut?: boolean;
}

function fmtPrice(v: number): string {
  if (!Number.isFinite(v) || v <= 0) return '$0.00';
  if (v >= 100) return `$${v.toFixed(2)}`;
  if (v >= 1) return `$${v.toFixed(3)}`;
  if (v >= 0.01) return `$${v.toFixed(4)}`;
  return `$${v.toPrecision(4)}`;
}

function fmtTime(tsSec: number): string {
  const d = new Date(tsSec * 1000);
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

export function CandleAutopsyChart({
  swap,
  onPopOut,
  isPoppedOut = false,
}: CandleAutopsyChartProps) {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const parsedTs = Date.parse(swap.blockTimestamp);
  const swapTsSec =
    swap.matchedCandleTimestamp ||
    (Number.isFinite(parsedTs) ? Math.floor(parsedTs / 1000) : 0);

  const candles: OhlcvCandle[] =
    swap.candlesAroundSwap && swap.candlesAroundSwap.length > 0
      ? swap.candlesAroundSwap
      : [
          [
            swapTsSec,
            swap.benchmarkMidUsd,
            swap.fillPriceUsd,
            swap.benchmarkMidUsd * 0.995,
            swap.benchmarkMidUsd,
            swap.volumeUsd,
          ],
        ];

  const width = 680;
  const height = 270;
  const padL = 68;
  const padR = 96;
  const padT = 24;
  const padB = 34;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;

  const highs = candles.map((c) => c[2]);
  const lows = candles.map((c) => c[3]);
  const allVals = [...highs, ...lows, swap.fillPriceUsd, swap.benchmarkMidUsd].filter(
    (v) => Number.isFinite(v) && v > 0
  );
  const rawMin = allVals.length ? Math.min(...allVals) : 0.99;
  const rawMax = allVals.length ? Math.max(...allVals) : 1.01;
  const span = Math.max(rawMax - rawMin, rawMax * 0.015, 1e-10);
  const yMin = rawMin - span * 0.14;
  const yMax = rawMax + span * 0.14;

  const yForPrice = (price: number) =>
    padT + ((yMax - price) / (yMax - yMin)) * plotH;

  const stepX = plotW / Math.max(candles.length, 1);
  const candleW = Math.max(5, Math.min(18, stepX * 0.58));

  // Find closest candle to swap
  let fillIdx = candles.findIndex((c) => Math.abs(c[0] - swapTsSec) <= 60);
  if (fillIdx < 0) {
    fillIdx = candles.reduce((bestIdx, c, idx, arr) => {
      return Math.abs(c[0] - swapTsSec) < Math.abs(arr[bestIdx][0] - swapTsSec)
        ? idx
        : bestIdx;
    }, 0);
  }

  const fillX = padL + fillIdx * stepX + stepX / 2;
  const fillY = yForPrice(swap.fillPriceUsd);
  const midY = yForPrice(swap.benchmarkMidUsd);
  const isBad = swap.edgeBps < 0;
  const activeCandle = hoverIdx !== null ? candles[hoverIdx] : candles[fillIdx];

  const gridRows = 4;
  const yTicks = Array.from({ length: gridRows + 1 }, (_, i) => {
    const val = yMin + ((yMax - yMin) * i) / gridRows;
    return { val, y: yForPrice(val) };
  });

  return (
    <div className="win95-window p-2">
      {/* Win95 Window Header */}
      <div className="win95-titlebar px-2.5 py-1 flex items-center justify-between text-[11px] font-pixel mb-2">
        <span className="truncate">
          1M_CANDLE_AUTOPSY.EXE — {swap.displayPair} ({swap.poolDex.toUpperCase()})
        </span>
        <div className="flex items-center gap-1 shrink-0">
          {onPopOut && (
            <button
              type="button"
              onClick={onPopOut}
              className="win95-btn px-1.5 py-0.5 text-[9px] font-pixel cursor-pointer"
            >
              {isPoppedOut ? '[CLOSE]' : '[POP OUT]'}
            </button>
          )}
        </div>
      </div>

      {/* Sub-header stats */}
      <div className="px-2 py-1.5 bg-[var(--surface-paper)] border border-[var(--border-main)] flex flex-wrap items-center justify-between gap-2 text-[11px] mb-2">
        <div className="flex flex-wrap items-center gap-3">
          <span>
            YOUR FILL: <strong className="font-mono">{fmtPrice(swap.fillPriceUsd)}</strong>
          </span>
          <span>
            1M MARKET MID:{' '}
            <strong className="font-mono text-[var(--accent-cyan)]">
              {fmtPrice(swap.benchmarkMidUsd)}
            </strong>
          </span>
          <span>
            VERDICT:{' '}
            <strong className={isBad ? 'text-[#e61e3a]' : 'text-[#00a854]'}>
              {swap.edgeBps >= 0 ? '+' : ''}
              {swap.edgeBps} bps ({swap.usdImpact >= 0 ? '+' : '-'}${Math.abs(swap.usdImpact).toFixed(2)})
            </strong>
          </span>
        </div>
        <div className="text-[10px] font-pixel text-[var(--ink-muted)]">
          CANDLE: {fmtTime(activeCandle[0])} · VOL ${Math.round(activeCandle[5]).toLocaleString()}
        </div>
      </div>

      {/* Graph Paper SVG Canvas */}
      <div className="relative bg-[#0b1a10] border-2 border-[var(--border-main)] overflow-x-auto">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-auto min-w-[500px] block select-none"
        >
          {/* Graph paper gridlines */}
          {yTicks.map((t, i) => (
            <g key={i}>
              <line
                x1={padL}
                y1={t.y}
                x2={width - padR}
                y2={t.y}
                stroke="#1c3b27"
                strokeWidth="1"
                strokeDasharray="3 3"
              />
              <text
                x={padL - 6}
                y={t.y + 3}
                textAnchor="end"
                fill="#9ee8be"
                fontSize="10"
                fontFamily="monospace"
              >
                {fmtPrice(t.val)}
              </text>
            </g>
          ))}

          {/* Highlight column for the fill minute */}
          <rect
            x={padL + fillIdx * stepX}
            y={padT}
            width={stepX}
            height={plotH}
            fill={isBad ? 'rgba(230, 30, 58, 0.14)' : 'rgba(0, 255, 160, 0.12)'}
          />

          {/* 1m Benchmark Mid Dashed Line */}
          <line
            x1={padL}
            y1={midY}
            x2={width - padR}
            y2={midY}
            stroke="#00d9ff"
            strokeWidth="1.5"
            strokeDasharray="6 4"
          />

          {/* Candlesticks */}
          {candles.map((c, idx) => {
            const [, o, h, l, cl] = c;
            const cx = padL + idx * stepX + stepX / 2;
            const yHigh = yForPrice(h);
            const yLow = yForPrice(l);
            const yOpen = yForPrice(o);
            const yClose = yForPrice(cl);
            const bodyTop = Math.min(yOpen, yClose);
            const bodyH = Math.max(2, Math.abs(yOpen - yClose));
            const up = cl >= o;
            const color = up ? '#00ff9d' : '#ff4d6d';

            return (
              <g
                key={c[0] + '-' + idx}
                onMouseEnter={() => setHoverIdx(idx)}
                onMouseLeave={() => setHoverIdx(null)}
                className="cursor-crosshair"
              >
                <line x1={cx} y1={yHigh} x2={cx} y2={yLow} stroke={color} strokeWidth="1.5" />
                <rect
                  x={cx - candleW / 2}
                  y={bodyTop}
                  width={candleW}
                  height={bodyH}
                  fill={color}
                  stroke="#051009"
                  strokeWidth="1"
                />
                {idx % 4 === 0 && (
                  <text
                    x={cx}
                    y={height - 10}
                    textAnchor="middle"
                    fill="#9ee8be"
                    fontSize="9"
                    fontFamily="monospace"
                  >
                    {fmtTime(c[0])}
                  </text>
                )}
              </g>
            );
          })}

          {/* MARKET MID Gutter Badge (right margin, never occluded by candles) */}
          <g>
            <rect
              x={width - padR + 6}
              y={Math.min(height - padB - 14, Math.max(padT, midY - 8))}
              width="84"
              height="16"
              fill="#003244"
              stroke="#00d9ff"
              strokeWidth="1"
            />
            <text
              x={width - padR + 48}
              y={Math.min(height - padB - 3, Math.max(padT + 11, midY + 3))}
              textAnchor="middle"
              fill="#00d9ff"
              fontSize="9"
              fontFamily="monospace"
              fontWeight="bold"
            >
              MARKET MID
            </text>
          </g>

          {/* YOUR FILL Marker Dot + Label */}
          <circle
            cx={fillX}
            cy={fillY}
            r="6"
            fill={isBad ? '#e61e3a' : '#b4f900'}
            stroke="#ffffff"
            strokeWidth="2"
          />
          <rect
            x={Math.min(width - padR - 118, Math.max(padL, fillX - 52))}
            y={Math.max(padT + 2, fillY - 26)}
            width="116"
            height="17"
            fill={isBad ? '#e61e3a' : '#00a854'}
            stroke="#ffffff"
            strokeWidth="1"
          />
          <text
            x={Math.min(width - padR - 60, Math.max(padL + 58, fillX + 6))}
            y={Math.max(padT + 14, fillY - 14)}
            textAnchor="middle"
            fill="#ffffff"
            fontSize="9"
            fontFamily="monospace"
            fontWeight="bold"
          >
            YOUR FILL ({swap.edgeBps >= 0 ? '+' : ''}{swap.edgeBps}bps)
          </text>
        </svg>
      </div>

      {/* Candle OHLC Readout Footer */}
      <div className="mt-1.5 flex flex-wrap items-center justify-between text-[10px] font-mono text-[var(--ink-muted)] px-1">
        <span>
          O: {fmtPrice(activeCandle[1])} · H: {fmtPrice(activeCandle[2])} · L: {fmtPrice(activeCandle[3])} · C:{' '}
          {fmtPrice(activeCandle[4])}
        </span>
        <span>
          {swap.isRwaStock ? 'RWA STOCK POOL · ' : ''}CoinGecko 1m OHLCV Attribution
        </span>
      </div>
    </div>
  );
}

