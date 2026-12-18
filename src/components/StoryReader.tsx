import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Bookmark, ChevronRight } from 'lucide-react';
import type { HorrorStory, MusicTrackId } from '../types/horror';
import { soundEngine } from '../utils/soundEngine';
import { SettingsPopover } from './SettingsPopover';

interface StoryReaderProps {
  story: HorrorStory;
  isBookmarked: boolean;
  soundEnabled: boolean;
  musicTrack: MusicTrackId;
  musicPlaying: boolean;
  volume: number;
  onToggleBookmark: (id: string) => void;
  onToggleSound: () => void;
  onChangeTrack: (track: MusicTrackId) => void;
  onToggleMusic: () => void;
  onChangeVolume: (next: number) => void;
  onNextStory: () => void;
  onClose: () => void;
}

export function StoryReader({
  story,
  isBookmarked,
  soundEnabled,
  musicTrack,
  musicPlaying,
  volume,
  onToggleBookmark,
  onToggleSound,
  onChangeTrack,
  onToggleMusic,
  onChangeVolume,
  onNextStory,
  onClose,
}: StoryReaderProps) {
  const [showExplanation, setShowExplanation] = useState(false);
  const [largeText, setLargeText] = useState(false);
  const [scrollProgress, setScrollProgress] = useState(0);
  const articleRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setShowExplanation(false);
    setScrollProgress(0);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [story.id]);

  useEffect(() => {
    const onScroll = () => {
      const el = articleRef.current;
      if (!el) return;
      const total = Math.max(1, el.scrollHeight - window.innerHeight * 0.65);
      const pct = Math.min(100, Math.max(0, Math.round((window.scrollY / total) * 100)));
      setScrollProgress(pct);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, [story.id]);

  const handleRevealExplanation = () => {
    setShowExplanation(true);
    soundEngine.playHeartbeat();
  };

  return (
    <div ref={articleRef} className="min-h-screen bg-[#0B0B0D] pb-24">
      {/* Reading progress bar */}
      <div
        aria-hidden="true"
        className="fixed inset-x-0 top-0 z-40 h-0.5 bg-white/10"
      >
        <div
          className="h-full bg-[#B91C1C] transition-[width] duration-150"
          style={{ width: `${scrollProgress}%` }}
        />
      </div>

      {/* Quiet editorial reader toolbar with unified 音量・設定 popover */}
      <div className="sticky top-0 z-30 border-b border-white/10 bg-[#0B0B0D]/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-2 px-4 py-3 sm:gap-3 sm:px-6 sm:py-3.5">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1.5 whitespace-nowrap text-sm font-medium text-[#D6D0C6] transition-colors duration-150 hover:text-white sm:gap-2"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>一覧へ戻る</span>
          </button>

          <div className="flex items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={() => setLargeText((v) => !v)}
              aria-pressed={largeText}
              className="whitespace-nowrap border border-white/15 bg-[#141418] px-2.5 py-1.5 text-xs font-medium text-[#EAE6DF] transition-colors duration-150 hover:border-white/35 sm:px-3"
            >
              文字：{largeText ? '大' : '標準'}
            </button>

            <button
              type="button"
              onClick={() => onToggleBookmark(story.id)}
              aria-pressed={isBookmarked}
              aria-label={isBookmarked ? 'しおりを解除' : 'しおりに保存'}
              className={`inline-flex items-center gap-1.5 whitespace-nowrap border px-2.5 py-1.5 text-xs font-medium transition-colors duration-150 sm:px-3 ${
                isBookmarked
                  ? 'border-[#DC2626] bg-[#7F1D1D]/30 text-[#FAF7F2]'
                  : 'border-white/15 bg-[#141418] text-[#EAE6DF] hover:border-white/35'
              }`}
            >
              <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">{isBookmarked ? '保存済' : 'しおり'}</span>
            </button>

            <SettingsPopover
              title="音量・BGMの設定"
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
        </div>
      </div>

      {/* Story content — crisp readable Zen Old Mincho literary prose */}
      <article className="mx-auto max-w-[660px] px-6 pt-14">
        <p className="text-sm text-[#9E988E] tabular-nums">
          恐怖度 {story.scareLevel}/5 · {story.category} · {story.recordedYear}
        </p>

        <h1 className="font-display mt-4 text-3xl leading-[1.28] tracking-[0.03em] text-[#FAF7F2] sm:text-4xl">
          {story.title}
        </h1>

        <p className="mt-5 border-b border-white/10 pb-8 text-base leading-[1.9] text-[#A8A298]">
          {story.lead}
        </p>

        {story.imageSrc && (
          <figure className="mt-9">
            <img
              src={story.imageSrc}
              alt={story.imageAlt ?? story.title}
              referrerPolicy="no-referrer"
              className="aspect-[16/10] w-full border border-white/10 object-cover"
            />
          </figure>
        )}

        <div
          className={`mt-10 space-y-7 leading-[2.1] text-[#EAE6DF] ${
            largeText ? 'text-lg sm:text-xl' : 'text-base sm:text-[17px]'
          }`}
        >
          {story.paragraphs.map((paragraph, idx) => (
            <p key={idx}>{paragraph}</p>
          ))}
        </div>

        {/* Imikowa twist reveal */}
        {story.explanation && (
          <div className="mt-14 border-t border-white/10 pt-8">
            {!showExplanation ? (
              <button
                type="button"
                onClick={handleRevealExplanation}
                className="border border-[#991B1B]/70 bg-[#1B0709] px-6 py-3 text-sm font-semibold text-[#FAF7F2] transition-colors duration-150 hover:bg-[#7F1D1D]"
              >
                解説を開く
              </button>
            ) : (
              <div className="border border-[#991B1B]/50 bg-[#140A0C] p-6 sm:p-7">
                <p className="text-xs font-semibold tracking-wider text-[#FCA5A5]">
                  解説
                </p>
                <p className="mt-3 text-base leading-[1.9] text-[#EAE6DF]">
                  {story.explanation}
                </p>
              </div>
            )}
          </div>
        )}

        {/* Next story navigation */}
        <div className="mt-16 flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-8">
          <button
            type="button"
            onClick={onClose}
            className="text-sm font-medium text-[#A39D93] transition-colors duration-150 hover:text-[#EAE6DF]"
          >
            一覧へ戻る
          </button>

          <button
            type="button"
            onClick={onNextStory}
            className="inline-flex items-center gap-2 whitespace-nowrap bg-[#9F1219] px-5 py-2.5 text-sm font-semibold text-[#FAF7F2] transition-colors duration-150 hover:bg-[#B91C1C]"
          >
            <span>次の話へ</span>
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </article>
    </div>
  );
}
