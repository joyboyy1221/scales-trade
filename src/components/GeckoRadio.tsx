'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';

interface RadioTrackItem {
  id: string;
  title: string;
  artist: string;
  genre: string;
  duration: number;
  streamUrl: string;
}

const INITIAL_REAL_TRACKS: RadioTrackItem[] = [
  { id: 'NR8EjJx', title: 'One More Time', artist: 'SantoRitmo', genre: 'Tech House', duration: 180, streamUrl: 'https://api.audius.co/v1/tracks/NR8EjJx/stream?app_name=SCALES' },
  { id: 'VQX2pKP', title: 'DOWN BAD | Melodic Guitar Trap Beat', artist: 'I.R.T Beats', genre: 'Hip-Hop/Rap', duration: 185, streamUrl: 'https://api.audius.co/v1/tracks/VQX2pKP/stream?app_name=SCALES' },
  { id: 'x5Bm6a3', title: 'Bear In Mind ft. The BloodFunks', artist: 'Grixxly', genre: 'Hip-Hop/Rap', duration: 214, streamUrl: 'https://api.audius.co/v1/tracks/x5Bm6a3/stream?app_name=SCALES' },
  { id: 'mkEBkRA', title: 'Flower In A Hurricane (Tom Budin Edit)', artist: 'Tom Budin', genre: 'Tech House', duration: 166, streamUrl: 'https://api.audius.co/v1/tracks/mkEBkRA/stream?app_name=SCALES' },
  { id: 'QZWlxEW', title: 'Die Young (Gaby Bau Rmix)', artist: 'GabyBau', genre: 'Dubstep', duration: 192, streamUrl: 'https://api.audius.co/v1/tracks/QZWlxEW/stream?app_name=SCALES' },
  { id: 'B5Am2AA', title: 'Love For The Game (Mao Silgrand Remix)', artist: 'Crypto Ravers', genre: 'House', duration: 180, streamUrl: 'https://api.audius.co/v1/tracks/B5Am2AA/stream?app_name=SCALES' },
  { id: 'mRqz49r', title: 'Drunken Banana', artist: 'Fer Bronckers', genre: 'Techno', duration: 298, streamUrl: 'https://api.audius.co/v1/tracks/mRqz49r/stream?app_name=SCALES' },
  { id: 'M2l69g9', title: 'Jack Got Jacked (Raar Edit)', artist: 'Raar', genre: 'Electronic', duration: 173, streamUrl: 'https://api.audius.co/v1/tracks/M2l69g9/stream?app_name=SCALES' },
  { id: 'QV1m13', title: 'AIRBUS RIDDIM (Dabow Flip)', artist: 'Dabow', genre: 'Latin', duration: 125, streamUrl: 'https://api.audius.co/v1/tracks/QV1m13/stream?app_name=SCALES' },
  { id: 'wz6xaKK', title: 'Redituable', artist: 'Jazcardan', genre: 'Ambient', duration: 189, streamUrl: 'https://api.audius.co/v1/tracks/wz6xaKK/stream?app_name=SCALES' },
  { id: 'BRdzZwJ', title: 'Off Kilter (Audius Exclusive)', artist: 'False Dawn', genre: 'Electronic', duration: 87, streamUrl: 'https://api.audius.co/v1/tracks/BRdzZwJ/stream?app_name=SCALES' },
  { id: 'AlEJ1qR', title: 'Esp', artist: 'Stephanno', genre: 'Drum & Bass', duration: 115, streamUrl: 'https://api.audius.co/v1/tracks/AlEJ1qR/stream?app_name=SCALES' },
  { id: '6EM64w9', title: 'Starburster (WALDN & Jayceeoh Remix)', artist: 'JAYCEEOH', genre: 'Dubstep', duration: 156, streamUrl: 'https://api.audius.co/v1/tracks/6EM64w9/stream?app_name=SCALES' },
  { id: 'QRz1mrW', title: 'LIKE THIS', artist: 'Avvz', genre: 'Electronic', duration: 136, streamUrl: 'https://api.audius.co/v1/tracks/QRz1mrW/stream?app_name=SCALES' },
  { id: 'JZ3BbX6', title: 'leftover szn x 2KEV2KRAY - Entlassen', artist: 'Phuture Collective', genre: 'Electronic', duration: 149, streamUrl: 'https://api.audius.co/v1/tracks/JZ3BbX6/stream?app_name=SCALES' },
  { id: 'QN05kPw', title: 'Flowmie Homie', artist: 'RRIO', genre: 'Dubstep', duration: 198, streamUrl: 'https://api.audius.co/v1/tracks/QN05kPw/stream?app_name=SCALES' },
  { id: 'pVxdKN5', title: 'Som de Rua (Audius Exclusive)', artist: 'Beetlejuke', genre: 'Electronic', duration: 155, streamUrl: 'https://api.audius.co/v1/tracks/pVxdKN5/stream?app_name=SCALES' },
  { id: 'ygg0pAZ', title: 'THE DEVOURER', artist: 'L3VITATE', genre: 'Dubstep', duration: 224, streamUrl: 'https://api.audius.co/v1/tracks/ygg0pAZ/stream?app_name=SCALES' },
  { id: 'NorPwzN', title: "Don't Let Me Go (BMORE CLUB)", artist: 'Beetlejuke', genre: 'Electronic', duration: 183, streamUrl: 'https://api.audius.co/v1/tracks/NorPwzN/stream?app_name=SCALES' },
  { id: 'AkP631g', title: 'Club Sounds Vol.14 (DJ Mix)', artist: 'Fer Bronckers', genre: 'Techno', duration: 3751, streamUrl: 'https://api.audius.co/v1/tracks/AkP631g/stream?app_name=SCALES' },
];

