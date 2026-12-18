import { useEffect, useId, useRef, useState } from 'react';
import { SlidersHorizontal, VolumeX, X } from 'lucide-react';
import type { MusicTrackId, ScareIntensity } from '../types/horror';
import { AudioControlsBar } from './AudioControlsBar';

interface SettingsPopoverProps {
  title?: string;
  triggerStyle?: 'nav' | 'button';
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

export function SettingsPopover({
  title = '音量・演出の設定',
  triggerStyle = 'button',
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
}: SettingsPopoverProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const panelId = useId();

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    const onPointerDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('mousedown', onPointerDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('mousedown', onPointerDown);
    };
  }, [open]);

  const triggerClassName =
    triggerStyle === 'nav'
      ? `inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap py-1 transition-colors duration-150 hover:text-[#FAF7F2] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#DC2626] ${
          open ? 'text-[#FAF7F2]' : ''
        }`
      : `inline-flex items-center gap-1.5 whitespace-nowrap border px-3 py-1.5 text-xs font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#DC2626] ${
          open
            ? 'border-white/35 bg-[#18181D] text-white'
            : 'border-white/15 bg-[#141418] text-[#EAE6DF] hover:border-white/35 hover:text-white'
        }`;

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((prev) => !prev)}
        className={triggerClassName}
      >
        {!soundEnabled ? (
          <VolumeX className="h-3.5 w-3.5 text-[#FCA5A5]" aria-hidden="true" />
        ) : (
          <SlidersHorizontal className="h-3.5 w-3.5 text-[#9E988E]" aria-hidden="true" />
        )}
        <span>{soundEnabled ? '音量・設定' : '消音中・設定'}</span>
      </button>

      {open && (
        <div
          id={panelId}
          role="region"
          aria-label={title}
          className="absolute right-0 top-full z-40 mt-3 w-[min(310px,calc(100vw-2rem))] border border-white/15 bg-[#111115]/98 p-5 text-left shadow-2xl backdrop-blur-md"
        >
          <div className="mb-4 flex items-center justify-between border-b border-white/10 pb-3">
            <p className="font-serif text-sm font-bold text-[#FAF7F2]">{title}</p>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="設定メニューを閉じる"
              className="text-[#9E988E] transition-colors duration-150 hover:text-white"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
          <AudioControlsBar
            intensity={intensity}
            onChangeIntensity={onChangeIntensity}
            soundEnabled={soundEnabled}
            onToggleSound={onToggleSound}
            musicTrack={musicTrack}
            musicPlaying={musicPlaying}
            onChangeTrack={onChangeTrack}
            onToggleMusic={onToggleMusic}
            volume={volume}
            onChangeVolume={onChangeVolume}
          />
        </div>
      )}
    </div>
  );
}
