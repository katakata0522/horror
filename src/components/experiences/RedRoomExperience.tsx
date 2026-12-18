import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { X } from 'lucide-react';
import { HORROR_ASSETS } from '../../data/assets';
import type {
  ExperienceContinuationProps,
  RedRoomChoice,
  RedRoomPopup,
  ScareIntensity,
} from '../../types/horror';
import {
  createNextRedRoomPopup,
  formatRedRoomRosterTimestamp,
} from '../../utils/archiveLogic';
import { soundEngine } from '../../utils/soundEngine';
import { ScareOverlay } from '../ScareOverlay';
import { VhsCanvasOverlay } from '../VhsCanvasOverlay';

interface RedRoomExperienceProps extends ExperienceContinuationProps {
  intensity: ScareIntensity;
  onComplete: () => void;
  onExit: () => void;
}

const MAX_POPUP_STEPS = 6;

const VICTIM_ROSTER: readonly string[] = [
  '2001/05/14　高橋　誠一',
  '2002/11/03　佐藤　由美子',
  '2004/08/19　中村　健太',
  '2009/02/27　小林　美咲',
  '2014/10/11　渡辺　翔太',
  '2019/07/04　伊藤　結衣',
  '2023/12/29　加藤　直樹',
  '2025/04/04　山本　沙織',
];

