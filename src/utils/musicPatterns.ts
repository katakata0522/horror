import type { MusicTrackId } from '../types/horror';

export interface MusicTrackMeta {
  id: MusicTrackId;
  label: string;
  description: string;
  tempoMs: number;
}

export const MUSIC_TRACKS: readonly MusicTrackMeta[] = [
  {
    id: 'musicbox',
    label: '壊れたオルゴール',
    description: 'わずかに音程が揺れる短調のオルゴール旋律',
    tempoMs: 760,
  },
  {
    id: 'corridor',
    label: '深夜の低音',
    description: '暗い廊下の蛍光灯と低い弦の持続音',
    tempoMs: 2400,
  },
  {
    id: 'rain',
    label: '雨の公衆電話',
    description: '深夜の雨音と遠くで響く単音ピアノ',
    tempoMs: 1850,
  },
  {
    id: 'silent',
    label: 'BGMなし',
    description: '環境音なし（静寂の中で聴く）',
    tempoMs: 0,
  },
];

// Haunting Japanese Hirajoshi / harmonic minor music-box phrase (MIDI notes, null = rest)
export const MUSICBOX_MELODY: readonly (number | null)[] = [
  74, // D5
  77, // F5
  76, // E5
  null,
  74, // D5
  69, // A4
  70, // Bb4
  null,
  73, // C#5
  74, // D5
  76, // E5
  70, // Bb4
  69, // A4
  null,
  65, // F4
  69, // A4
];

// Sparse lonely piano notes for midnight rain track
export const RAIN_PIANO_NOTES: readonly (number | null)[] = [
  62, // D4
  null,
  65, // F4
  null,
  null,
  64, // E4
  null,
  57, // A3
  null,
  61, // C#4
  null,
  null,
];

export function midiToFrequency(midi: number, detuneCents = 0): number {
  const raw = 440 * Math.pow(2, (midi - 69) / 12);
  if (detuneCents === 0) return raw;
  return raw * Math.pow(2, detuneCents / 1200);
}

export function clampVolume(volume: number): number {
  if (!Number.isFinite(volume)) return 0.7;
  return Math.min(1, Math.max(0, Math.round(volume * 100) / 100));
}

export function getNextNoteStep(
  track: MusicTrackId,
  stepIndex: number
): { midi: number | null; detuneCents: number } {
  if (track === 'musicbox') {
    const idx = ((stepIndex % MUSICBOX_MELODY.length) + MUSICBOX_MELODY.length) % MUSICBOX_MELODY.length;
    const midi = MUSICBOX_MELODY[idx];
    // Deterministic slight haunted pitch sag on later bars
    const detuneCents = idx % 5 === 3 ? -18 : idx % 3 === 1 ? -9 : 0;
    return { midi, detuneCents };
  }
  if (track === 'rain') {
    const idx = ((stepIndex % RAIN_PIANO_NOTES.length) + RAIN_PIANO_NOTES.length) % RAIN_PIANO_NOTES.length;
    return { midi: RAIN_PIANO_NOTES[idx], detuneCents: -6 };
  }
  return { midi: null, detuneCents: 0 };
}

export function getTrackMeta(id: MusicTrackId): MusicTrackMeta {
  return MUSIC_TRACKS.find((t) => t.id === id) ?? MUSIC_TRACKS[0];
}
