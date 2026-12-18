import { useEffect, useRef, useState, type MouseEvent, type TouchEvent } from 'react';
import { Check, HelpCircle } from 'lucide-react';
import { HORROR_ASSETS } from '../../data/assets';
import type { ExperienceContinuationProps, ScareIntensity } from '../../types/horror';
import {
  computeLoupeImagePlacement,
  computeLoupePosition,
  isPointInsideHotspot,
  type HotspotBounds,
} from '../../utils/loupeMath';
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
  bounds: HotspotBounds;
  observation: string;
}

const LOUPE_ZOOM = 2.5;

const CLUES: readonly ClueHotspot[] = [
  {
    id: 'umbrella',
    label: '右下の赤い傘',
    xPercent: 71.5,
    yPercent: 56,
    bounds: { minX: 61, maxX: 81, minY: 48, maxY: 90 },
    observation: '「……見つけてしまった。」赤い傘の下だけ、白い靴のつま先がこちらを向いている。',
  },
  {
    id: 'window',
    label: '居酒屋の上の二階窓',
    xPercent: 79.2,
    yPercent: 15.8,
    bounds: { minX: 73, maxX: 91, minY: 4, maxY: 23 },
    observation: '二階の窓の奥で、白い顔が街並みではなく「あなたの手前側」をじっと見下ろしている。',
  },
  {
    id: 'alley',
    label: '中央奥の路地',
    xPercent: 50.1,
    yPercent: 54,
    bounds: { minX: 45, maxX: 55, minY: 44, maxY: 67 },
    observation: '大勢の背中の中にひとりだけ、足を止めてこちらの背後を見つめている影がある。',
  },
];

const MISS_NOTES: readonly string[] = [
  '濡れた路面と人混みの背中しか見えない。別の場所を調べてみる。',
  'ここには特に変わりがない。傘や高い窓、路地の奥も見てみる。',
  '雨の滲みだけだ。人混みの視線の先が気にかかる。',
];

interface PointerState {
  xPx: number;
  yPx: number;
  width: number;
  height: number;
  isTouch: boolean;
}

