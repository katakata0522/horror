import { Music, Pause, Play, Volume2, VolumeX } from 'lucide-react';
import type { MusicTrackId, ScareIntensity } from '../types/horror';
import { MUSIC_TRACKS } from '../utils/musicPatterns';

interface AudioControlsBarProps {
  intensity?: ScareIntensity;
  onChangeIntensity?: (next: ScareIntensity) => void;
  soundEnabled: boolean;
  onToggleSound: () => void;
  musicTrack: MusicTrackId;
  musicPlaying: boolean;
  onChangeTrack: (track: MusicTrackId) => void;
  onToggleMusic: () => void;
  volume: number;
  onChangeVolume: (next: number) => void;
}

const INTENSITY_CHOICES: ReadonlyArray<{ value: ScareIntensity; label: string; hint: string }> = [
  { value: 'mild', label: '控えめ', hint: '強い点滅や急な脅かしを抑えます' },
  { value: 'normal', label: '通常', hint: '標準の演出で閲覧します' },
  { value: 'intense', label: '強め', hint: '点滅・音圧・視覚揺れを強めます' },
];

export function AudioControlsBar({
  intensity,
  onChangeIntensity,
  soundEnabled,
  onToggleSound,
  musicTrack,
  musicPlaying,
  onChangeTrack,
  onToggleMusic,
  volume,
  onChangeVolume,
}: AudioControlsBarProps) {
  const activeHint = INTENSITY_CHOICES.find((opt) => opt.value === intensity)?.hint ?? '';
  const isBgmActive = musicPlaying && soundEnabled && musicTrack !== 'silent';

  return (
    <div className="space-y-5">
      {/* Master Sound & Volume */}
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <span className="text-xs font-medium text-[#A39D93]">音声</span>
          <button
            type="button"
            onClick={onToggleSound}
            aria-pressed={soundEnabled}
            className={`inline-flex items-center gap-1.5 whitespace-nowrap border px-3 py-1.5 text-xs font-medium transition-colors duration-150 ${
              soundEnabled
                ? 'border-[#DC2626]/65 bg-[#7F1D1D]/25 text-[#FAF7F2]'
                : 'border-white/15 bg-[#141418] text-[#A39D93] hover:border-white/35 hover:text-white'
            }`}
          >
            {soundEnabled ? (
              <>
                <Volume2 className="h-3.5 w-3.5 text-[#DC2626]" aria-hidden="true" />
                <span>音声オン</span>
              </>
            ) : (
              <>
                <VolumeX className="h-3.5 w-3.5 text-[#A39D93]" aria-hidden="true" />
                <span>消音中</span>
              </>
            )}
          </button>
        </div>

        <label className="flex items-center gap-3 text-xs text-[#A39D93]">
          <span className="w-8 shrink-0">音量</span>
          <input
            type="range"
            min={0}
            max={100}
            value={soundEnabled ? Math.round(volume * 100) : 0}
            disabled={!soundEnabled}
            onChange={(e) => onChangeVolume(Number(e.target.value) / 100)}
            aria-label="マスター音量"
            className="h-1 flex-1 cursor-pointer accent-[#B91C1C] disabled:opacity-40"
          />
          <span className="w-9 text-right tabular-nums text-[#C7C1B7]">
            {soundEnabled ? `${Math.round(volume * 100)}%` : '0%'}
          </span>
        </label>
      </div>

      {/* BGM track & play toggle */}
      <div className="space-y-2.5 border-t border-white/10 pt-4">
        <div className="flex items-center justify-between gap-3">
          <span className="text-xs font-medium text-[#A39D93]">環境音・BGM</span>
          <button
            type="button"
            onClick={onToggleMusic}
            disabled={!soundEnabled || musicTrack === 'silent'}
            aria-pressed={isBgmActive}
            className={`inline-flex items-center gap-1.5 whitespace-nowrap border px-3 py-1 text-xs font-medium transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-45 ${
              isBgmActive
                ? 'border-[#DC2626] bg-[#7F1D1D]/35 text-[#FAF7F2]'
                : 'border-white/15 bg-[#141418] text-[#EAE6DF] hover:border-white/35'
            }`}
          >
            {isBgmActive ? (
              <>
                <Pause className="h-3 w-3 text-[#FCA5A5]" aria-hidden="true" />
                <span>停止</span>
              </>
            ) : (
              <>
                <Play className="h-3 w-3 text-[#DC2626]" aria-hidden="true" />
                <span>再生</span>
              </>
            )}
          </button>
        </div>

        <label className="relative flex items-center">
          <span className="sr-only">BGMの曲目を選択</span>
          <Music
            className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-[#9E988E]"
            aria-hidden="true"
          />
          <select
            value={musicTrack}
            onChange={(e) => onChangeTrack(e.target.value as MusicTrackId)}
            aria-label="BGMの曲目"
            className="w-full border border-white/15 bg-[#0B0B0D] py-2 pr-7 pl-8 text-xs font-medium text-[#EAE6DF] transition-colors duration-150 hover:border-white/35 focus:border-[#DC2626] focus:outline-none"
          >
            {MUSIC_TRACKS.map((track) => (
              <option key={track.id} value={track.id} className="bg-[#141418] text-[#EAE6DF]">
                {track.label}
              </option>
            ))}
          </select>
        </label>
      </div>

      {/* Scare intensity selector */}
      {intensity && onChangeIntensity && (
        <div className="space-y-2.5 border-t border-white/10 pt-4">
          <span className="block text-xs font-medium text-[#A39D93]">怖さ・演出の強さ</span>
          <div
            role="group"
            aria-label="怖さ・演出の強さ設定"
            className="grid grid-cols-3 border border-white/15 bg-[#0B0B0D] p-0.5"
          >
            {INTENSITY_CHOICES.map((opt) => {
              const active = intensity === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onChangeIntensity(opt.value)}
                  className={`whitespace-nowrap px-2 py-1.5 text-xs font-medium transition-colors duration-150 ${
                    active
                      ? 'bg-[#9F1219] text-[#FAF7F2]'
                      : 'text-[#A39D93] hover:text-[#EAE6DF]'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
          {activeHint && <p className="text-xs text-[#8E887F]">{activeHint}</p>}
        </div>
      )}
    </div>
  );
}
