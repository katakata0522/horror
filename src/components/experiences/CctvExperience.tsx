import { useEffect, useRef, useState } from 'react';
import { AlertTriangle, Camera } from 'lucide-react';
import { HORROR_ASSETS } from '../../data/assets';
import type {
  CctvFeed,
  ExperienceContinuationProps,
  ScareIntensity,
} from '../../types/horror';
import { CCTV_ROUNDS, evaluateCctvReport, formatHorrorClock } from '../../utils/archiveLogic';
import { soundEngine } from '../../utils/soundEngine';
import { ScareOverlay } from '../ScareOverlay';
import { VhsCanvasOverlay } from '../VhsCanvasOverlay';

interface CctvExperienceProps extends ExperienceContinuationProps {
  intensity: ScareIntensity;
  onComplete: () => void;
  onExit: () => void;
}

const FEEDS: readonly CctvFeed[] = [
  {
    id: 'CAM-01',
    label: 'CAM-01',
    location: '1階 エレベーターホール',
    normalNote: 'エレベーター扉は閉じたまま。床に影なし。',
    anomalyNote: '半開きのエレベーターの中から、人の形をした細い影だけが床へ伸びている。',
  },
  {
    id: 'CAM-02',
    label: 'CAM-02',
    location: '非常階段 踊り場',
    normalNote: '蛍光灯は安定。足音センサー反応なし。',
    anomalyNote: '踊り場の隅に、裸足の濡れた足跡が一段ずつ上に向かって増えている。',
  },
  {
    id: 'CAM-03',
    label: 'CAM-03',
    location: '4階 連絡廊下',
    normalNote: '非常灯のみ点灯。突き当たりに人影なし。',
    anomalyNote: '非常灯が赤く濁り、廊下の突き当たりに背の高い女が首を傾げて立っている。',
  },
  {
    id: 'CAM-04',
    label: 'CAM-04',
    location: '404号室 玄関前',
    normalNote: '鉄扉は施錠状態。ドア周辺に異常なし。',
    anomalyNote: '四〇四号室の鉄扉が数センチ開き、レンズの真下に濡れた黒髪が垂れ下がっている。',
  },
];

