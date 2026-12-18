import { useEffect, useRef, useState, type MouseEvent, type TouchEvent } from 'react';
import { Eye, HelpCircle, Search } from 'lucide-react';
import { HORROR_ASSETS } from '../../data/assets';
import type { ExperienceContinuationProps, ScareIntensity } from '../../types/horror';
import { soundEngine } from '../../utils/soundEngine';
import { ScareOverlay } from '../ScareOverlay';

interface DontSearchExperienceProps extends ExperienceContinuationProps {
  intensity: ScareIntensity;
  onComplete: () => void;
  onExit: () => void;
}

interface ClueHotspot {
  id: string;
  label: string;
  xPercent: number;
  yPercent: number;
  hintText: string;
  observation: string;
}

const CLUES: readonly ClueHotspot[] = [
  {
    id: 'umbrella',
    label: '右下の赤い傘',
    xPercent: 73,
    yPercent: 77,
    hintText: '右下、人混みの中に一本だけ赤い傘がある。',
    observation: '赤い傘の下だけ、靴のつま先がこちらを向いている。他の人は全員、奥を向いているのに。',
  },
  {
    id: 'window',
    label: '右奥の二階窓',
    xPercent: 74,
    yPercent: 28,
    hintText: '右手の建物、明かりがうっすら灯る二階の窓。',
    observation: '窓の向こうで、白っぽい顔が瞬きもせずこちらを見下ろしている。',
  },
  {
    id: 'alley',
    label: '中央奥の細い路地',
    xPercent: 55,
    yPercent: 54,
    hintText: '中央奥、全員の視線の先にある雨に濡れた路地。',
    observation: '路地の奥に立つ一人だけ、こちらと目が合った。……さっきより、一歩だけ前に出ている。',
  },
];

const MISS_NOTES: readonly string[] = [
  '濡れたアスファルトと人混みの背中しか見えない。視線の先や影の奥をもう少し探ってみる。',
  'ここには特に変わりがない。傘の色や、建物の高い位置に違和感がないか見てみる。',
  '雨の滲みだけだ。全員が同じ方向を見つめているのが、どうも気にかかる。',
];