export function RedRoomExperience({
  intensity,
  onComplete,
  onExit,
  nextExperienceLabel,
  onNextExperience,
  relatedStoryTitle,
  onOpenRelatedStory,
}: RedRoomExperienceProps) {
  const [popups, setPopups] = useState<RedRoomPopup[]>([
    {
      ...createNextRedRoomPopup(0, 'no'),
      title: 'Microsoft Internet Explorer',
    },
  ]);
  const [step, setStep] = useState(1);
  const [noButtonMorphed, setNoButtonMorphed] = useState(false);
  const [crimsonFlood, setCrimsonFlood] = useState(false);
  const [rosterTimestamp, setRosterTimestamp] = useState(() => formatRedRoomRosterTimestamp());
  const [scareVisible, setScareVisible] = useState(false);
  const timersRef = useRef<number[]>([]);

  const clearTimers = () => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
    soundEngine.stopSpeech();
  };

  useEffect(() => {
    return () => clearTimers();
  }, []);

  const triggerEscalation = (choice: RedRoomChoice) => {
    if (crimsonFlood || scareVisible) return;
    soundEngine.playPopupChime();

    if (step >= MAX_POPUP_STEPS) {
      setRosterTimestamp(formatRedRoomRosterTimestamp());
      setCrimsonFlood(true);
      soundEngine.playAnalogGlitchTear();
      soundEngine.speakEerie('あなたは、赤い部屋が、好きですか？', 'red-room', intensity);
      const t = window.setTimeout(() => {
        setScareVisible(true);
        onComplete();
      }, 2600);
      timersRef.current.push(t);
      return;
    }

    const nextPopup = createNextRedRoomPopup(step, choice);

    // Classic Red Room gimmick: trying to press × after step 3 spawns a duplicate shadow window
    if (choice === 'close' && step >= 3 && step < MAX_POPUP_STEPS - 1) {
      const twin: RedRoomPopup = {
        ...createNextRedRoomPopup(step + 1, 'close'),
        id: 1000 + step * 10 + popups.length,
        title: '閉じられません',
        message: '×を押しても、もう閉じられないよ。',
        accent: 'crimson',
      };
      setPopups((prev) => [...prev, nextPopup, twin]);
      soundEngine.playAnalogGlitchTear();
    } else {
      setPopups((prev) => [...prev, nextPopup]);
    }

    setStep((prev) => prev + 1);
    setNoButtonMorphed(false);

    if (step === 1 || step === 2 || step === 4) {
      soundEngine.speakEerie(nextPopup.message, 'red-room', intensity);
    }
    if (step === 2) {
      soundEngine.playEerieKnock(2);
    } else if (step >= 3) {
      soundEngine.playHeartbeat();
    }
  };

  const handleReplay = () => {
    clearTimers();
    setPopups([
      {
        ...createNextRedRoomPopup(0, 'no'),
        title: 'Microsoft Internet Explorer',
      },
    ]);
    setStep(1);
    setNoButtonMorphed(false);
    setCrimsonFlood(false);
    setScareVisible(false);
  };

  const rednessOpacity = Math.min(0.84, (step - 1) * 0.14);

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-5">
      <div className="flex flex-wrap items-baseline justify-between gap-4 border-b border-white/10 pb-4">
        <div>
          <h2 className="font-display text-2xl tracking-[0.04em] text-[#FAF7F2] sm:text-3xl">
            赤い部屋
          </h2>
          <p className="mt-1 text-sm text-[#A39D93]">
            未遮断の通知{' '}
            <span className="tabular-nums text-[#EAE6DF]">
              {step} / {MAX_POPUP_STEPS}
            </span>
          </p>
        </div>
        <p className="text-sm text-[#A39D93]">
          確認窓を閉じてください
        </p>
      </div>

      {/* Simulated cursed browser viewport with living VHS grain & crimson room */}
      <div className="relative min-h-[480px] w-full overflow-hidden border border-white/15 bg-[#120608] sm:min-h-[550px]">
        <img
          src={HORROR_ASSETS.redDoorway}
          alt="深紅に染まった部屋と半開きの暗い扉"
          referrerPolicy="no-referrer"
          className={`animate-slow-creep absolute inset-0 h-full w-full object-cover transition-transform duration-700 ${
            crimsonFlood ? 'scale-110 brightness-50' : 'brightness-75'
          }`}
        />

        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 transition-opacity duration-500"
          style={{
            backgroundColor: '#7F0909',
            opacity: crimsonFlood ? 0.88 : rednessOpacity,
          }}
        />
        <VhsCanvasOverlay
          mode={step >= 3 || crimsonFlood ? 'crimson' : 'subtle'}
          className="absolute inset-0 z-10 opacity-75"
        />
        <div
          aria-hidden="true"
          className="horror-scanlines pointer-events-none absolute inset-0 z-10 opacity-45"
        />

        {/* Classic retro browser address bar */}
        <div className="ui-win98 relative z-20 flex items-center justify-between gap-3 border-b border-white/15 bg-[#181618]/95 px-4 py-2 text-xs text-[#C7C1B7]">
          <span className="truncate tabular-nums">
            http://www.archive-2001.jp/akai-heya/index.html
          </span>
          <span className="shrink-0 tabular-nums text-[#FCA5A5]">
            {crimsonFlood ? '強制接続中（解除不可）' : `ポップアップ遮断：失敗 (${step})`}
          </span>
        </div>

        {/* Cascading authentic Windows 98/2000 & blood-corrupted popups (mobile-clamped X) */}
        <div className="relative h-[435px] w-full sm:h-[505px]">
          {popups.map((popup, index) => {
            const isTop = index === popups.length - 1;
            const isCorrupted = popup.accent === 'crimson' || step >= 5;
            const mobileClampedX = Math.min(54, Math.max(46, Math.round(50 + (popup.xPercent - 50) * 0.2)));
            const popupStyle = {
              '--popup-x-mobile': `${mobileClampedX}%`,
              '--popup-x-desktop': `${popup.xPercent}%`,
              top: `${Math.min(72, Math.max(26, popup.yPercent))}%`,
              zIndex: 20 + index,
            } as CSSProperties;

            return (
              <div
                key={popup.id}
                style={popupStyle}
                className={`absolute left-[var(--popup-x-mobile)] w-[88%] max-w-sm -translate-x-1/2 -translate-y-1/2 transition-transform duration-200 sm:left-[var(--popup-x-desktop)] ${
                  isCorrupted
                    ? 'border-2 border-[#DC2626] bg-[#240608]/95 text-[#FAF7F2] shadow-2xl'
                    : 'ui-win98 win98-window'
                } ${isTop && step >= 4 ? 'animate-glitch-shift' : ''}`}
              >
                {/* Authentic Win98 navy-to-crimson title bar */}
                <div
                  className={`flex items-center justify-between px-2.5 py-1.5 ${
                    isCorrupted
                      ? 'bg-[#7F0909] text-white'
                      : 'bg-gradient-to-r from-[#000080] to-[#1084D0] text-white'
                  }`}
                >
                  <span className="truncate text-[12px] font-bold tracking-normal">
                    {popup.title}
                  </span>
                  <button
                    type="button"
                    onClick={() => triggerEscalation('close')}
                    aria-label={`${popup.title}ウィンドウを閉じる`}
                    className={`flex h-5 w-5 shrink-0 items-center justify-center text-xs font-bold ${
                      isCorrupted
                        ? 'border border-white/30 bg-[#450A0A] text-white hover:bg-[#991B1B]'
                        : 'win98-btn text-[#111111]'
                    }`}
                  >
                    <X className="h-3 w-3" aria-hidden="true" />
                  </button>
                </div>

                <div className="px-5 py-5">
                  <div className="flex items-center gap-3.5">
                    {!isCorrupted && (
                      <svg
                        viewBox="0 0 32 32"
                        aria-hidden="true"
                        className="h-8 w-8 shrink-0"
                      >
                        <polygon
                          points="16,3 30,28 2,28"
                          fill="#FACC15"
                          stroke="#111111"
                          strokeWidth="2"
                          strokeLinejoin="round"
                        />
                        <rect x="14.6" y="11" width="2.8" height="9" fill="#111111" />
                        <rect x="14.6" y="22.5" width="2.8" height="2.8" fill="#111111" />
                      </svg>
                    )}
                    <p
                      className={
                        isCorrupted
                          ? 'font-serif text-lg leading-relaxed text-[#FAF7F2] sm:text-xl'
                          : 'text-[15px] leading-relaxed text-[#111111]'
                      }
                    >
                      {popup.message}
                    </p>
                  </div>
                  <div className="mt-5 flex items-center justify-end gap-2.5">
                    <button
                      type="button"
                      onMouseEnter={() => {
                        if (isTop && step >= 4 && !noButtonMorphed) {
                          setNoButtonMorphed(true);
                          soundEngine.playCameraClick();
                        }
                      }}
                      onClick={() => {
                        if (isTop && step >= 4 && !noButtonMorphed) {
                          setNoButtonMorphed(true);
                          soundEngine.playEerieKnock(2);
                          return;
                        }
                        triggerEscalation(isTop && noButtonMorphed ? 'yes' : 'no');
                      }}
                      className={`whitespace-nowrap px-4 py-1.5 text-xs transition-colors duration-150 ${
                        isCorrupted
                          ? 'border border-white/30 bg-transparent font-semibold text-[#FAF7F2] hover:bg-white/10'
                          : 'win98-btn min-w-[74px] text-[#111111] hover:bg-[#D4D0C8]'
                      }`}
                    >
                      {isTop && noButtonMorphed ? 'はい（逃げられません）' : 'いいえ'}
                    </button>
                    <button
                      type="button"
                      onClick={() => triggerEscalation('yes')}
                      className={`whitespace-nowrap px-4 py-1.5 text-xs transition-colors duration-150 ${
                        isCorrupted
                          ? 'bg-[#9F1219] font-semibold text-white hover:bg-[#B91C1C]'
                          : 'win98-btn min-w-[74px] font-bold text-[#111111] hover:bg-[#D4D0C8]'
                      }`}
                    >
                      はい
                    </button>
                  </div>
                </div>
              </div>
            );
          })}

          {/* Iconic Red Room Victim Roster blood flood before final climax */}
          {crimsonFlood && (
            <div className="absolute inset-0 z-40 flex flex-col items-center justify-center overflow-hidden bg-[#6E0608]/94 px-5 text-center sm:px-6">
              <p className="horror-ink-shadow jp-phrase font-display text-[clamp(1.6rem,4vw,2.85rem)] leading-[1.3] tracking-[0.12em] text-[#FAF7F2]">
                あなたは、赤い部屋が好きですか？
              </p>
              <div className="mt-6 h-48 w-full max-w-md overflow-hidden border-y border-white/20 bg-black/35 px-4 py-3">
                <ul className="animate-victim-scroll space-y-2 text-sm text-[#FECACA] tabular-nums">
                  {VICTIM_ROSTER.map((entry) => (
                    <li key={entry}>{entry}</li>
                  ))}
                  <li className="pt-2 font-serif text-base font-bold text-white">
                    {rosterTimestamp}
                  </li>
                </ul>
              </div>
            </div>
          )}
        </div>
      </div>

      <ScareOverlay
        visible={scareVisible}
        intensity={intensity}
        variant="red-room"
        headline="あなたは、赤い部屋が好きですか？"
        subline="名簿の一番下に、今夜の分が書き足されました。画面を閉じても、この部屋だけはずっと開いたままです。"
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