export function CctvExperience({
  intensity,
  onComplete,
  onExit,
  nextExperienceLabel,
  onNextExperience,
  relatedStoryTitle,
  onOpenRelatedStory,
}: CctvExperienceProps) {
  const [activeCam, setActiveCam] = useState<CctvFeed['id']>('CAM-01');
  const [roundIndex, setRoundIndex] = useState(0);
  const [feedback, setFeedback] = useState<string>(
    '四台のモニターを切り替え、異常が映っているカメラを報告してください。'
  );
  const [staticFlash, setStaticFlash] = useState(false);
  const [finishing, setFinishing] = useState(false);
  const [scareVisible, setScareVisible] = useState(false);
  const [clockText, setClockText] = useState(() => {
    const now = new Date();
    return `${formatHorrorClock(now)}:${String(now.getSeconds()).padStart(2, '0')}`;
  });
  const timerRef = useRef<number | null>(null);
  const flashTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const clockInterval = window.setInterval(() => {
      const now = new Date();
      setClockText(`${formatHorrorClock(now)}:${String(now.getSeconds()).padStart(2, '0')}`);
    }, 1000);
    return () => {
      window.clearInterval(clockInterval);
      if (timerRef.current) window.clearTimeout(timerRef.current);
      if (flashTimerRef.current) window.clearTimeout(flashTimerRef.current);
    };
  }, []);

  const currentRound = CCTV_ROUNDS[roundIndex];
  const currentFeed = FEEDS.find((f) => f.id === activeCam) ?? FEEDS[0];
  const isAnomalousView = currentRound?.anomalousCam === activeCam;

  const switchCamera = (camId: CctvFeed['id']) => {
    if (finishing || scareVisible) return;
    setActiveCam(camId);
    setStaticFlash(true);
    soundEngine.playCameraClick();
    if (flashTimerRef.current) window.clearTimeout(flashTimerRef.current);
    flashTimerRef.current = window.setTimeout(() => {
      setStaticFlash(false);
      flashTimerRef.current = null;
    }, 160);
  };

  const handleReport = () => {
    if (scareVisible || finishing) return;
    const result = evaluateCctvReport(roundIndex, activeCam);
    if (!result.correct) {
      soundEngine.playPopupChime();
      setFeedback(`${activeCam} は静かなままだ。ほかのカメラを見てみる。`);
      return;
    }

    soundEngine.playStaticBurst(0.32, 0.1);
    if (result.finished) {
      setFinishing(true);
      setFeedback('CAM-04 の映像が乱れています。レンズのすぐ前に誰かが立っています。');
      soundEngine.playHeartbeat();
      if (timerRef.current) window.clearTimeout(timerRef.current);
      timerRef.current = window.setTimeout(() => {
        setScareVisible(true);
        onComplete();
      }, 850);
    } else {
      setRoundIndex(result.nextRoundIndex);
      setFeedback(
        `記録しました（${result.nextRoundIndex} / ${CCTV_ROUNDS.length}）。……別のカメラでまた何かが動きました。`
      );
    }
  };

  const handleReplay = () => {
    if (timerRef.current) window.clearTimeout(timerRef.current);
    if (flashTimerRef.current) window.clearTimeout(flashTimerRef.current);
    setStaticFlash(false);
    setFinishing(false);
    setActiveCam('CAM-01');
    setRoundIndex(0);
    setScareVisible(false);
    setFeedback(
      '四台のモニターを切り替え、異常が映っているカメラを報告してください。'
    );
  };

  const getVisualFilter = () => {
    if (activeCam === 'CAM-01') return 'grayscale contrast-125 brightness-90';
    if (activeCam === 'CAM-02') return 'grayscale contrast-140 brightness-75';
    if (activeCam === 'CAM-03') {
      return isAnomalousView
        ? 'sepia hue-rotate-[-45deg] saturate-180 contrast-145 brightness-75'
        : 'grayscale contrast-125 brightness-75';
    }
    return isAnomalousView ? 'grayscale contrast-150 brightness-90' : 'grayscale contrast-135 brightness-70';
  };

  const getFeedImage = () => {
    if (activeCam === 'CAM-01') {
      return isAnomalousView ? HORROR_ASSETS.cctvHall : HORROR_ASSETS.heroCorridor;
    }
    if (activeCam === 'CAM-02') {
      return HORROR_ASSETS.redRoom;
    }
    if (activeCam === 'CAM-03') {
      return HORROR_ASSETS.heroCorridor;
    }
    return isAnomalousView ? HORROR_ASSETS.paleEyesCrack : HORROR_ASSETS.redDoorway;
  };

  const getFeedFraming = () => {
    if (activeCam === 'CAM-01') {
      return isAnomalousView ? 'object-center scale-100' : 'object-left scale-105';
    }
    if (activeCam === 'CAM-02') {
      return 'object-left-bottom scale-110';
    }
    if (activeCam === 'CAM-03') {
      return 'object-center scale-100';
    }
    return isAnomalousView ? 'object-center scale-105' : 'object-center scale-115';
  };

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-5">
      <div className="flex flex-wrap items-baseline justify-between gap-4 border-b border-white/10 pb-4">
        <div>
          <h2 className="font-display text-2xl tracking-[0.04em] text-[#FAF7F2] sm:text-3xl">
            四〇四号室の監視映像
          </h2>
          <p className="mt-1 text-sm text-[#A39D93]">
            夜間監視記録 · 報告済み異変{' '}
            <span className="tabular-nums text-[#EAE6DF]">
              {roundIndex} / {CCTV_ROUNDS.length}
            </span>
          </p>
        </div>
        <p className="ui-osd tabular-nums text-xs text-[#A39D93]">
          REC {clockText}
        </p>
      </div>

      {/* Main CCTV monitor */}
      <div className="relative overflow-hidden border border-white/15 bg-[#060807]">
        <div className="relative aspect-[16/9] w-full overflow-hidden">
          <img
            src={getFeedImage()}
            alt={`${currentFeed.location}の監視カメラ映像`}
            referrerPolicy="no-referrer"
            className={`h-full w-full object-cover transition-[transform,filter] duration-500 ${getVisualFilter()} ${getFeedFraming()}`}
          />

          {/* Subtle corner viewfinder framing brackets */}
          <span aria-hidden="true" className="pointer-events-none absolute top-3 left-3 z-20 h-4 w-4 border-t border-l border-white/35" />
          <span aria-hidden="true" className="pointer-events-none absolute top-3 right-3 z-20 h-4 w-4 border-t border-r border-white/35" />
          <span aria-hidden="true" className="pointer-events-none absolute bottom-3 left-3 z-20 h-4 w-4 border-b border-l border-white/35" />
          <span aria-hidden="true" className="pointer-events-none absolute bottom-3 right-3 z-20 h-4 w-4 border-b border-r border-white/35" />

          {/* Visual anomaly overlays for CAM-02 and CAM-03 */}
          {isAnomalousView && activeCam === 'CAM-02' && (
            <img
              src={HORROR_ASSETS.womanShadow}
              alt=""
              aria-hidden="true"
              referrerPolicy="no-referrer"
              className="pointer-events-none absolute right-[18%] bottom-[8%] h-48 w-28 object-cover object-top opacity-65 mix-blend-lighten contrast-150"
            />
          )}
          {isAnomalousView && activeCam === 'CAM-03' && (
            <img
              src={HORROR_ASSETS.womanShadow}
              alt=""
              aria-hidden="true"
              referrerPolicy="no-referrer"
              className="pointer-events-none absolute right-[38%] bottom-[22%] h-40 w-24 object-cover opacity-65 mix-blend-lighten blur-[0.4px]"
            />
          )}

          {/* Static flash on camera switch */}
          {staticFlash && (
            <div
              aria-hidden="true"
              className="absolute inset-0 z-20 bg-[#EAE6DF]/20 backdrop-blur-[2px]"
            />
          )}

          <VhsCanvasOverlay
            mode={staticFlash ? 'heavy' : isAnomalousView ? 'heavy' : 'subtle'}
            className="absolute inset-0 z-10 opacity-80"
          />
          <div
            aria-hidden="true"
            className="horror-scanlines pointer-events-none absolute inset-0 z-10 opacity-70"
          />
          <div
            aria-hidden="true"
            className="horror-vignette pointer-events-none absolute inset-0 z-10"
          />

          {/* Authentic non-spoiler CCTV OSD overlay */}
          <div className="ui-osd absolute inset-x-0 top-0 z-20 flex items-center justify-between px-5 py-4 text-xs font-semibold tracking-wider text-[#E5E7EB] tabular-nums drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]">
            <span>
              {currentFeed.label} / {currentFeed.location}
            </span>
            <span className="text-[#D1D5DB]">
              {staticFlash ? 'SYNC...' : `REC ${clockText}`}
            </span>
          </div>

          <div className="absolute inset-x-0 bottom-0 z-20 bg-gradient-to-t from-black/90 via-black/50 to-transparent px-5 pt-10 pb-4">
            <p className="text-sm text-[#D6D0C6]">
              {isAnomalousView ? currentFeed.anomalyNote : currentFeed.normalNote}
            </p>
          </div>
        </div>
      </div>

      {/* Camera switcher & report action */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="ui-osd flex flex-wrap gap-2" role="tablist" aria-label="監視カメラ切替">
          {FEEDS.map((feed) => {
            const selected = feed.id === activeCam;
            return (
              <button
                key={feed.id}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => switchCamera(feed.id)}
                className={`flex items-center gap-2 whitespace-nowrap border px-4 py-2 text-xs font-semibold transition-colors duration-150 ${
                  selected
                    ? 'border-[#EAE6DF] bg-[#EAE6DF] text-[#0B0B0D]'
                    : 'border-white/15 bg-[#141418] text-[#C7C1B7] hover:border-white/40 hover:text-white'
                }`}
              >
                <Camera className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{feed.label}</span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={handleReport}
          className="flex items-center justify-center gap-2 whitespace-nowrap bg-[#9F1219] px-5 py-2.5 text-sm font-semibold text-[#FAF7F2] transition-colors duration-150 hover:bg-[#B91C1C]"
        >
          <AlertTriangle className="h-4 w-4" aria-hidden="true" />
          <span>このカメラの異変を報告</span>
        </button>
      </div>

      <p className="border-t border-white/10 pt-3 text-sm text-[#C7C1B7]">{feedback}</p>

      <ScareOverlay
        visible={scareVisible}
        intensity={intensity}
        variant="cctv-breach"
        headline="四〇四号室は、空室のはずです"
        subline="台帳では七年前から誰も住んでいません。それでも毎晩二時を過ぎると、内側から鍵が外れます。"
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
