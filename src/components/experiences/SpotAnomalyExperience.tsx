import { useEffect, useRef, useState, type MouseEvent } from 'react';
import { Check, HelpCircle } from 'lucide-react';
import { HORROR_ASSETS } from '../../data/assets';
import type { ExperienceContinuationProps, ScareIntensity } from '../../types/horror';
import { soundEngine } from '../../utils/soundEngine';
import { ScareOverlay } from '../ScareOverlay';

interface SpotAnomalyExperienceProps extends ExperienceContinuationProps {
  intensity: ScareIntensity;
  onComplete: () => void;
  onExit: () => void;
}

interface DiffPoint {
  id: 'lamp' | 'shoji' | 'fusuma';
  label: string;
  xPercent: number;
  yPercent: number;
  note: string;
}

const DIFF_POINTS: readonly DiffPoint[] = [
  {
    id: 'lamp',
    label: '行灯の赤い光',
    xPercent: 36.5,
    yPercent: 63,
    note: '行灯の明かりだけ、写真 B では不自然に消えている。',
  },
  {
    id: 'shoji',
    label: '左奥の障子',
    xPercent: 20,
    yPercent: 45,
    note: '左の障子の向こうに、首を傾げた影が立っている。',
  },
  {
    id: 'fusuma',
    label: '半開きの襖の奥',
    xPercent: 64.5,
    yPercent: 39,
    note: '……さっきまで暗かった襖の奥から、こちらを見ている。',
  },
];

interface TapRipple {
  id: number;
  xPercent: number;
  yPercent: number;
  hit: boolean;
}