function fmtMmSs(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

function pickDifferentRandom(current: number, length: number): number {
  if (length <= 1) return 0;
  let next = Math.floor(Math.random() * length);
  if (next === current) next = (next + 1) % length;
  return next;
}

export function GeckoRadio() {
  const [tracks, setTracks] = useState<RadioTrackItem[]>(INITIAL_REAL_TRACKS);
  const [playing, setPlaying] = useState(false);
  const [buffering, setBuffering] = useState(false);
  const [shuffle, setShuffle] = useState(true);
  const [trackIdx, setTrackIdx] = useState(0);
  const [volume, setVolume] = useState(0.65);
  const [elapsed, setElapsed] = useState(0);
  const [eqBars, setEqBars] = useState<number[]>([35, 72, 52, 86, 62, 92, 46, 78, 54, 38]);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const eqStepRef = useRef(0);

  // Pick random initial song on client + refresh live trending Audius tracks
  useEffect(() => {
    const t = window.setTimeout(() => {
      setTrackIdx(Math.floor(Math.random() * INITIAL_REAL_TRACKS.length));
    }, 0);

    let active = true;
    fetch('/api/radio/tracks')
      .then((r) => r.json())
      .then((json) => {
        if (active && Array.isArray(json?.tracks) && json.tracks.length > 0) {
          setTracks(json.tracks);
        }
      })
      .catch(() => {});

    return () => {
      active = false;
      window.clearTimeout(t);
    };
  }, []);

  const currentTrack = tracks[trackIdx % tracks.length] || INITIAL_REAL_TRACKS[0];

  // Sync HTML5 Audio playback state & volume
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.volume = volume;
  }, [volume]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    if (playing) {
      const playPromise = audio.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(() => setBuffering(false));
      }
    } else {
      audio.pause();
    }
  }, [playing, trackIdx, currentTrack.streamUrl]);

  // Animate Winamp EQ visualizer smoothly when playing real audio
  useEffect(() => {
    if (!playing) return;
    const id = window.setInterval(() => {
      const s = ++eqStepRef.current;
      setEqBars(
        Array.from({ length: 10 }, (_, idx) => {
          const wave = (Math.sin(s * 0.75 + idx * 0.9) + Math.cos(s * 0.45 - idx * 0.6) + 2) / 4;
          return Math.round(wave * 82 + 16);
        })
      );
    }, 110);
    return () => window.clearInterval(id);
  }, [playing]);

  const advanceTrack = useCallback(
    (dir: 1 | -1 = 1) => {
      setElapsed(0);
      setBuffering(true);
      setTrackIdx((prev) => {
        if (shuffle) return pickDifferentRandom(prev, tracks.length);
        return (prev + dir + tracks.length) % tracks.length;
      });
    },
    [shuffle, tracks.length]
  );

  const handleRandomPlay = () => {
    setElapsed(0);
    setBuffering(true);
    setTrackIdx((prev) => pickDifferentRandom(prev, tracks.length));
    setPlaying(true);
  };

  const handleStop = () => {
    const audio = audioRef.current;
    if (audio) {
      audio.pause();
      audio.currentTime = 0;
    }
    setPlaying(false);
    setBuffering(false);
    setElapsed(0);
  };

  return (
    <div
      data-sfx="custom"
      className="bg-[#2a2e42] text-[#e2e8f0] border-2 border-[#0b1a10] p-1.5 shadow-[4px_4px_0_var(--border-main)]"
    >
      {/* Real HTML5 Audio Stream (Solana Audius Music API) */}
      <audio
        ref={audioRef}
        src={currentTrack.streamUrl}
        preload="none"
        onWaiting={() => setBuffering(true)}
        onPlaying={() => setBuffering(false)}
        onCanPlay={() => setBuffering(false)}
        onTimeUpdate={(e) => setElapsed((e.target as HTMLAudioElement).currentTime)}
        onEnded={() => advanceTrack(1)}
        onError={() => {
          if (playing) advanceTrack(1);
        }}
      />

      {/* Classic Winamp Dark Slate Bar */}
      <div className="bg-[#1b1e2e] border border-[#475569] px-2 py-0.5 flex items-center justify-between text-[9px] font-pixel tracking-wider">
        <span className="text-[#94a3b8]">
          WINAMP · {String((trackIdx % tracks.length) + 1).padStart(2, '0')}/{tracks.length}
        </span>
        <span className="text-[#3DDC97]">
          {playing ? (buffering ? '◐ LOADING' : '● LIVE ♪') : '○ READY'}
        </span>
      </div>

      {/* Black Spectrum LCD + Track Time / Radio Label */}
      <div className="mt-1.5 grid grid-cols-[1fr_auto] gap-1.5 items-stretch">
        <div className="bg-[#090d0a] border border-[#475569] p-1.5">
          <div className="flex items-end justify-between gap-[2px] h-9">
            {eqBars.map((h, i) => (
              <div
                key={i}
                className="flex-1 transition-all duration-100"
                style={{
                  height: `${playing ? h : 20 + ((i * 13) % 52)}%`,
                  background:
                    i % 4 === 0
                      ? 'linear-gradient(to top, #22c55e, #facc15, #ef4444)'
                      : 'linear-gradient(to top, #16a34a, #4ade80)',
                }}
              />
            ))}
          </div>
        </div>

        <div className="bg-[#090d0a] border border-[#475569] px-2 py-1 flex flex-col justify-between min-w-[92px]">
          <div className="font-pixel text-[9px] text-[#4ade80] leading-tight">
            AUDIUS
            <br />
            RADIO ♪
          </div>
          <div className="font-lcd text-xs text-[#fde047] truncate">
            {fmtMmSs(elapsed)}/{fmtMmSs(currentTrack.duration)}
          </div>
        </div>
      </div>

      {/* Real Song Title + Artist + Volume Slider */}
      <div className="mt-1.5 bg-[#1b1e2e] border border-[#475569] px-2 py-1 space-y-0.5">
        <div
          className="text-[11px] font-lcd text-[#4ade80] truncate leading-tight"
          title={`${currentTrack.artist} — ${currentTrack.title}`}
        >
          {currentTrack.title}
        </div>
        <div className="flex items-center justify-between gap-2">
          <span className="text-[9px] font-mono text-[#94a3b8] truncate">
            {currentTrack.artist} · {currentTrack.genre}
          </span>
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={volume}
            onChange={(e) => setVolume(parseFloat(e.target.value))}
            className="w-14 accent-[#4ade80] h-1.5 cursor-pointer shrink-0"
            aria-label="Radio volume"
          />
        </div>
      </div>

      {/* Classic Silver Winamp Transport Controls + Random Song */}
      <div className="mt-1.5 flex items-center gap-1">
        <button
          type="button"
          onClick={() => advanceTrack(-1)}
          className="win95-btn px-1.5 py-0.5 text-[9px] font-pixel cursor-pointer"
          title="Previous track"
        >
          |◀
        </button>
        <button
          type="button"
          onClick={() => {
            setBuffering(true);
            setPlaying(true);
          }}
          className="win95-btn px-2 py-0.5 text-[9px] font-pixel font-bold cursor-pointer flex-1"
          title="Play song"
        >
          ▶ PLAY
        </button>
        <button
          type="button"
          onClick={() => setPlaying((p) => !p)}
          className="win95-btn px-1.5 py-0.5 text-[9px] font-pixel cursor-pointer"
          title="Pause/Resume"
        >
          ❚❚
        </button>
        <button
          type="button"
          onClick={handleStop}
          className="win95-btn px-1.5 py-0.5 text-[9px] font-pixel cursor-pointer"
          title="Stop"
        >
          ■
        </button>
        <button
          type="button"
          onClick={() => advanceTrack(1)}
          className="win95-btn px-1.5 py-0.5 text-[9px] font-pixel cursor-pointer"
          title="Next track"
        >
          ▶|
        </button>
        <button
          type="button"
          onClick={handleRandomPlay}
          onContextMenu={(e) => {
            e.preventDefault();
            setShuffle((s) => !s);
          }}
          className={`px-1.5 py-0.5 text-[9px] font-pixel border border-black cursor-pointer ${
            shuffle ? 'bg-[#4ade80] text-[#0b1a10] font-bold' : 'win95-btn'
          }`}
          title="Play a random real song from 20 Audius tracks"
        >
          RND
        </button>
      </div>
    </div>
  );
}
