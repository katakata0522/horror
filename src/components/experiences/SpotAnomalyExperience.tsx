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
    xPercent: 37,
    yPercent: 62,
    note: '行灯の明かりだけ、右の写真では不自然に暗く沈んでいる。',
  },
  {
    id: 'shoji',
    label: '左奥の障子',
    xPercent: 10,
    yPercent: 44,
    note: '左奥の障子の向こうに、首を傾げた細い影が立っている。',
  },
  {
    id: 'fusuma',
    label: '半開きの襖の奥',
    xPercent: 64,
    yPercent: 48,
    note: '……さっきまで暗かった襖の隙間が、少しだけ広がっている。目が、合っている。',
  },
];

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
  const [compareMode, setCompareMode] = useState<'side-by-side' | 'overlay'>('side-by-side');
  const [peekingOriginal, setPeekingOriginal] = useState(false);
  const [showHints, setShowHints] = useState(false);
  const [statusText, setStatusText] = useState(
    '写真 A と写真 B を見比べ、写真 B のおかしな場所を三か所クリックしてください。'
  );
  const [apparitionPeek, setApparitionPeek] = useState(false);
  const [scareVisible, setScareVisible] = useState(false);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, []);

  const firstTwoFound = found.includes('lamp') && found.includes('shoji');

  const handleSelectDiff = (point: DiffPoint) => {
    if (scareVisible || found.length >= DIFF_POINTS.length) return;

    // Prevent premature 1-click completion on the final trap
    if (point.id === 'fusuma' && !firstTwoFound) {
      soundEngine.playStaticBurst(0.08, 0.04);
      setStatusText(
        '半開きの襖の奥は、今はただ真っ暗に見える……先に他の2つの違いを探してみよう。'
      );
      return;
    }

    soundEngine.playCameraClick();
    const next = found.includes(point.id) ? found : [...found, point.id];
    setFound(next);

    if (next.includes('lamp') && next.includes('shoji') && !next.includes('fusuma')) {
      setApparitionPeek(true);
      soundEngine.playHeartbeat();
      setStatusText(
        `${point.note} ……あと一か所。右の「半開きの襖の奥」を、もう一度よく見てください。`
      );
      return;
    }

    setStatusText(point.note);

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
      setStatusText(
        'そこは二枚とも同じに見える。明かりの具合や、奥の建具のあたりをもう少し見比べてみる。'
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
    setStatusText(
      '写真 A と写真 B を見比べ、写真 B のおかしな場所を三か所クリックしてください。'
    );
  };

  const renderPhotoB = () => (
    <figure className="overflow-hidden border border-white/15 bg-[#08080A]">
      <div
        onClick={handlePhotoBClick}
        className="relative aspect-[4/3] w-full cursor-crosshair select-none"
      >
        <img
          src={HORROR_ASSETS.redRoom}
          alt={peekingOriginal ? '基準となる和室写真 A' : '間違い探し対象の和室写真 B'}
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover"
        />

        {!peekingOriginal && (
          <>
            {/* Difference 1: red lantern extinguished in Photo B */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute top-[55%] left-[33.5%] h-[14%] w-[6.5%] rounded-xs bg-[#0B0607]/92 shadow-[0_0_22px_10px_rgba(8,5,6,0.92)]"
            />
            {/* Difference 2: tilted human silhouette behind the left shoji paper panes */}
            <svg
              viewBox="0 0 60 120"
              aria-hidden="true"
              className="pointer-events-none absolute top-[28%] left-[1.5%] h-[42%] w-[14%] opacity-85 blur-[0.8px]"
            >
              <ellipse cx="32" cy="26" rx="11" ry="14" transform="rotate(14 32 26)" fill="#070506" />
              <path
                d="M12 120 C13 74 18 50 30 48 C43 46 49 72 50 120 Z"
                fill="#070506"
              />
            </svg>
            {/* Difference 3: pale eyes emerge inside the dark fusuma crack only after first 2 diffs */}
            {apparitionPeek && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute top-[24%] left-[56%] h-[48%] w-[14%] overflow-hidden"
              >
                <img
                  src={HORROR_ASSETS.paleEyesCrack}
                  alt=""
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover object-center opacity-85 contrast-125 transition-opacity duration-500"
                />
              </div>
            )}

            {/* Show discovered check markers, or subtle rings only when hints are enabled */}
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
                  className={`absolute flex h-12 w-12 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#DC2626] ${
                    isFound
                      ? 'border-[#DC2626] bg-[#7F1D1D]/45 text-white'
                      : 'border-white/35 bg-black/30 text-transparent hover:border-white/70'
                  }`}
                >
                  <Check className="h-4 w-4" aria-hidden="true" />
                </button>
              );
            })}
          </>
        )}
      </div>
      <figcaption className="flex items-center justify-between gap-3 border-t border-white/10 px-4 py-2 text-xs">
        <span className={peekingOriginal ? 'text-[#A39D93]' : 'text-[#FCA5A5]'}>
          {peekingOriginal ? '写真 A（基準を表示中）' : '写真 B（違う箇所を直接クリック）'}
        </span>
        {compareMode === 'overlay' && (
          <button
            type="button"
            aria-pressed={peekingOriginal}
            onClick={() => setPeekingOriginal((v) => !v)}
            className="whitespace-nowrap border border-white/20 bg-[#141418] px-3 py-1 text-xs font-medium text-[#EAE6DF] transition-colors duration-150 hover:border-white/45"
          >
            {peekingOriginal ? '写真 B へ戻す' : '写真 A に切り替えて比較'}
          </button>
        )}
      </figcaption>
    </figure>
  );

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4">
        <div>
          <h2 className="font-display text-2xl tracking-[0.04em] text-[#FAF7F2] sm:text-3xl">
            開かずの襖・間違い探し
          </h2>
          <p className="mt-1 text-sm text-[#A39D93]">
            観察記録 · 見つけた違い{' '}
            <span className="tabular-nums text-[#EAE6DF]">
              {found.length} / {DIFF_POINTS.length}
            </span>
          </p>
        </div>

        {/* Comparison mode segmented toggle for effortless desktop & mobile play */}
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
            重ねて比較
          </button>
        </div>
      </div>

      {/* Photo comparison surface */}
      {compareMode === 'side-by-side' ? (
        <div className="grid gap-4 md:grid-cols-2">
          <figure className="overflow-hidden border border-white/15 bg-[#08080A]">
            <div className="relative aspect-[4/3] w-full">
              <img
                src={HORROR_ASSETS.redRoom}
                alt="左側の基準となる和室写真"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
            </div>
            <figcaption className="border-t border-white/10 px-4 py-2 text-xs text-[#A39D93]">
              写真 A（基準）
            </figcaption>
          </figure>
          {renderPhotoB()}
        </div>
      ) : (
        <div className="mx-auto w-full max-w-2xl">{renderPhotoB()}</div>
      )}

      {/* Status + collapsible hint drawer */}
      <div className="space-y-4 border-t border-white/10 pt-4">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm leading-relaxed text-[#C7C1B7]">{statusText}</p>
          <button
            type="button"
            aria-expanded={showHints}
            onClick={() => setShowHints((prev) => !prev)}
            className="inline-flex shrink-0 items-center gap-2 self-start whitespace-nowrap border border-white/15 bg-[#141418] px-3.5 py-2 text-xs font-medium text-[#C7C1B7] transition-colors duration-150 hover:border-white/40 hover:text-white sm:self-auto"
          >
            <HelpCircle className="h-3.5 w-3.5 text-[#FCA5A5]" aria-hidden="true" />
            <span>{showHints ? 'ヒントを隠す' : '見つからない時のヒント'}</span>
          </button>
        </div>

        {showHints && (
          <div className="border border-white/10 bg-[#121216] p-4">
            <p className="text-xs text-[#9E988E]">
              先に2つの違いを見つけると、3つ目の「半開きの襖の奥」に変化が現れます。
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
                    {locked ? '？？？' : point.label}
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
