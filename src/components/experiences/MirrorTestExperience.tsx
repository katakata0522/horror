import { useEffect, useRef, useState, type MouseEvent } from 'react';
import { HORROR_ASSETS } from '../../data/assets';
import type { ExperienceContinuationProps, ScareIntensity } from '../../types/horror';
import { formatHorrorClock } from '../../utils/archiveLogic';
import { soundEngine } from '../../utils/soundEngine';
import { ScareOverlay } from '../ScareOverlay';
import { VhsCanvasOverlay } from '../VhsCanvasOverlay';

interface MirrorTestExperienceProps extends ExperienceContinuationProps {
  intensity: ScareIntensity;
  onComplete: () => void;
  onExit: () => void;
}

interface QuizQuestion {
  prompt: string;
  options: string[];
  eerieNote: string;
}

export function MirrorTestExperience({
  intensity,
  onComplete,
  onExit,
  nextExperienceLabel,
  onNextExperience,
  relatedStoryTitle,
  onOpenRelatedStory,
}: MirrorTestExperienceProps) {
  const [clock] = useState(() => formatHorrorClock());
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<string[]>([]);
  const [hoveredTrap, setHoveredTrap] = useState(false);
  const [subliminalFlash, setSubliminalFlash] = useState(false);
  const [gazeOffset, setGazeOffset] = useState({ x: 0, y: 0 });
  const [mirrorPhase, setMirrorPhase] = useState(false);
  const [scareVisible, setScareVisible] = useState(false);
  const timersRef = useRef<number[]>([]);

  const questions: QuizQuestion[] = [
    {
      prompt: '夜道を一人で歩いているとき、後ろから同じ間隔で足音が聞こえたらどうしますか？',
      options: ['気にせずそのまま歩く', '一度だけ振り返る', '少し早足になって角を曲がる'],
      eerieNote: '……答えを覚えました。鏡の曇りが少しだけ晴れています。',
    },
    {
      prompt: '誰もいないはずの部屋で、自分の名前を小さく呼ばれた気がしました。どこを見ますか？',
      options: ['廊下へ続くドアの隙間', 'カーテンの裏側', '自分のすぐ後ろ'],
      eerieNote: 'なるほど、そこから確かめるんですね。奥の影が少し動きました。',
    },
    {
      prompt: `今の時刻は ${clock} です。この画面を見ている部屋の明かりは、ついていますか？`,
      options: ['明るくついている', '薄暗い、または消している', '答えたくない'],
      eerieNote: '……画面に映る暗さと合っています。さっきより少し近づきました。',
    },
    {
      prompt: 'さっきから、すぐ後ろに誰かが立っている気がしませんか？',
      options: ['感じていない', '少し寒気がする', '振り返るのが怖い'],
      eerieNote: 'もう手を伸ばせば届く距離です。鏡の中の影が、ゆっくりこちらを向きました。',
    },
    {
      prompt: '最後の質問です。画面が暗くなったら、映った自分の後ろをそのまま見続けられますか？',
      options: ['鏡を覗き込む', '目をそらさず見る'],
      eerieNote: '……では、映します。',
    },
  ];

  const clearTimers = () => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  };

  useEffect(() => {
    return () => {
      clearTimers();
      soundEngine.stopSpeech();
    };
  }, []);

  const handleStageMouseMove = (e: MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 14;
    const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 10;
    setGazeOffset({ x: nx, y: ny });
  };

  const handleSelect = (choice: string) => {
    if (mirrorPhase || scareVisible) return;
    soundEngine.playCameraClick();
    const nextAnswers = [...answers, choice];
    setAnswers(nextAnswers);
    setHoveredTrap(false);

    // Subliminal 150ms flash on Question 3 transition
    if (step === 1 && intensity !== 'mild') {
      setSubliminalFlash(true);
      soundEngine.playAnalogGlitchTear();
      const ft = window.setTimeout(() => setSubliminalFlash(false), 160);
      timersRef.current.push(ft);
    }

    if (step >= 2) {
      soundEngine.playHeartbeat();
    }

    if (step + 1 >= questions.length) {
      setMirrorPhase(true);
      soundEngine.playWhisperSweep();
      soundEngine.speakEerie('うしろ、みてごらん', 'whisper', intensity);
      const t = window.setTimeout(() => {
        setScareVisible(true);
        onComplete();
      }, 2100);
      timersRef.current.push(t);
    } else {
      setStep((prev) => prev + 1);
    }
  };

  const handleReplay = () => {
    clearTimers();
    soundEngine.stopSpeech();
    setStep(0);
    setAnswers([]);
    setHoveredTrap(false);
    setSubliminalFlash(false);
    setMirrorPhase(false);
    setScareVisible(false);
  };

  const currentQuestion = questions[step];
  const mirrorScale = 1 + step * 0.045;

  return (
    <div
      onMouseMove={handleStageMouseMove}
      className="mx-auto flex w-full max-w-5xl flex-col gap-6"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-4 border-b border-white/10 pb-4">
        <div>
          <h2 className="font-display text-2xl tracking-[0.04em] text-[#FAF7F2] sm:text-3xl">
            鏡の間の心理診断
          </h2>
          <p className="mt-1 text-sm text-[#A39D93]">
            {mirrorPhase
              ? '診断結果を鏡面に投影しています'
              : `質問 ${step + 1} / ${questions.length}`}
          </p>
        </div>
        <span className="tabular-nums text-xs text-[#A39D93]">
          {step >= 3 ? '背後に気配があります' : `現在時刻 ${clock}`}
        </span>
      </div>

      {!mirrorPhase ? (
        <div className="grid items-stretch gap-6 lg:grid-cols-[1.15fr_0.85fr]">
          {/* Question panel */}
          <div
            className={`flex flex-col justify-between border p-6 transition-colors duration-500 sm:p-9 ${
              step >= 3
                ? 'border-[#991B1B]/55 bg-[#15080A]'
                : 'border-white/12 bg-[#131317]'
            }`}
          >
            <div>
              <p className="text-lg font-medium leading-[1.85] text-[#FAF7F2] sm:text-xl">
                {currentQuestion.prompt}
              </p>

              <div className="mt-8 flex flex-col gap-3">
                {currentQuestion.options.map((option) => {
                  const isDeceptiveOption = step === 3 && option === '感じていない';
                  const displayedLabel =
                    isDeceptiveOption && hoveredTrap ? '本当は気づいている' : option;

                  return (
                    <button
                      key={option}
                      type="button"
                      onMouseEnter={() => {
                        if (isDeceptiveOption && !hoveredTrap) {
                          setHoveredTrap(true);
                          soundEngine.playEerieKnock(2);
                        }
                      }}
                      onClick={() => handleSelect(displayedLabel)}
                      className={`w-full border px-5 py-4 text-left text-sm font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#DC2626] ${
                        isDeceptiveOption && hoveredTrap
                          ? 'border-[#DC2626] bg-[#2A090C] font-serif text-[#FCA5A5]'
                          : 'border-white/15 bg-[#0B0B0D]/85 text-[#EAE6DF] hover:border-[#DC2626] hover:bg-[#1B0B0D]'
                      }`}
                    >
                      {displayedLabel}
                    </button>
                  );
                })}
              </div>
            </div>

            {answers.length > 0 && (
              <p className="mt-6 border-t border-white/10 pt-4 text-xs text-[#A39D93]">
                {questions[step - 1]?.eerieNote}
              </p>
            )}
          </div>

          {/* Living antique mirror pane — veiled in mist at step 0, gradually clearing as answers proceed */}
          <div className="relative min-h-[300px] overflow-hidden border border-white/15 bg-[#060608]">
            <img
              src={subliminalFlash ? HORROR_ASSETS.cursedFaceFlash : HORROR_ASSETS.antiqueMirror}
              alt="深夜の薄暗い廊下に置かれた古びた姿見"
              referrerPolicy="no-referrer"
              style={{
                transform: `scale(${subliminalFlash ? 1.18 : mirrorScale}) translate3d(${gazeOffset.x * 0.45}px, ${gazeOffset.y * 0.35}px, 0)`,
              }}
              className={`h-full w-full object-cover object-center transition-[transform,filter] duration-500 ${
                subliminalFlash
                  ? 'contrast-200 brightness-110'
                  : step === 0
                    ? 'brightness-55 contrast-90 blur-[2px]'
                    : step === 1
                      ? 'brightness-65 contrast-100 blur-[1.2px]'
                      : step === 2
                        ? 'brightness-75 contrast-115 blur-[0.5px]'
                        : 'brightness-85 contrast-135'
              }`}
            />
            {/* Condensation veil strictly over the center mirror glass that dissipates step by step */}
            {!subliminalFlash && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute top-[12%] left-[29%] h-[72%] w-[42%] rounded-t-full bg-[radial-gradient(circle_at_center,rgba(18,18,22,0.92)_0%,rgba(12,12,15,0.82)_65%,transparent_100%)] blur-md transition-opacity duration-700"
                style={{
                  opacity: Math.max(0, 0.96 - step * 0.28),
                }}
              />
            )}
            <VhsCanvasOverlay
              mode={step >= 3 ? 'heavy' : 'subtle'}
              className="absolute inset-0 z-10 opacity-65"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#060608] via-transparent to-[#060608]/45"
            />
            <p className="absolute inset-x-0 bottom-3 z-20 px-4 text-center text-xs text-[#C7C1B7] tabular-nums">
              {step === 0
                ? '鏡面は深く曇っています'
                : step >= 3
                  ? '鏡の奥の影が、こちらを見ています'
                  : '曇りが少しずつ晴れています'}
            </p>
          </div>
        </div>
      ) : (
        <div className="relative flex min-h-[440px] flex-col items-center justify-center overflow-hidden border border-white/15 bg-[#050507] p-8 text-center">
          <img
            src={HORROR_ASSETS.antiqueMirror}
            alt="暗い鏡の奥に浮かび上がる影"
            referrerPolicy="no-referrer"
            className="animate-scare-lunge pointer-events-none absolute inset-0 h-full w-full object-cover object-center opacity-70"
          />
          <VhsCanvasOverlay mode="heavy" className="absolute inset-0 z-10 opacity-75" />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#050507] via-[#050507]/35 to-[#050507]/80"
          />
          <p className="horror-ink-shadow font-display relative z-20 text-2xl tracking-[0.12em] text-[#FAF7F2] sm:text-3xl">
            画面が暗くなる瞬間、自分の肩の後ろを見てください。
          </p>
          <p className="relative z-20 mt-3 text-sm text-[#D6D0C6]">
            診断結果：あなたには、もう「見えている」はずです。
          </p>
        </div>
      )}

      <ScareOverlay
        visible={scareVisible}
        intensity={intensity}
        variant="mirror-crack"
        headline="目が合いましたね"
        subline="もう目を逸らしても遅いようです。暗い画面や夜の窓に、あなたの後ろ姿と一緒に何かが映るようになります。"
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