export function DontSearchExperience({
  intensity,
  onComplete,
  onExit,
  nextExperienceLabel,
  onNextExperience,
  relatedStoryTitle,
  onOpenRelatedStory,
}: DontSearchExperienceProps) {
  const [foundIds, setFoundIds] = useState<string[]>([]);
  const [missCount, setMissCount] = useState(0);
  const [activeNote, setActiveNote] = useState<string>(
    '写真の上をなぞって拡大し、おかしな場所を三か所だけ確かめてください。'
  );
  const [cursorPos, setCursorPos] = useState<{ x: number; y: number; isTouch: boolean } | null>(
    null
  );
  const [showHints, setShowHints] = useState(false);
  const [dimming, setDimming] = useState(false);
  const [scareVisible, setScareVisible] = useState(false);
  const timerRef = useRef<number | null>(null);
  const photoRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, []);

  const handleInspect = (clue: ClueHotspot) => {
    if (scareVisible || dimming) return;
    soundEngine.playCameraClick();

    const nextFound = foundIds.includes(clue.id) ? foundIds : [...foundIds, clue.id];
    setFoundIds(nextFound);
    setActiveNote(clue.observation);

    if (nextFound.length === 2) {
      soundEngine.playHeartbeat();
    }

    if (nextFound.length >= CLUES.length) {
      setDimming(true);
      soundEngine.playWhisperSweep();
      timerRef.current = window.setTimeout(() => {
        setScareVisible(true);
        onComplete();
      }, 1100);
    }
  };

  const inspectAtCoords = (xPercent: number, yPercent: number) => {
    if (scareVisible || dimming) return;
    const hit = CLUES.find((clue) => {
      const dx = clue.xPercent - xPercent;
      const dy = clue.yPercent - yPercent;
      return Math.hypot(dx, dy) <= 13;
    });

    if (hit) {
      handleInspect(hit);
    } else {
      soundEngine.playStaticBurst(0.08, 0.035);
      setActiveNote(MISS_NOTES[missCount % MISS_NOTES.length]);
      setMissCount((c) => c + 1);
    }
  };

  const handlePhotoClick = (e: MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    inspectAtCoords(x, y);
  };

  const updateTouchPos = (e: TouchEvent<HTMLDivElement>) => {
    const touch = e.touches[0];
    if (!touch || !photoRef.current) return;
    const rect = photoRef.current.getBoundingClientRect();
    const x = Math.min(100, Math.max(0, ((touch.clientX - rect.left) / rect.width) * 100));
    const y = Math.min(100, Math.max(0, ((touch.clientY - rect.top) / rect.height) * 100));
    setCursorPos({ x, y, isTouch: true });
  };

  const handleReplay = () => {
    if (timerRef.current) window.clearTimeout(timerRef.current);
    setFoundIds([]);
    setMissCount(0);
    setShowHints(false);
    setDimming(false);
    setScareVisible(false);
    setActiveNote(
      '写真の上をなぞって拡大し、おかしな場所を三か所だけ確かめてください。'
    );
  };

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-5">
      <div className="flex flex-wrap items-baseline justify-between gap-4 border-b border-white/10 pb-4">
        <div>
          <h2 className="font-display text-2xl tracking-[0.04em] text-[#FAF7F2] sm:text-3xl">
            赤い傘を探さないで
          </h2>
          <p className="mt-1 text-sm text-[#A39D93]">
            撮影日時不明の交差点記録 · 発見済み{' '}
            <span className="tabular-nums text-[#EAE6DF]">
              {foundIds.length} / {CLUES.length}
            </span>
          </p>
        </div>
        <div className="flex items-center gap-2 text-sm text-[#A39D93]">
          <Search className="h-4 w-4 text-[#DC2626]" aria-hidden="true" />
          <span>拡大ルーペで写真の中を直接調べる</span>
        </div>
      </div>

      {/* Interactive photo inspection canvas (sized to keep observation log visible on laptop screens) */}
      <div
        ref={photoRef}
        onClick={handlePhotoClick}
        onMouseMove={(e) => {
          const rect = e.currentTarget.getBoundingClientRect();
          setCursorPos({
            x: ((e.clientX - rect.left) / rect.width) * 100,
            y: ((e.clientY - rect.top) / rect.height) * 100,
            isTouch: false,
          });
        }}
        onMouseLeave={() => setCursorPos(null)}
        onTouchStart={updateTouchPos}
        onTouchMove={updateTouchPos}
        onTouchEnd={() => setCursorPos(null)}
        className={`relative mx-auto w-full max-w-[780px] cursor-crosshair overflow-hidden border border-white/15 bg-[#08080A] touch-manipulation transition-opacity duration-700 ${
          dimming ? 'opacity-25' : 'opacity-100'
        }`}
      >
        <div className="relative aspect-[4/3] w-full select-none">
          <img
            src={HORROR_ASSETS.crowdRoom}
            alt="雨上がりの交差点に全員後ろ向きで立ち並ぶ群衆の写真"
            referrerPolicy="no-referrer"
            className={`h-full w-full object-cover transition-transform duration-700 ${
              foundIds.length >= 2 ? 'scale-105 contrast-125 brightness-75' : 'scale-100'
            }`}
          />

          {/* Subtle vignette that closes in as you find more clues */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 transition-opacity duration-500"
            style={{
              background:
                foundIds.length >= 2
                  ? 'radial-gradient(circle at 54% 46%, rgba(11,11,13,0.05) 18%, rgba(5,5,7,0.88) 78%)'
                  : 'radial-gradient(circle at center, rgba(11,11,13,0) 50%, rgba(11,11,13,0.65) 100%)',
            }}
          />

          {/* Optical 2.3x magnifying loupe (desktop mouse + mobile finger offset above touch point) */}
          {cursorPos && !dimming && (
            <div
              aria-hidden="true"
              className={`pointer-events-none absolute h-32 w-32 -translate-x-1/2 rounded-full border border-white/45 shadow-[0_0_45px_rgba(0,0,0,0.85)] sm:h-40 sm:w-40 ${
                cursorPos.isTouch ? '-translate-y-[128%]' : '-translate-y-1/2'
              }`}
              style={{
                left: `${cursorPos.x}%`,
                top: `${cursorPos.y}%`,
                backgroundImage: `url(${HORROR_ASSETS.crowdRoom})`,
                backgroundSize: '230% 230%',
                backgroundPosition: `${cursorPos.x}% ${cursorPos.y}%`,
                filter: foundIds.length >= 2 ? 'contrast(1.35) brightness(0.82)' : 'contrast(1.18)',
              }}
            >
              <div className="absolute inset-0 rounded-full border border-black/40" />
            </div>
          )}

          {/* Only show discovered red markers (or subtle markers when hints are explicitly toggled) */}
          {CLUES.map((clue) => {
            const inspected = foundIds.includes(clue.id);
            if (!inspected && !showHints) return null;
            return (
              <button
                key={clue.id}
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleInspect(clue);
                }}
                aria-label={`${clue.label}を拡大確認する${inspected ? '（確認済み）' : ''}`}
                style={{ left: `${clue.xPercent}%`, top: `${clue.yPercent}%` }}
                className={`absolute flex h-12 w-12 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#DC2626] ${
                  inspected
                    ? 'border-[#DC2626] bg-[#7F1D1D]/45 text-[#FAF7F2]'
                    : 'border-white/35 bg-black/35 text-white/75 hover:border-[#DC2626]'
                }`}
              >
                <Eye className="h-4 w-4" aria-hidden="true" />
              </button>
            );
          })}
        </div>
      </div>

      {/* Observation log + collapsible hint drawer */}
      <div className="space-y-4 border-t border-white/10 pt-4">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-semibold text-[#EAE6DF]">拡大所見</p>
            <p className="mt-1 text-sm leading-relaxed text-[#C7C1B7]">{activeNote}</p>
          </div>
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
              手がかりの位置を写真上に表示しました。下の項目から直接拡大確認することもできます。
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              {CLUES.map((clue) => {
                const done = foundIds.includes(clue.id);
                return (
                  <button
                    key={clue.id}
                    type="button"
                    onClick={() => handleInspect(clue)}
                    className={`whitespace-nowrap border px-3 py-1.5 text-xs font-medium transition-colors duration-150 ${
                      done
                        ? 'border-[#991B1B] bg-[#7F1D1D]/25 text-[#FCA5A5]'
                        : 'border-white/15 bg-[#0B0B0D] text-[#C7C1B7] hover:border-white/40 hover:text-[#EAE6DF]'
                    }`}
                  >
                    {clue.label}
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
        variant="apparition"
        headline="みつけた"
        subline="全員が後ろを向いていたのは、隠れるためじゃない。あなたの後ろに立っているものを、見ていただけです。"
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