interface TapRipple {
  id: number;
  xPercent: number;
  yPercent: number;
  hit: boolean;
}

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
    '写真の中の違和感を3か所見つけてください。'
  );
  const [pointer, setPointer] = useState<PointerState | null>(null);
  const [ripple, setRipple] = useState<TapRipple | null>(null);
  const [showHints, setShowHints] = useState(false);
  const [dimming, setDimming] = useState(false);
  const [scareVisible, setScareVisible] = useState(false);

  const timerRef = useRef<number | null>(null);
  const rippleTimerRef = useRef<number | null>(null);
  const photoRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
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

  const handleInspect = (clue: ClueHotspot) => {
    if (scareVisible || dimming) return;
    soundEngine.playCameraClick();
    triggerRipple(clue.xPercent, clue.yPercent, true);

    if (foundIds.includes(clue.id)) {
      const remaining = CLUES.length - foundIds.length;
      setActiveNote(
        remaining > 0
          ? `ここは確認済み。あと${remaining}か所、別の違和感を調べてください。`
          : clue.observation
      );
      return;
    }

    const nextFound = [...foundIds, clue.id];
    setFoundIds(nextFound);
    const remaining = CLUES.length - nextFound.length;

    if (remaining > 0) {
      setActiveNote(`${clue.observation}（残り${remaining}か所）`);
    } else {
      setActiveNote(`${clue.observation}`);
    }

    if (clue.id === 'umbrella' || nextFound.length === 2) {
      soundEngine.playHeartbeat();
    }

    if (nextFound.length >= CLUES.length) {
      setDimming(true);
      setPointer(null);
      soundEngine.playWhisperSweep();
      timerRef.current = window.setTimeout(() => {
        setScareVisible(true);
        onComplete();
      }, 1050);
    }
  };

  const inspectAtCoords = (xPercent: number, yPercent: number) => {
    if (scareVisible || dimming) return;
    const hit = CLUES.find((clue) => isPointInsideHotspot(xPercent, yPercent, clue.bounds, 1.5));

    if (hit) {
      handleInspect(hit);
    } else {
      soundEngine.playStaticBurst(0.08, 0.035);
      triggerRipple(xPercent, yPercent, false);
      const remaining = CLUES.length - foundIds.length;
      setActiveNote(`${MISS_NOTES[missCount % MISS_NOTES.length]}（残り${remaining}か所）`);
      setMissCount((c) => c + 1);
    }
  };

  const handlePhotoClick = (e: MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    inspectAtCoords(x, y);
  };

  const handleMouseMove = (e: MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    setPointer({
      xPx: Math.min(rect.width, Math.max(0, e.clientX - rect.left)),
      yPx: Math.min(rect.height, Math.max(0, e.clientY - rect.top)),
      width: rect.width,
      height: rect.height,
      isTouch: false,
    });
  };

  const updateTouchPos = (e: TouchEvent<HTMLDivElement>) => {
    const touch = e.touches[0];
    if (!touch || !photoRef.current) return;
    const rect = photoRef.current.getBoundingClientRect();
    setPointer({
      xPx: Math.min(rect.width, Math.max(0, touch.clientX - rect.left)),
      yPx: Math.min(rect.height, Math.max(0, touch.clientY - rect.top)),
      width: rect.width,
      height: rect.height,
      isTouch: true,
    });
  };

  const handleReplay = () => {
    if (timerRef.current) window.clearTimeout(timerRef.current);
    setFoundIds([]);
    setMissCount(0);
    setShowHints(false);
    setDimming(false);
    setScareVisible(false);
    setPointer(null);
    setActiveNote('写真の中の違和感を3か所見つけてください。');
  };

  const remainingCount = CLUES.length - foundIds.length;
  const umbrellaFound = foundIds.includes('umbrella');
  const loupeSize = pointer ? (pointer.width < 500 ? 124 : 164) : 164;
  const loupePlacement = pointer
    ? computeLoupeImagePlacement({
        cursorX: pointer.xPx,
        cursorY: pointer.yPx,
        containerWidth: pointer.width,
        containerHeight: pointer.height,
        loupeSize,
        zoom: LOUPE_ZOOM,
      })
    : null;
  const loupePos = pointer
    ? computeLoupePosition({
        cursorX: pointer.xPx,
        cursorY: pointer.yPx,
        containerWidth: pointer.width,
        containerHeight: pointer.height,
        loupeSize,
        isTouch: pointer.isTouch,
      })
    : null;

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-4 sm:gap-5">
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-white/10 pb-3.5">
        <div>
          <h2 className="font-display text-2xl tracking-[0.04em] text-[#FAF7F2] sm:text-3xl">
            赤い傘を探さないで
          </h2>
          <p className="mt-1 text-xs text-[#A39D93] sm:text-sm">
            なぞって拡大・タップで調べる
          </p>
        </div>

        {/* Clear 3-slot discovery indicator */}
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5" aria-hidden="true">
            {CLUES.map((clue) => {
              const done = foundIds.includes(clue.id);
              return (
                <span
                  key={clue.id}
                  className={`h-2.5 w-2.5 rounded-full border transition-colors duration-200 ${
                    done
                      ? 'border-[#DC2626] bg-[#DC2626]'
                      : 'border-white/35 bg-transparent'
                  }`}
                />
              );
            })}
          </div>
          <p className="text-xs font-medium text-[#EAE6DF] tabular-nums sm:text-sm">
            {remainingCount > 0 ? `残り ${remainingCount} か所` : '3 / 3 発見'}
          </p>
        </div>
      </div>

      {/* Interactive 4:3 photo inspection canvas with pixel-accurate 2.5x optical loupe */}
      <div
        ref={photoRef}
        data-testid="dont-search-canvas"
        onClick={handlePhotoClick}
        onMouseMove={handleMouseMove}
        onMouseLeave={() => setPointer(null)}
        onTouchStart={updateTouchPos}
        onTouchMove={updateTouchPos}
        onTouchEnd={() => setPointer(null)}
        className={`relative mx-auto w-full max-w-[780px] cursor-crosshair overflow-hidden border border-white/15 bg-[#08080A] touch-manipulation transition-opacity duration-700 ${
          dimming ? 'opacity-25' : 'opacity-100'
        }`}
      >
        <div className="relative aspect-[4/3] w-full select-none">
          <img
            src={HORROR_ASSETS.crowdRoom}
            alt="雨の路地に後ろ向きで立つ群衆と赤い傘、二階の窓の影"
            referrerPolicy="no-referrer"
            className={`h-full w-full object-cover transition-[filter] duration-700 ${
              foundIds.length >= 2 ? 'contrast-120 brightness-85' : ''
            }`}
          />

          {/* Subtle closing vignette (shifts crimson-tinted once the red umbrella is found) */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 transition-opacity duration-500"
            style={{
              background:
                foundIds.length >= 2
                  ? 'radial-gradient(circle at 50% 48%, rgba(11,11,13,0.04) 26%, rgba(28,4,6,0.84) 88%)'
                  : umbrellaFound
                    ? 'radial-gradient(circle at 65% 58%, rgba(159,18,25,0.06) 28%, rgba(18,4,6,0.68) 100%)'
                    : 'radial-gradient(circle at center, rgba(11,11,13,0) 56%, rgba(11,11,13,0.52) 100%)',
            }}
          />

          {/* Tactile tap/click feedback ring */}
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

          {/* Pixel-accurate 2.5x optical magnifying loupe */}
          {pointer && loupePlacement && loupePos && !dimming && (
            <>
              {/* On touch devices, show exact target dot under fingertip */}
              {pointer.isTouch && (
                <span
                  aria-hidden="true"
                  style={{ left: `${pointer.xPx}px`, top: `${pointer.yPx}px` }}
                  className="pointer-events-none absolute z-20 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/80 bg-[#DC2626]/70"
                />
              )}

              <div
                data-testid="optical-loupe"
                aria-hidden="true"
                className="pointer-events-none absolute z-30 -translate-x-1/2 -translate-y-1/2 overflow-hidden rounded-full border border-white/60 bg-[#050507] shadow-[0_12px_40px_rgba(0,0,0,0.85)]"
                style={{
                  width: `${loupeSize}px`,
                  height: `${loupeSize}px`,
                  left: `${loupePos.left}px`,
                  top: `${loupePos.top}px`,
                }}
              >
                <img
                  src={HORROR_ASSETS.crowdRoom}
                  alt=""
                  referrerPolicy="no-referrer"
                  className="pointer-events-none absolute max-w-none object-cover"
                  style={{
                    width: `${loupePlacement.imgWidth}px`,
                    height: `${loupePlacement.imgHeight}px`,
                    left: `${loupePlacement.offsetX}px`,
                    top: `${loupePlacement.offsetY}px`,
                    filter:
                      foundIds.length >= 2
                        ? 'contrast(1.25) brightness(0.95)'
                        : 'contrast(1.12) brightness(1.04)',
                  }}
                />
                {/* Crisp optical center reticle */}
                <span className="pointer-events-none absolute top-1/2 left-1/2 h-4 w-px -translate-x-1/2 -translate-y-1/2 bg-white/55" />
                <span className="pointer-events-none absolute top-1/2 left-1/2 h-px w-4 -translate-x-1/2 -translate-y-1/2 bg-white/55" />
                <div className="pointer-events-none absolute inset-0 rounded-full ring-1 ring-inset ring-black/50" />
              </div>
            </>
          )}

          {/* Discovered crimson markers (or subtle pulsing rings when hints are opened) */}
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
                aria-label={`${clue.label}を調べる${inspected ? '（確認済み）' : ''}`}
                style={{ left: `${clue.xPercent}%`, top: `${clue.yPercent}%` }}
                className={`absolute z-20 flex h-11 w-11 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#DC2626] ${
                  inspected
                    ? 'border-[#EF4444] bg-[#7F1D1D]/65 text-[#FAF7F2] shadow-[0_0_16px_rgba(220,38,38,0.55)]'
                    : 'border-white/75 bg-black/45 text-white/90 hover:border-[#EF4444]'
                }`}
              >
                <Check className={`h-4 w-4 ${inspected ? 'opacity-100' : 'opacity-40'}`} aria-hidden="true" />
              </button>
            );
          })}
        </div>
      </div>

      {/* Immediate observation note + compact hint toggle */}
      <div className="space-y-3 border-t border-white/10 pt-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="jp-phrase text-sm leading-relaxed text-[#E2DDD4] sm:text-[15px]">
            {activeNote}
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
              写真に丸印を表示しました。下の項目からも選べます。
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
                    {done ? `済：${clue.label}` : clue.label}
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
        imageSrc={HORROR_ASSETS.redUmbrellaClimax}
        imageAlt="雨の路地裏で赤い傘を差し、まっすぐこちらを見つめる蒼白い女"
        headline="みつけてしまった"
        subline="赤い傘の持ち主は、最初からあなたの後ろに立っていました。二階の窓も路地の奥も、あなたではなく、すぐ背後を見ていたのです。"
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
