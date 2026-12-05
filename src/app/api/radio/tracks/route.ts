import { NextResponse } from 'next/server';

export interface RealRadioTrack {
  id: string;
  title: string;
  artist: string;
  genre: string;
  duration: number;
  streamUrl: string;
}

export const FALLBACK_AUDIUS_TRACKS: RealRadioTrack[] = [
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

export async function GET() {
  try {
    const res = await fetch(
      'https://api.audius.co/v1/tracks/trending?app_name=SCALES&limit=20',
      { next: { revalidate: 1800 } }
    );
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const json = await res.json();
    const rows = Array.isArray(json?.data) ? json.data : [];
    const tracks: RealRadioTrack[] = rows
      .filter((t: { id?: string; title?: string; is_streamable?: boolean }) => t?.id && t?.title && t?.is_streamable !== false)
      .slice(0, 20)
      .map((t: { id: string; title: string; genre?: string; duration?: number; user?: { name?: string } }) => ({
        id: t.id,
        title: t.title,
        artist: t.user?.name || 'Audius Artist',
        genre: t.genre || 'Music',
        duration: Number(t.duration) || 180,
        streamUrl: `https://api.audius.co/v1/tracks/${encodeURIComponent(t.id)}/stream?app_name=SCALES`,
      }));

    if (tracks.length >= 10) {
      return NextResponse.json({ source: 'audius-live', tracks });
    }
  } catch {
    // fallback below
  }

  return NextResponse.json({ source: 'audius-curated', tracks: FALLBACK_AUDIUS_TRACKS });
}