export function SpotAnomalyExperience({
  intensity,
  onComplete,
  onExit,
  nextExperienceLabel,
  onNextExperience,
  relatedStoryTitle,
  onOpenRelatedStory,
}: SpotAnomalyExperienceProps) {
  const [found, setFound] = useState<string[]>([]);
  const [compareMode, setCompareMode] = useState<'side-by-side' | 'overlay'>(() =>
    typeof window !== 'undefined' && window.innerWidth < 768 ? 'overlay' : 'side-by-side'
  );
  const [peekingOriginal, setPeekingOriginal] = useState(false);
  const [showHints, setShowHints] = useState(false);
  const [ripple, setRipple] = useState<TapRipple | null>(null);
  const [statusText, setStatusText] = useState(
    '写真 B の違う場所を3か所見つけてください。'
  );
  const [apparitionPeek, setApparitionPeek] = useState(false);
  const [scareVisible, setScareVisible] = useState(false);
  const timerRef = useRef<number | null>(null);
  const rippleTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const preloadSources = [
      HORROR_ASSETS.spotRoomClean,
      HORROR_ASSETS.spotRoomDiff,
      HORROR_ASSETS.spotRoomDiffEyes,
    ];
    preloadSources.forEach((src) => {
      const img = new Image();
      img.src = src;
    });

    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
      if (rippleTimerRef.current) window.clearTimeout(rippleTimerRef.current);
    };
  }, []);

  const triggerRipple = (xPercent: number, yPercent: number, hit: boolean) => {
    if (rippleTimerRef.current) window.clearTimeout(rippleTimerRef.current);
    setRipple({ id: Date.now(), xPercent, yPercent, hit });
    rippleTimerRef.current = window.setTimeout(() => setRipple(null), 550);
  };

  const firstTwoFound = found.includes('lamp') && found.includes('shoji');

  const handleSelectDiff = (point: DiffPoint) => {
    if (scareVisible || found.length >= DIFF_POINTS.length) return;

    if (point.id === 'fusuma' && !firstTwoFound) {
      soundEngine.playStaticBurst(0.08, 0.04);
      triggerRipple(point.xPercent, point.yPercent, false);
      setStatusText('襖の奥はまだ真っ暗だ。先に別の違いを2か所見つけてください。');
      return;
    }

    if (found.includes(point.id)) {
      const remaining = DIFF_POINTS.length - found.length;
      setStatusText(`ここは確認済み。残り${remaining}か所を探してください。`);
      return;
    }

    soundEngine.playCameraClick();
    triggerRipple(point.xPercent, point.yPercent, true);
    const next = [...found, point.id];
    setFound(next);

    if (next.includes('lamp') && next.includes('shoji') && !next.includes('fusuma')) {
      setApparitionPeek(true);
      soundEngine.playHeartbeat();
      setStatusText(`${point.note} ……あと1か所。半開きの襖の奥を、もう一度よく見てください。`);
      return;
    }

    const remaining = DIFF_POINTS.length - next.length;
    setStatusText(remaining > 0 ? `${point.note}（残り${remaining}か所）` : point.note);

    if (next.length >= DIFF_POINTS.length) {
      setApparitionPeek(true);
      soundEngine.playWhisperSweep();
      if (timerRef.current) window.clearTimeout(timerRef.current);
      timerRef.current = window.setTimeout(() => {
        setScareVisible(true);
        onComplete();
      }, 900);
    }
  };

  const handlePhotoBClick = (e: MouseEvent<HTMLDivElement>) => {
    if (scareVisible || peekingOriginal) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;

    const hit = DIFF_POINTS.find((point) => Math.hypot(point.xPercent - x, point.yPercent - y) <= 13);
    if (hit) {
      handleSelectDiff(hit);
    } else {
      soundEngine.playStaticBurst(0.07, 0.035);
      triggerRipple(x, y, false);
      const remaining = DIFF_POINTS.length - found.length;
      setStatusText(
        `そこは二枚とも同じに見える。明かりや建具の奥を見比べてみる。（残り${remaining}か所）`
      );
    }
  };

  const handleReplay = () => {
    if (timerRef.current) window.clearTimeout(timerRef.current);
    setFound([]);
    setShowHints(false);
    setPeekingOriginal(false);
    setApparitionPeek(false);
    setScareVisible(false);
    setStatusText('写真 B の違う場所を3か所見つけてください。');
  };

  const remainingCount = DIFF_POINTS.length - found.length;

  const photoBSrc = peekingOriginal
    ? HORROR_ASSETS.spotRoomClean
    : apparitionPeek
      ? HORROR_ASSETS.spotRoomDiffEyes
      : HORROR_ASSETS.spotRoomDiff;

  const renderPhotoB = () => (
    <figure className="overflow-hidden border border-white/15 bg-[#08080A]">
      <div
        onClick={handlePhotoBClick}
        className="relative aspect-[4/3] w-full cursor-crosshair select-none touch-manipulation"
      >
        <img
          src={photoBSrc}
          alt={peekingOriginal ? '基準の和室写真 A' : '間違い探しの和室写真 B'}
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover"
        />

        {!peekingOriginal && (
          <>
            {/* Tactile click/tap ripple */}
            {ripple && (
              <span
                key={ripple.id}
                aria-hidden="true"
                style={{ left: `${ripple.xPercent}%`, top: `${ripple.yPercent}%` }}
                className={`pointer-events-none absolute h-10 w-10 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 animate-ping ${
                  ripple.hit ? 'border-[#DC2626]' : 'border-white/50'
                }`}
              />
            )}

            {/* Discovered check markers, or subtle rings when hints are enabled */}
            {DIFF_POINTS.map((point) => {
              const isFound = found.includes(point.id);
              const lockedFusuma = point.id === 'fusuma' && !firstTwoFound;
              if (!isFound && (!showHints || lockedFusuma)) return null;
              return (
                <button
                  key={point.id}
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleSelectDiff(point);
                  }}
                  aria-label={`写真 B の「${point.label}」を指摘する`}
                  style={{ left: `${point.xPercent}%`, top: `${point.yPercent}%` }}
                  className={`absolute flex h-11 w-11 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#DC2626] ${
                    isFound
                      ? 'border-[#EF4444] bg-[#7F1D1D]/55 text-white'
                      : 'border-white/70 bg-black/40 text-white/75 hover:border-[#EF4444]'
                  }`}
                >
                  <Check className={`h-4 w-4 ${isFound ? 'opacity-100' : 'opacity-40'}`} aria-hidden="true" />
                </button>
              );
            })}
          </>
        )}
      </div>
      <figcaption className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 px-4 py-2.5 text-xs">
        <span className={peekingOriginal ? 'text-[#FAF7F2]' : 'text-[#FCA5A5]'}>
          {peekingOriginal ? '写真 A を表示中（離すと写真 B）' : '写真 B（違う場所をタップ）'}
        </span>
        {compareMode === 'overlay' && (
          <button
            type="button"
            aria-pressed={peekingOriginal}
            onPointerDown={(e) => {
              e.preventDefault();
              setPeekingOriginal(true);
            }}
            onPointerUp={() => setPeekingOriginal(false)}
            onPointerLeave={() => setPeekingOriginal(false)}
            onPointerCancel={() => setPeekingOriginal(false)}
            onKeyDown={(e) => {
              if (e.key === ' ' || e.key === 'Enter') {
                e.preventDefault();
                setPeekingOriginal(true);
              }
            }}
            onKeyUp={(e) => {
              if (e.key === ' ' || e.key === 'Enter') {
                e.preventDefault();
                setPeekingOriginal(false);
              }
            }}
            className={`select-none touch-none whitespace-nowrap border px-3.5 py-1.5 text-xs font-medium transition-colors duration-150 ${
              peekingOriginal
                ? 'border-[#EAE6DF] bg-[#EAE6DF] text-[#0B0B0D]'
                : 'border-white/25 bg-[#141418] text-[#EAE6DF] hover:border-white/50'
            }`}
          >
            長押しで写真 A と比較
          </button>
        )}
      </figcaption>
    </figure>
  );

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-5">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-white/10 pb-3.5">
        <div>
          <h2 className="font-display text-2xl tracking-[0.04em] text-[#FAF7F2] sm:text-3xl">
            開かずの襖・間違い探し
          </h2>
          <div className="mt-1.5 flex items-center gap-3">
            <div className="flex items-center gap-1.5" aria-hidden="true">
              {DIFF_POINTS.map((p) => (
                <span
                  key={p.id}
                  className={`h-2.5 w-2.5 rounded-full border transition-colors duration-200 ${
                    found.includes(p.id)
                      ? 'border-[#DC2626] bg-[#DC2626]'
                      : 'border-white/35 bg-transparent'
                  }`}
                />
              ))}
            </div>
            <p className="text-xs font-medium text-[#EAE6DF] tabular-nums sm:text-sm">
              {remainingCount > 0 ? `残り ${remainingCount} か所` : '3 / 3 発見'}
            </p>
          </div>
        </div>

        {/* Comparison mode toggle */}
        <div
          role="group"
          aria-label="比較表示モード"
          className="inline-flex border border-white/15 bg-[#141418] p-0.5 text-xs"
        >
          <button
            type="button"
            aria-pressed={compareMode === 'side-by-side'}
            onClick={() => {
              setCompareMode('side-by-side');
              setPeekingOriginal(false);
            }}
            className={`whitespace-nowrap px-3 py-1.5 font-medium transition-colors duration-150 ${
              compareMode === 'side-by-side'
                ? 'bg-[#9F1219] text-[#FAF7F2]'
                : 'text-[#A39D93] hover:text-white'
            }`}
          >
            並べて比較
          </button>
          <button
            type="button"
            aria-pressed={compareMode === 'overlay'}
            onClick={() => setCompareMode('overlay')}
            className={`whitespace-nowrap px-3 py-1.5 font-medium transition-colors duration-150 ${
              compareMode === 'overlay'
                ? 'bg-[#9F1219] text-[#FAF7F2]'
                : 'text-[#A39D93] hover:text-white'
            }`}
          >
            切替で比較
          </button>
        </div>
      </div>

      {/* Photo comparison surface */}
      {compareMode === 'side-by-side' ? (
        <div className="grid gap-4 md:grid-cols-2">
          <figure className="overflow-hidden border border-white/15 bg-[#08080A]">
            <div className="relative aspect-[4/3] w-full">
              <img
                src={HORROR_ASSETS.spotRoomClean}
                alt="基準となる和室写真 A"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
            </div>
            <figcaption className="border-t border-white/10 px-4 py-2.5 text-xs text-[#A39D93]">
              写真 A
            </figcaption>
          </figure>
          {renderPhotoB()}
        </div>
      ) : (
        <div className="mx-auto w-full max-w-2xl">{renderPhotoB()}</div>
      )}

      {/* Status + compact hint toggle */}
      <div className="space-y-3 border-t border-white/10 pt-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="jp-phrase text-sm leading-relaxed text-[#E2DDD4] sm:text-[15px]">
            {statusText}
          </p>
          <button
            type="button"
            aria-expanded={showHints}
            onClick={() => setShowHints((prev) => !prev)}
            className="inline-flex shrink-0 items-center gap-1.5 self-start whitespace-nowrap border border-white/15 bg-[#141418] px-3.5 py-2 text-xs font-medium text-[#C7C1B7] transition-colors duration-150 hover:border-white/40 hover:text-white sm:self-auto"
          >
            <HelpCircle className="h-3.5 w-3.5 text-[#FCA5A5]" aria-hidden="true" />
            <span>{showHints ? 'ヒントを閉じる' : 'ヒント'}</span>
          </button>
        </div>

        {showHints && (
          <div className="border border-white/10 bg-[#121216] p-4">
            <p className="jp-phrase text-xs text-[#9E988E]">
              先に2つ見つけると、3つ目の違いが現れます。
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              {DIFF_POINTS.map((point) => {
                const done = found.includes(point.id);
                const locked = point.id === 'fusuma' && !firstTwoFound;
                return (
                  <button
                    key={point.id}
                    type="button"
                    disabled={locked}
                    onClick={() => handleSelectDiff(point)}
                    className={`whitespace-nowrap border px-3 py-1.5 text-xs font-medium transition-colors duration-150 disabled:opacity-45 ${
                      done
                        ? 'border-[#991B1B] bg-[#7F1D1D]/25 text-[#FCA5A5]'
                        : 'border-white/15 bg-[#0B0B0D] text-[#C7C1B7] hover:border-white/40 hover:text-white'
                    }`}
                  >
                    {locked ? '？？？' : done ? `済：${point.label}` : point.label}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      <ScareOverlay
        visible={scareVisible}
        intensity={intensity}
        variant="fusuma-eyes"
        headline="最初から、見ていました"
        subline="左の写真もよく見返すと、襖は数ミリだけ開いています。気づかないふりをした方がよかったかもしれません。"
        nextExperienceLabel={nextExperienceLabel}
        onNextExperience={onNextExperience}
        relatedStoryTitle={relatedStoryTitle}
        onOpenRelatedStory={onOpenRelatedStory}
        onDismiss={onExit}
        onReplay={handleReplay}
      />
    </div>
  );
}
