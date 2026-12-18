import { useEffect, useRef, useState } from 'react';
import { AlertTriangle, Camera } from 'lucide-react';
import { HORROR_ASSETS } from '../../data/assets';
import type {
  CctvFeed,
  ExperienceContinuationProps,
  ScareIntensity,
} from '../../types/horror';
import { CCTV_ROUNDS, evaluateCctvReport, formatMidnightClock } from '../../utils/archiveLogic';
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
    anomalyNote:
      '踊り場から階段の上へ濡れた裸足の足跡が続き、暗がりに誰かがしゃがんでこちらを見上げている。',
  },
  {
    id: 'CAM-03',
    label: 'CAM-03',
    location: '4階 連絡廊下',
    normalNote: '非常灯のみ点灯。突き当たりに人影なし。',
    anomalyNote: '4階廊下の奥に、首を大きく傾げた女が棒立ちでこちらを見ている。',
  },
  {
    id: 'CAM-04',
    label: 'CAM-04',
    location: '404号室 玄関前',
    normalNote: '鉄扉は施錠状態。ドア周辺に異常なし。',
    anomalyNote: '四〇四号室の鉄扉がわずかに開き、隙間から白い指と目がこちらを覗いている。',
  },
];

const CCTV_FEED_IMAGES: Record<CctvFeed['id'], { normal: string; anomaly: string }> = {
  'CAM-01': {
    normal: HORROR_ASSETS.cctvCam1Normal,
    anomaly: HORROR_ASSETS.cctvHall,
  },
  'CAM-02': {
    normal: HORROR_ASSETS.cctvCam2Normal,
    anomaly: HORROR_ASSETS.cctvCam2Anomaly,
  },
  'CAM-03': {
    normal: HORROR_ASSETS.cctvCam3Normal,
    anomaly: HORROR_ASSETS.cctvCam3Anomaly,
  },
  'CAM-04': {
    normal: HORROR_ASSETS.cctvCam4Normal,
    anomaly: HORROR_ASSETS.cctvCam4Anomaly,
  },
};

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
  const [clockText, setClockText] = useState(() => formatMidnightClock(new Date(), true));
  const timerRef = useRef<number | null>(null);
  const flashTimerRef = useRef<number | null>(null);

  useEffect(() => {
    Object.values(CCTV_FEED_IMAGES).forEach(({ normal, anomaly }) => {
      const imgN = new Image();
      imgN.src = normal;
      const imgA = new Image();
      imgA.src = anomaly;
    });

    const clockInterval = window.setInterval(() => {
      setClockText(formatMidnightClock(new Date(), true));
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
      const confirmedClue = currentRound?.clueText ?? '';
      setRoundIndex(result.nextRoundIndex);
      setFeedback(
        `記録しました（${result.nextRoundIndex} / ${CCTV_ROUNDS.length}）：${confirmedClue} ……別のカメラでまた何かが動きました。`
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

  const activeImages = CCTV_FEED_IMAGES[activeCam];
  const feedSrc = isAnomalousView ? activeImages.anomaly : activeImages.normal;
  const reportedCount = finishing ? CCTV_ROUNDS.length : roundIndex;
  const remainingCount = CCTV_ROUNDS.length - reportedCount;

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-5">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-white/10 pb-4">
        <div>
          <h2 className="font-display text-2xl tracking-[0.04em] text-[#FAF7F2] sm:text-3xl">
            四〇四号室の監視映像
          </h2>
          <div className="mt-1.5 flex items-center gap-3">
            <div className="flex items-center gap-1.5" aria-hidden="true">
              {CCTV_ROUNDS.map((round, idx) => (
                <span
                  key={round.anomalousCam}
                  className={`h-2.5 w-2.5 rounded-full border transition-colors duration-200 ${
                    idx < reportedCount
                      ? 'border-[#DC2626] bg-[#DC2626]'
                      : 'border-white/35 bg-transparent'
                  }`}
                />
              ))}
            </div>
            <p className="text-xs font-medium text-[#EAE6DF] tabular-nums sm:text-sm">
              {remainingCount > 0 ? `残り ${remainingCount} 件` : `${CCTV_ROUNDS.length} / ${CCTV_ROUNDS.length} 報告済み`}
            </p>
          </div>
        </div>
        <p className="ui-osd tabular-nums text-xs text-[#A39D93]">
          REC {clockText}
        </p>
      </div>

      {/* Main CCTV monitor */}
      <div className="relative overflow-hidden border border-white/15 bg-[#060807]">
        <div className="relative aspect-[16/9] w-full overflow-hidden">
          <img
            src={feedSrc}
            alt={`${currentFeed.location}の監視カメラ映像`}
            referrerPolicy="no-referrer"
            className={`h-full w-full object-cover object-center transition-[filter] duration-300 ${
              isAnomalousView
                ? 'contrast-[1.08] brightness-[0.95]'
                : 'contrast-[1.04] brightness-[0.94]'
            }`}
          />

          {/* Subtle corner viewfinder framing brackets */}
          <span aria-hidden="true" className="pointer-events-none absolute top-3 left-3 z-20 h-4 w-4 border-t border-l border-white/35" />
          <span aria-hidden="true" className="pointer-events-none absolute top-3 right-3 z-20 h-4 w-4 border-t border-r border-white/35" />
          <span aria-hidden="true" className="pointer-events-none absolute bottom-3 left-3 z-20 h-4 w-4 border-b border-l border-white/35" />
          <span aria-hidden="true" className="pointer-events-none absolute bottom-3 right-3 z-20 h-4 w-4 border-b border-r border-white/35" />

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

          {/* Neutral non-spoiler bottom camera sensor bar — player must spot the visual anomaly themselves */}
          <div className="ui-osd pointer-events-none absolute inset-x-0 bottom-0 z-20 flex items-center justify-between bg-gradient-to-t from-black/80 via-black/30 to-transparent px-4 pt-8 pb-3 text-[11px] tracking-wider text-[#D1D5DB]/85 tabular-nums sm:px-5 sm:pb-3.5">
            <span>赤外線暗視 · 動体監視中</span>
            <span>CH-0{FEEDS.findIndex((f) => f.id === activeCam) + 1}</span>
          </div>
        </div>
      </div>

      {/* Camera switcher & report action */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div
          className="ui-osd grid grid-cols-2 gap-2 sm:flex sm:flex-wrap"
          role="tablist"
          aria-label="監視カメラ切替"
        >
          {FEEDS.map((feed) => {
            const selected = feed.id === activeCam;
            return (
              <button
                key={feed.id}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => switchCamera(feed.id)}
                className={`flex items-center justify-center gap-2 whitespace-nowrap border px-3.5 py-2 text-xs font-semibold transition-colors duration-150 sm:px-4 ${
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
          <span>異変を報告</span>
        </button>
      </div>

      <p className="jp-phrase border-t border-white/10 pt-3 text-sm text-[#C7C1B7]">{feedback}</p>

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
