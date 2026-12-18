import { useEffect, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { HORROR_ASSETS } from '../data/assets';
import type { ScareIntensity, ScareVariant } from '../types/horror';
import { soundEngine } from '../utils/soundEngine';
import { VhsCanvasOverlay } from './VhsCanvasOverlay';

interface ScareOverlayProps {
  visible: boolean;
  intensity: ScareIntensity;
  variant?: ScareVariant;
  headline: string;
  subline: string;
  imageSrc?: string;
  imageAlt?: string;
  nextExperienceLabel?: string;
  onNextExperience?: () => void;
  relatedStoryTitle?: string;
  onOpenRelatedStory?: () => void;
  onDismiss: () => void;
  onReplay: () => void;
}

export function ScareOverlay({
  visible,
  intensity,
  variant = 'apparition',
  headline,
  subline,
  imageSrc,
  imageAlt = '暗闇からこちらを見つめる人影',
  nextExperienceLabel,
  onNextExperience,
  relatedStoryTitle,
  onOpenRelatedStory,
  onDismiss,
  onReplay,
}: ScareOverlayProps) {
  const [flashPhase, setFlashPhase] = useState(0);
  const [showActions, setShowActions] = useState(false);

  const prefersReducedMotion =
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isMild = intensity === 'mild' || prefersReducedMotion;

  useEffect(() => {
    if (!visible) {
      setFlashPhase(0);
      setShowActions(false);
      return;
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    soundEngine.setBgmDucking(true);
    soundEngine.playClimaxSting(variant, isMild ? 'mild' : intensity);

    if (isMild) {
      setFlashPhase(0);
      const t = window.setTimeout(() => setShowActions(true), 450);
      return () => {
        window.clearTimeout(t);
        document.body.style.overflow = previousOverflow;
        soundEngine.setBgmDucking(false);
      };
    }

    setFlashPhase(1);
    const t1 = window.setTimeout(() => setFlashPhase(2), 110);
    const t2 = window.setTimeout(() => setFlashPhase(intensity === 'intense' ? 3 : 0), 210);
    const t3 = window.setTimeout(() => setFlashPhase(0), 340);
    const t4 = window.setTimeout(() => setShowActions(true), 900);

    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
      window.clearTimeout(t4);
      document.body.style.overflow = previousOverflow;
      soundEngine.setBgmDucking(false);
    };
  }, [visible, intensity, isMild, variant]);

  useEffect(() => {
    if (!visible || !showActions) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onDismiss();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [visible, showActions, onDismiss]);

  if (!visible) return null;

  const lungeClass = !isMild ? 'animate-scare-lunge' : '';

  const renderVisualStage = () => {
    if (variant === 'red-room') {
      return (
        <div className="relative flex h-full w-full items-center justify-center bg-[#320406]">
          <img
            src={HORROR_ASSETS.redDoorway}
            alt="深紅に染まった部屋と半開きの暗い扉"
            referrerPolicy="no-referrer"
            className={`h-full w-full object-cover opacity-85 contrast-125 ${lungeClass}`}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(220,38,38,0.12)_0%,rgba(45,6,8,0.88)_100%)]"
          />
          <VhsCanvasOverlay mode="crimson" className="absolute inset-0 z-10 opacity-75" />
        </div>
      );
    }

    if (variant === 'fusuma-eyes') {
      return (
        <div className="relative flex h-full w-full items-center justify-center bg-[#040406]">
          <img
            src={HORROR_ASSETS.paleEyesCrack}
            alt="半開きの襖の隙間からじっとこちらを覗く蒼白い視線"
            referrerPolicy="no-referrer"
            className={`h-full w-full object-cover object-center contrast-135 ${lungeClass}`}
          />
          <VhsCanvasOverlay mode="heavy" className="absolute inset-0 z-10 opacity-70" />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#040406] via-transparent to-[#040406]/70"
          />
        </div>
      );
    }

    if (variant === 'mirror-crack') {
      return (
        <div className="relative flex h-full w-full items-center justify-center bg-[#050507]">
          <img
            src={HORROR_ASSETS.antiqueMirror}
            alt="古びた姿見の奥に佇む人影"
            referrerPolicy="no-referrer"
            className={`h-full w-full max-w-4xl object-cover object-center opacity-85 grayscale contrast-140 ${lungeClass}`}
          />
          <svg
            viewBox="0 0 1000 700"
            preserveAspectRatio="xMidYMid slice"
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-10 h-full w-full"
            fill="none"
          >
            {/* Primary jagged radial fracture veins with subtle dark shadow edge */}
            <g stroke="rgba(4,4,6,0.72)" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M518 286 L468 232 L412 184 L334 118 L246 42" />
              <path d="M518 286 L552 214 L604 148 L674 62 L738 0" />
              <path d="M518 286 L618 272 L724 252 L842 264 L988 228" />
              <path d="M518 286 L584 358 L652 444 L728 552 L808 692" />
              <path d="M518 286 L486 382 L442 478 L398 586 L342 700" />
              <path d="M518 286 L418 312 L314 338 L192 384 L48 424" />
              <path d="M518 286 L444 268 L344 224 L214 192 L64 142" />
            </g>
            {/* Bright hairline glass edge catchlights */}
            <g stroke="rgba(238,242,248,0.68)" strokeWidth="1.35" strokeLinecap="round" strokeLinejoin="round">
              <path d="M518 286 L468 232 L412 184 L334 118 L246 42" />
              <path d="M518 286 L552 214 L604 148 L674 62 L738 0" />
              <path d="M518 286 L618 272 L724 252 L842 264 L988 228" />
              <path d="M518 286 L584 358 L652 444 L728 552 L808 692" />
              <path d="M518 286 L486 382 L442 478 L398 586 L342 700" />
              <path d="M518 286 L418 312 L314 338 L192 384 L48 424" />
              <path d="M518 286 L444 268 L344 224 L214 192 L64 142" />
            </g>
            {/* Secondary asymmetric forks & concentric stress fractures */}
            <g stroke="rgba(226,232,240,0.42)" strokeWidth="0.95" strokeLinecap="round" strokeLinejoin="round">
              <path d="M468 232 L512 198 L552 214" />
              <path d="M552 214 L606 238 L618 272" />
              <path d="M618 272 L628 326 L584 358" />
              <path d="M584 358 L538 394 L486 382" />
              <path d="M486 382 L428 364 L418 312" />
              <path d="M418 312 L426 276 L444 268" />
              <path d="M412 184 L446 132 L462 72" />
              <path d="M604 148 L676 164 L748 142" />
              <path d="M724 252 L772 312 L848 356" />
              <path d="M652 444 L738 456 L822 492" />
              <path d="M442 478 L368 492 L292 544" />
              <path d="M314 338 L254 294 L184 282" />
            </g>
            {/* Impact point micro-shatter */}
            <g stroke="rgba(255,255,255,0.82)" strokeWidth="1.1">
              <path d="M510 278 L528 284 L523 296 L508 292 Z" fill="rgba(230,236,245,0.14)" />
              <path d="M518 286 L502 264 M518 286 L538 268 M518 286 L534 306 M518 286 L498 302" />
            </g>
          </svg>
          <VhsCanvasOverlay mode="heavy" className="absolute inset-0 z-10 opacity-60" />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#050507] via-[#050507]/25 to-[#050507]/75"
          />
        </div>
      );
    }

    if (variant === 'cctv-breach') {
      return (
        <div className="relative flex h-full w-full items-center justify-center bg-[#050705]">
          <img
            src={HORROR_ASSETS.cctvIntruderClimax}
            alt="四〇四号室の監視カメラのレンズ直前へ身を乗り出した蒼白い人影"
            referrerPolicy="no-referrer"
            className={`h-full w-full object-cover object-center opacity-90 sepia-[0.16] hue-rotate-[62deg] contrast-140 ${lungeClass}`}
          />
          <VhsCanvasOverlay mode="heavy" className="absolute inset-0 z-10 opacity-80" />
          <div className="ui-osd pointer-events-none absolute inset-x-0 top-8 z-20 flex items-center justify-between px-8 text-xs tracking-[0.14em] text-[#E5E7EB] tabular-nums drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]">
            <span>CAM-04 / 404号室 玄関前</span>
            <span className="text-[#FCA5A5]">REC 02:44:04</span>
          </div>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#040604] via-transparent to-[#040604]/70"
          />
        </div>
      );
    }

    if (variant === 'bsod-corrupt') {
      return (
        <div className="relative flex h-full w-full flex-col items-center justify-center bg-[#06091A] px-6 text-left">
          <VhsCanvasOverlay mode="heavy" className="absolute inset-0 z-10 opacity-55" />
          <div className="ui-osd relative z-20 w-full max-w-2xl border border-white/25 bg-[#0A143C]/95 p-6 text-xs leading-relaxed text-[#E5E7EB] tabular-nums shadow-2xl sm:p-8 sm:text-sm">
            <p className="font-semibold text-white">STOP: 0x00000404 (0x00000819, 0x00000203)</p>
            <p className="mt-3 text-[#D1D5DB]">
              2004/08/19 02:03:54 に削除された過去ログへの接続を強制終了しました。
            </p>
            <p className="mt-2 text-[#FCA5A5]">
              現在この画面を閲覧中の端末数：2
            </p>
            <p className="font-display mt-5 text-lg tracking-[0.18em] text-[#FCA5A5]">
              後ろを見ないで　後ろを見ないで　後ろを見ないで
            </p>
          </div>
        </div>
      );
    }

    if (variant === 'radio-signal') {
      return (
        <div className="relative flex h-full w-full items-center justify-center bg-[#090705]">
          <img
            src={HORROR_ASSETS.radioDesk}
            alt="暗闇で光るアナログ受信機"
            referrerPolicy="no-referrer"
            className={`h-full w-full object-cover opacity-55 contrast-150 sepia-[0.25] ${lungeClass}`}
          />
          <VhsCanvasOverlay mode="heavy" className="absolute inset-0 z-10 opacity-70" />
          <div className="pointer-events-none absolute inset-x-0 top-1/3 z-20 flex flex-col items-center px-6 text-center">
            <p className="ui-osd text-5xl font-semibold tracking-tight text-[#FBBF24] tabular-nums drop-shadow-[0_0_24px_rgba(245,158,11,0.5)] sm:text-7xl">
              88.9 <span className="text-2xl font-normal text-[#FCA5A5] sm:text-3xl">MHz</span>
            </p>
            <p className="ui-osd mt-3 text-xs tracking-[0.2em] text-[#EAE6DF]/85 tabular-nums">
              DISTANCE 0.0m · CODE 404
            </p>
          </div>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#050507] via-transparent to-[#050507]/75"
          />
        </div>
      );
    }

    if (variant === 'station-fog') {
      return (
        <div className="relative flex h-full w-full items-center justify-center bg-[#06080A]">
          <img
            src={HORROR_ASSETS.midnightStation}
            alt="濃い霧に包まれた無人駅黒淵口のホーム"
            referrerPolicy="no-referrer"
            className={`h-full w-full object-cover opacity-80 grayscale contrast-150 brightness-75 ${lungeClass}`}
          />
          <VhsCanvasOverlay mode="heavy" className="absolute inset-0 z-10 opacity-65" />
          {/* Authentic weathered Japanese railway station signboard */}
          <div className="ui-phone pointer-events-none absolute inset-x-0 top-14 z-20 flex flex-col items-center px-6 text-center">
            <div className="border-2 border-[#3F3F46] bg-[#E7E5DF]/92 px-8 py-3 text-[#18181B] shadow-2xl">
              <p className="text-2xl font-bold tracking-[0.38em] pl-[0.38em] sm:text-3xl">
                黒淵口
              </p>
              <p className="mt-1 text-[11px] font-medium tracking-[0.24em] text-[#52525B]">
                くろぶちぐち
              </p>
            </div>
          </div>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#050507] via-[#050507]/30 to-[#050507]/70"
          />
        </div>
      );
    }

    if (variant === 'call-whisper') {
      // Authentic smartphone full-screen attached entryway flash photograph
      return (
        <div className="relative flex h-full w-full flex-col items-center justify-center bg-[#050507]">
          <img
            src={HORROR_ASSETS.phonePhotoClimax}
            alt="非通知メッセージに添付されていた、開いた玄関ドアの奥に立つ人影の写真"
            referrerPolicy="no-referrer"
            className={`h-full w-full object-cover object-center opacity-92 contrast-125 ${lungeClass}`}
          />
          <VhsCanvasOverlay mode="subtle" className="absolute inset-0 z-10 opacity-45" />
          <div className="ui-phone pointer-events-none absolute inset-x-0 top-0 z-20 flex items-center justify-between bg-gradient-to-b from-black/80 to-transparent px-6 pt-5 pb-8 text-[12px] text-white/80 tabular-nums">
            <span>非通知 · 添付写真</span>
            <span className="text-white/55">たった今</span>
          </div>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#050507] via-[#050507]/20 to-[#050507]/50"
          />
        </div>
      );
    }

    // Default 'apparition' — classic Flash-era Ring/VHS apparition lunge (or bespoke climax visual)
    return (
      <div className="relative flex h-full w-full items-center justify-center bg-[#050507]">
        <img
          src={imageSrc || HORROR_ASSETS.cursedFaceFlash}
          alt={imageAlt}
          referrerPolicy="no-referrer"
          className={`h-full w-full object-cover object-center ${
            imageSrc ? 'contrast-115' : 'contrast-150'
          } ${lungeClass}`}
        />
        <VhsCanvasOverlay mode={imageSrc ? 'subtle' : 'heavy'} className="absolute inset-0 z-10 opacity-70" />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#050507] via-[#050507]/20 to-[#050507]/75"
        />
      </div>
    );
  };

  return (
    <div
      role="alertdialog"
      aria-modal="true"
      aria-label={headline}
      data-variant={variant}
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center overflow-hidden bg-[#050507] ${
        !isMild && flashPhase > 0 ? 'animate-scare-shake' : ''
      }`}
    >
      {/* Rapid strobe flash layer (disabled in mild mode) */}
      {!isMild && flashPhase > 0 && (
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 z-20 ${
            flashPhase === 1
              ? 'bg-[#EAE6DF]/75'
              : flashPhase === 2
                ? 'bg-[#991B1B]/75'
                : 'bg-[#050507]'
          }`}
        />
      )}

      {renderVisualStage()}

      <div
        aria-hidden="true"
        className="horror-scanlines pointer-events-none absolute inset-0 z-10 opacity-65"
      />

      {/* Chilling final whisper & actions */}
      <div className="absolute inset-x-0 bottom-0 z-30 mx-auto flex max-w-4xl flex-col items-center px-5 pb-8 text-center sm:px-6 sm:pb-12">
        <p className="horror-ink-shadow jp-phrase font-display text-[clamp(1.65rem,3.5vw,2.75rem)] leading-[1.28] tracking-[0.08em] text-[#F5F2EC] [text-wrap:balance]">
          {headline}
        </p>
        <p className="jp-phrase mt-3.5 max-w-2xl text-sm leading-[1.85] text-[#D6D0C6] sm:mt-4 sm:text-base">
          {subline}
        </p>

        <div
          className={`mt-6 flex flex-col items-center gap-3.5 transition-opacity duration-300 sm:mt-7 sm:gap-4 ${
            showActions ? 'opacity-100' : 'pointer-events-none opacity-0'
          }`}
        >
          <div className="flex flex-wrap items-center justify-center gap-2.5 sm:gap-3">
            {onNextExperience && (
              <button
                type="button"
                onClick={onNextExperience}
                aria-label={
                  nextExperienceLabel
                    ? `次の記録「${nextExperienceLabel}」へ`
                    : '次の記録へ'
                }
                className="inline-flex items-center gap-2 whitespace-nowrap bg-[#9F1219] px-5 py-2.5 text-sm font-semibold text-[#FAF7F2] transition-colors duration-200 hover:bg-[#B91C1C] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#DC2626] sm:px-6"
              >
                <span>次の記録へ</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
            <button
              type="button"
              onClick={onDismiss}
              className={`whitespace-nowrap px-5 py-2.5 text-sm transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#DC2626] sm:px-6 ${
                onNextExperience
                  ? 'border border-white/25 bg-[#141418]/90 font-medium text-[#EAE6DF] hover:border-white/50 hover:bg-[#1C1C22]'
                  : 'border border-[#EAE6DF]/30 bg-[#EAE6DF] font-semibold text-[#0B0B0D] hover:bg-white'
              }`}
            >
              一覧へ戻る
            </button>
            <button
              type="button"
              onClick={onReplay}
              className="whitespace-nowrap border border-white/20 bg-transparent px-5 py-2.5 text-sm font-medium text-[#D6D0C6] transition-colors duration-200 hover:border-white/45 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#DC2626]"
            >
              もう一度
            </button>
          </div>

          {onOpenRelatedStory && relatedStoryTitle && (
            <button
              type="button"
              onClick={onOpenRelatedStory}
              className="jp-phrase inline-flex items-center gap-1.5 text-xs text-[#D6D0C6] underline decoration-white/30 underline-offset-4 transition-colors duration-150 hover:text-[#FCA5A5] hover:decoration-[#FCA5A5] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#DC2626]"
            >
              <span>関連する話：{relatedStoryTitle}</span>
              <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
