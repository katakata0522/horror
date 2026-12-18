import { useEffect, useRef, useState } from 'react';
import { ChevronRight, MessageSquare, Phone, PhoneOff, Volume2 } from 'lucide-react';
import { HORROR_ASSETS } from '../../data/assets';
import type { ExperienceContinuationProps, ScareIntensity } from '../../types/horror';
import { formatMidnightClock } from '../../utils/archiveLogic';
import { soundEngine } from '../../utils/soundEngine';
import { ScareOverlay } from '../ScareOverlay';

interface MidnightCallExperienceProps extends ExperienceContinuationProps {
  intensity: ScareIntensity;
  onComplete: () => void;
  onExit: () => void;
}

type CallPhase = 'ringing' | 'connected' | 'dropped' | 'climax';

const CALL_TRANSCRIPT: readonly string[] = [
  '……もしもし。やっと出た。',
  '今、家の下まで来たんだけど。雨、ひどいね。',
  'さっきから玄関の前で呼んでるのに。聞こえないの？',
  '……あ、いいや。鍵、かかってなかったから入ったよ。',
  '切らないで。今、ドアの外から息の音、聞こえてるから。',
];

export function MidnightCallExperience({
  intensity,
  onComplete,
  onExit,
  nextExperienceLabel,
  onNextExperience,
  relatedStoryTitle,
  onOpenRelatedStory,
}: MidnightCallExperienceProps) {
  const [phase, setPhase] = useState<CallPhase>('ringing');
  const [lineIndex, setLineIndex] = useState(0);
  const [callSeconds, setCallSeconds] = useState(0);
  const [speakerOn, setSpeakerOn] = useState(false);
  const [rejectBlocked, setRejectBlocked] = useState(false);
  const [scareVisible, setScareVisible] = useState(false);
  const [clockLabel] = useState(() => formatMidnightClock());

  const ringIntervalRef = useRef<number | null>(null);
  const secondsIntervalRef = useRef<number | null>(null);
  const rejectTimerRef = useRef<number | null>(null);
  const scriptTimersRef = useRef<number[]>([]);

  const clearScriptTimers = () => {
    scriptTimersRef.current.forEach((id) => window.clearTimeout(id));
    scriptTimersRef.current = [];
  };

  const clearAllTimers = () => {
    if (ringIntervalRef.current) {
      window.clearInterval(ringIntervalRef.current);
      ringIntervalRef.current = null;
    }
    if (secondsIntervalRef.current) {
      window.clearInterval(secondsIntervalRef.current);
      secondsIntervalRef.current = null;
    }
    if (rejectTimerRef.current) {
      window.clearTimeout(rejectTimerRef.current);
      rejectTimerRef.current = null;
    }
    clearScriptTimers();
    soundEngine.stopSpeech();
  };

  const scheduleFromLine = (startIdx: number) => {
    clearScriptTimers();
    for (let idx = startIdx + 1; idx < CALL_TRANSCRIPT.length; idx++) {
      const delay = (idx - startIdx) * 2400;
      const t = window.setTimeout(() => {
        setLineIndex(idx);
        soundEngine.speakEerie(CALL_TRANSCRIPT[idx], idx >= 3 ? 'whisper' : 'phone', intensity);
        if (idx === 2 || idx === 4) {
          soundEngine.playWhisperSweep();
        } else {
          soundEngine.playHeartbeat();
        }
      }, delay);
      scriptTimersRef.current.push(t);
    }

    const remainingSteps = CALL_TRANSCRIPT.length - startIdx;
    const dropTimer = window.setTimeout(() => {
      if (secondsIntervalRef.current) {
        window.clearInterval(secondsIntervalRef.current);
        secondsIntervalRef.current = null;
      }
      soundEngine.stopSpeech();
      setPhase('dropped');
      soundEngine.playStaticBurst(0.5, 0.13);
    }, remainingSteps * 2400 + 800);
    scriptTimersRef.current.push(dropTimer);
  };

  useEffect(() => {
    if (phase === 'ringing') {
      soundEngine.playPhoneVibrate();
      ringIntervalRef.current = window.setInterval(() => {
        soundEngine.playPhoneVibrate();
      }, 2400);
    }
    return () => {
      if (ringIntervalRef.current) {
        window.clearInterval(ringIntervalRef.current);
        ringIntervalRef.current = null;
      }
    };
  }, [phase]);

  useEffect(() => {
    return () => clearAllTimers();
  }, []);

  const handleAnswer = () => {
    clearAllTimers();
    setRejectBlocked(false);
    setPhase('connected');
    setLineIndex(0);
    setCallSeconds(0);
    soundEngine.playStaticBurst(0.32, 0.1);
    soundEngine.playWhisperSweep();
    soundEngine.speakEerie(CALL_TRANSCRIPT[0], 'phone', intensity);

    secondsIntervalRef.current = window.setInterval(() => {
      setCallSeconds((prev) => prev + 1);
    }, 1000);

    scheduleFromLine(0);
  };

  const handleReject = () => {
    if (phase !== 'ringing' || rejectBlocked) return;
    setRejectBlocked(true);
    soundEngine.playStaticBurst(0.22, 0.11);
    soundEngine.playAnalogGlitchTear();
    if (rejectTimerRef.current) window.clearTimeout(rejectTimerRef.current);
    rejectTimerRef.current = window.setTimeout(() => {
      rejectTimerRef.current = null;
      handleAnswer();
    }, 520);
  };

  const handleAdvanceLine = () => {
    if (phase !== 'connected') return;
    if (lineIndex < CALL_TRANSCRIPT.length - 1) {
      const next = lineIndex + 1;
      setLineIndex(next);
      soundEngine.playWhisperSweep();
      soundEngine.speakEerie(CALL_TRANSCRIPT[next], next >= 3 ? 'whisper' : 'phone', intensity);
      scheduleFromLine(next);
    } else {
      clearAllTimers();
      setPhase('dropped');
      soundEngine.playStaticBurst(0.45, 0.12);
    }
  };

  const handleOpenMessage = () => {
    clearAllTimers();
    setPhase('climax');
    setScareVisible(true);
    onComplete();
  };

  const handleReplay = () => {
    clearAllTimers();
    setPhase('ringing');
    setLineIndex(0);
    setCallSeconds(0);
    setSpeakerOn(false);
    setRejectBlocked(false);
    setScareVisible(false);
  };

  const formattedDuration = `${String(Math.floor(callSeconds / 60)).padStart(2, '0')}:${String(
    callSeconds % 60
  ).padStart(2, '0')}`;

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-6">
      <div className="flex flex-wrap items-baseline justify-between gap-4 border-b border-white/10 pb-4">
        <div>
          <h2 className="font-display text-2xl tracking-[0.04em] text-[#FAF7F2] sm:text-3xl">
            深夜二時の非通知着信
          </h2>
          <p className="mt-1 text-sm text-[#A39D93]">
            午前二時すぎ · 着信記録
          </p>
        </div>
        <p className="tabular-nums text-sm text-[#A39D93]">現在時刻 {clockLabel}</p>
      </div>

      <div className="flex flex-col items-center gap-6 py-2">
        {/* Authentic dark smartphone incoming call screen */}
        <div
          className={`ui-phone relative mx-auto flex h-[548px] w-full max-w-[318px] flex-col justify-between overflow-hidden rounded-[44px] border-[4px] border-[#26262A] bg-[#040406] px-5 pt-3.5 pb-3 shadow-[0_24px_70px_rgba(0,0,0,0.85)] sm:h-[604px] sm:max-w-[322px] ${
            rejectBlocked ? 'animate-glitch-shift' : ''
          }`}
        >
          {/* Subtle dark iOS wallpaper depth gradient */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_22%,rgba(44,44,54,0.34),rgba(5,5,7,0.96)_72%)]"
          />

          {/* Faint silhouette reflected on dark phone glass as call intensifies */}
          <img
            src={HORROR_ASSETS.womanShadow}
            alt=""
            aria-hidden="true"
            referrerPolicy="no-referrer"
            className={`pointer-events-none absolute inset-0 h-full w-full object-cover object-top transition-opacity duration-700 ${
              phase === 'dropped'
                ? 'opacity-38 contrast-140'
                : phase === 'connected' && lineIndex >= 3
                  ? 'opacity-20'
                  : 'opacity-0'
            }`}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#040406]/78 via-[#040406]/42 to-[#040406]/92"
          />

          {/* Realistic iOS top status bar + Dynamic Island */}
          <div className="relative z-10 flex items-center justify-between px-1.5 pt-0.5 text-[12px] font-semibold text-white/90 tabular-nums">
            <span className="tracking-tight">{clockLabel}</span>
            <span
              aria-hidden="true"
              className="h-[22px] w-[84px] rounded-full bg-black ring-1 ring-white/10"
            />
            <div className="flex items-center gap-1.5" aria-hidden="true">
              {/* Weak cellular signal bars (1 faint bar) */}
              <svg viewBox="0 0 18 12" className="h-2.5 w-3.5 fill-current">
                <rect x="0" y="8" width="3" height="4" rx="0.8" fill="rgba(255,255,255,0.85)" />
                <rect x="4.5" y="6" width="3" height="6" rx="0.8" fill="rgba(255,255,255,0.22)" />
                <rect x="9" y="3.5" width="3" height="8.5" rx="0.8" fill="rgba(255,255,255,0.22)" />
                <rect x="13.5" y="1" width="3" height="11" rx="0.8" fill="rgba(255,255,255,0.22)" />
              </svg>
              {/* Critically low red battery icon */}
              <svg viewBox="0 0 25 12" className="h-2.5 w-5">
                <rect
                  x="0.75"
                  y="1"
                  width="20.5"
                  height="10"
                  rx="2.6"
                  fill="none"
                  stroke="rgba(255,255,255,0.45)"
                  strokeWidth="1.2"
                />
                <rect x="2.5" y="2.8" width="3.2" height="6.4" rx="1" fill="#FF3B30" />
                <path d="M22.8 4.2v3.6a1.4 1.4 0 0 0 0-3.6z" fill="rgba(255,255,255,0.45)" />
              </svg>
            </div>
          </div>

          {/* Authentic upper-third caller identity (clean iOS sans-serif proportions) */}
          <div className="relative z-10 mt-10 flex flex-1 flex-col items-center text-center">
            <p
              data-testid="phone-call-sublabel"
              className={`text-[14px] font-normal tracking-normal tabular-nums ${
                rejectBlocked ? 'font-medium text-[#FF453A]' : 'text-white/60'
              }`}
            >
              {rejectBlocked
                ? '拒否できません'
                : phase === 'ringing'
                  ? '非通知'
                  : phase === 'connected'
                    ? formattedDuration
                    : '通話終了'}
            </p>
            <p
              data-testid="phone-caller-name"
              className="mt-1 text-[32px] font-light tracking-[-0.02em] leading-tight text-white"
            >
              非通知設定
            </p>
            {phase === 'connected' && speakerOn && (
              <p className="mt-1.5 text-[12px] font-normal text-white/55">
                スピーカー
              </p>
            )}

            {/* Subtle iOS live-caption transcript while connected (no fake equalizer bars) */}
            {phase === 'connected' && (
              <div className="mt-8 w-full rounded-2xl border border-white/10 bg-[#18181B]/78 px-4 py-3.5 text-left backdrop-blur-md">
                <div className="flex items-center justify-between text-[11px] text-white/50 tabular-nums">
                  <span>ライブキャプション</span>
                  <span>
                    {lineIndex + 1} / {CALL_TRANSCRIPT.length}
                  </span>
                </div>
                <p className="mt-2 text-[14px] font-normal leading-relaxed text-[#F4F4F5]">
                  「{CALL_TRANSCRIPT[lineIndex]}」
                </p>
              </div>
            )}

            {/* Authentic iOS lock-screen dark frosted notification card */}
            {phase === 'dropped' && (
              <div className="mt-9 w-full rounded-[20px] border border-white/12 bg-[#1C1C1E]/94 p-4 text-left shadow-xl backdrop-blur-md">
                <div className="flex items-center justify-between text-[11px] text-white/55">
                  <span className="inline-flex items-center gap-1.5 font-medium text-white/75">
                    <span className="flex h-4 w-4 items-center justify-center rounded-[4px] bg-[#34C759] text-white">
                      <MessageSquare className="h-2.5 w-2.5" aria-hidden="true" />
                    </span>
                    <span>メッセージ</span>
                  </span>
                  <span>たった今</span>
                </div>
                <p className="mt-2 text-[13px] font-semibold text-white">非通知</p>
                <p className="mt-0.5 text-[13px] font-normal leading-snug text-white/85">
                  切ったんだ。……いいよ、もう中だから。これ見て
                </p>
                <button
                  type="button"
                  onClick={handleOpenMessage}
                  className="mt-3.5 w-full rounded-xl bg-[#FF3B30] px-4 py-2.5 text-[13px] font-semibold text-white transition-colors duration-150 hover:bg-[#FF453A]"
                >
                  添付写真を開く
                </button>
              </div>
            )}
          </div>

          {/* Bottom authentic iOS circular call buttons + home indicator */}
          <div className="relative z-10 pb-1">
            {phase === 'ringing' && (
              <div className="flex items-center justify-between px-6 pb-4">
                <div className="flex flex-col items-center gap-2">
                  <button
                    type="button"
                    onClick={handleReject}
                    aria-label="拒否"
                    className="flex h-[64px] w-[64px] items-center justify-center rounded-full bg-[#FF3B30] text-white transition-transform duration-150 hover:bg-[#FF453A] active:scale-95"
                  >
                    <PhoneOff className="h-6 w-6" aria-hidden="true" />
                  </button>
                  <span className="text-[12px] font-normal text-white/85">
                    {rejectBlocked ? '応答中…' : '拒否'}
                  </span>
                </div>

                <div className="flex flex-col items-center gap-2">
                  <button
                    type="button"
                    onClick={handleAnswer}
                    aria-label="応答"
                    className="flex h-[64px] w-[64px] items-center justify-center rounded-full bg-[#34C759] text-white transition-transform duration-150 hover:bg-[#30D158] active:scale-95"
                  >
                    <Phone className="h-6 w-6" aria-hidden="true" />
                  </button>
                  <span className="text-[12px] font-normal text-white/85">応答</span>
                </div>
              </div>
            )}

            {phase === 'connected' && (
              <div className="grid grid-cols-3 gap-3 px-2 pb-4">
                <div className="flex flex-col items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setSpeakerOn((v) => !v);
                      soundEngine.playStaticBurst(0.2, 0.08);
                    }}
                    aria-pressed={speakerOn}
                    aria-label="スピーカー"
                    className={`flex h-[56px] w-[56px] items-center justify-center rounded-full transition-colors duration-150 ${
                      speakerOn
                        ? 'bg-white text-[#111111]'
                        : 'bg-white/15 text-white hover:bg-white/24'
                    }`}
                  >
                    <Volume2 className="h-5 w-5" aria-hidden="true" />
                  </button>
                  <span className="text-[11px] font-normal text-white/80">スピーカー</span>
                </div>

                <div className="flex flex-col items-center gap-1.5">
                  <button
                    type="button"
                    onClick={handleAdvanceLine}
                    aria-label="次の言葉"
                    className="flex h-[56px] w-[56px] items-center justify-center rounded-full bg-white/15 text-white transition-colors duration-150 hover:bg-white/24"
                  >
                    <ChevronRight className="h-5 w-5" aria-hidden="true" />
                  </button>
                  <span className="text-[11px] font-normal text-white/80">次の言葉</span>
                </div>

                <div className="flex flex-col items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      clearAllTimers();
                      setPhase('dropped');
                      soundEngine.playStaticBurst(0.45, 0.12);
                    }}
                    aria-label="通話を切る"
                    className="flex h-[56px] w-[56px] items-center justify-center rounded-full bg-[#FF3B30] text-white transition-colors duration-150 hover:bg-[#FF453A]"
                  >
                    <PhoneOff className="h-5 w-5" aria-hidden="true" />
                  </button>
                  <span className="text-[11px] font-normal text-white/80">終了</span>
                </div>
              </div>
            )}

            {/* Subtle iOS home indicator */}
            <div
              aria-hidden="true"
              className="mx-auto mt-1 h-1 w-28 rounded-full bg-white/35"
            />
          </div>
        </div>

        {/* Minimal ambient cue beneath smartphone (no duplicate live transcript) */}
        <p className="jp-phrase max-w-md text-center text-sm leading-relaxed text-[#A39D93]">
          {phase === 'ringing'
            ? '暗い部屋でスマートフォンが震え続けている。応答か拒否を選んでください。'
            : phase === 'connected'
              ? '通話中。途中で切ることもできます。'
              : '通話が切れ、直後に非通知のメッセージが届きました。'}
        </p>
      </div>

      <ScareOverlay
        visible={scareVisible}
        intensity={intensity}
        variant="call-whisper"
        headline="もう、中だよ"
        subline="着信履歴は残っていません。さっきまで閉まっていたドアの隙間から、濡れた匂いがしています。"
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
