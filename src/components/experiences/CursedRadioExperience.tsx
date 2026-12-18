import { useEffect, useRef, useState } from 'react';
import { HelpCircle, Radio } from 'lucide-react';
import { HORROR_ASSETS } from '../../data/assets';
import type { ExperienceContinuationProps, ScareIntensity } from '../../types/horror';
import { formatMidnightClock } from '../../utils/archiveLogic';
import { soundEngine } from '../../utils/soundEngine';
import { ScareOverlay } from '../ScareOverlay';

interface CursedRadioExperienceProps extends ExperienceContinuationProps {
  intensity: ScareIntensity;
  onComplete: () => void;
  onExit: () => void;
}

interface RadioStation {
  id: 'weather' | 'numbers' | 'room';
  freq: number;
  bandHint: string;
  label: string;
  transcript: string;
  speechText: string;
  speechMode: 'whisper' | 'number-station' | 'phone';
}

const STATIONS: readonly RadioStation[] = [
  {
    id: 'weather',
    freq: 79.2,
    bandHint: '78〜81 MHz帯に微弱な気象通報の電波がある',
    label: '79.2 MHz · 深夜気象通報',
    transcript:
      '……ただいまの気温、六度。湿度八十二パーセント。……なお、この放送を聞いている部屋の窓は、今夜だけ絶対に開けないでください。外から、呼ばれても。',
    speechText: 'ただいまの気温、六度。この放送を聞いている部屋の窓は、今夜だけ絶対に開けないでください。',
    speechMode: 'phone',
  },
  {
    id: 'numbers',
    freq: 84.6,
    bandHint: '83〜86 MHz帯に数字を読み上げる不審な電波がある',
    label: '84.6 MHz · 未登録乱数放送',
    transcript:
      '……ヨン、ゼロ、ヨン……。ヨン、ゼロ、ヨン……。開いています。四〇四の鍵は、もう外れています……。',
    speechText: 'ヨン、ゼロ、ヨン。ヨン、ゼロ、ヨン。四〇四の鍵は、もう外れています。',
    speechMode: 'number-station',
  },
  {
    id: 'room',
    freq: 88.9,
    bandHint: '87〜90 MHz帯に極端に近い送信源の反応がある',
    label: '88.9 MHz · 送信元：距離0メートル',
    transcript:
      '……やっと合わせてくれた。ずっと砂嵐の中で呼んでたのに。ねえ、ラジオの音、後ろから聞こえない？',
    speechText: 'やっと合わせてくれた。ねえ、ラジオの音、後ろから聞こえない？',
    speechMode: 'whisper',
  },
];

export function CursedRadioExperience({
  intensity,
  onComplete,
  onExit,
  nextExperienceLabel,
  onNextExperience,
  relatedStoryTitle,
  onOpenRelatedStory,
}: CursedRadioExperienceProps) {
  const [freq, setFreq] = useState(76.5);
  const [capturedIds, setCapturedIds] = useState<string[]>([]);
  const [showHints, setShowHints] = useState(false);
  const [earlyWarning, setEarlyWarning] = useState<string | null>(null);
  const [lockedFinal, setLockedFinal] = useState(false);
  const [scareVisible, setScareVisible] = useState(false);
  const [clock] = useState(() => formatMidnightClock());
  const timerRef = useRef<number | null>(null);
  const lastStaticAtRef = useRef<number>(0);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
      soundEngine.stopSpeech();
    };
  }, []);

  const firstTwoCaptured = capturedIds.includes('weather') && capturedIds.includes('numbers');
  const matchedStation = STATIONS.find((s) => Math.abs(s.freq - freq) <= 0.35);
  const nearestDistance = Math.min(...STATIONS.map((s) => Math.abs(s.freq - freq)));
  const signalStrength = Math.max(8, Math.min(100, Math.round((1 - nearestDistance / 4.2) * 100)));

  const handleTune = (nextFreq: number) => {
    if (lockedFinal || scareVisible) return;
    const rounded = Math.round(nextFreq * 10) / 10;
    setFreq(rounded);

    const now = Date.now();
    if (now - lastStaticAtRef.current > 120) {
      soundEngine.playStaticBurst(0.07, 0.04);
      lastStaticAtRef.current = now;
    }

    const hit = STATIONS.find((s) => Math.abs(s.freq - rounded) <= 0.35);
    if (!hit) {
      setEarlyWarning(null);
      return;
    }

    // Prevent premature 1-click finish on the 3rd station before hearing the first two
    if (hit.id === 'room' && !firstTwoCaptured) {
      setEarlyWarning(
        '……まだ早いよ。先にほかの二つの電波を聞いてから、もう一度ここに合わせて……'
      );
      soundEngine.playWhisperSweep();
      return;
    }

    setEarlyWarning(null);
    if (!capturedIds.includes(hit.id)) {
      const nextCaptured = [...capturedIds, hit.id];
      setCapturedIds(nextCaptured);
      soundEngine.playWhisperSweep();
      soundEngine.speakEerie(hit.speechText, hit.speechMode, intensity);

      if (hit.id === 'room' && nextCaptured.length >= STATIONS.length) {
        setLockedFinal(true);
        soundEngine.playHeartbeat();
        timerRef.current = window.setTimeout(() => {
          setScareVisible(true);
          onComplete();
        }, 1900);
      }
    }
  };

  const handleReplay = () => {
    if (timerRef.current) window.clearTimeout(timerRef.current);
    soundEngine.stopSpeech();
    setFreq(76.5);
    setCapturedIds([]);
    setShowHints(false);
    setEarlyWarning(null);
    setLockedFinal(false);
    setScareVisible(false);
  };

  const remainingStations = STATIONS.length - capturedIds.length;

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-white/10 pb-4">
        <div>
          <h2 className="font-display text-2xl tracking-[0.04em] text-[#FAF7F2] sm:text-3xl">
            深夜の禁じられた周波数
          </h2>
          <div className="mt-1.5 flex items-center gap-3">
            <div className="flex items-center gap-1.5" aria-hidden="true">
              {STATIONS.map((station) => (
                <span
                  key={station.id}
                  className={`h-2.5 w-2.5 rounded-full border transition-colors duration-200 ${
                    capturedIds.includes(station.id)
                      ? 'border-[#DC2626] bg-[#DC2626]'
                      : 'border-white/35 bg-transparent'
                  }`}
                />
              ))}
            </div>
            <p className="text-xs font-medium text-[#EAE6DF] tabular-nums sm:text-sm">
              {remainingStations > 0 ? `残り ${remainingStations} 局` : `${STATIONS.length} / ${STATIONS.length} 傍受済み`}
            </p>
          </div>
        </div>
        <p className="ui-osd tabular-nums text-xs text-[#A39D93]">REC {clock}</p>
      </div>

      <div className="grid gap-8 lg:grid-cols-[1.05fr_1fr]">
        {/* Radio visual + authentic analog frequency dial */}
        <div className="overflow-hidden border border-white/15 bg-[#101014]">
          <div className="relative aspect-[4/3] w-full overflow-hidden">
            <img
              src={HORROR_ASSETS.radioDesk}
              alt="暗い部屋で鈍く光る古いアナログラジオ受信機"
              referrerPolicy="no-referrer"
              className={`h-full w-full object-cover transition-[transform,filter] duration-500 ${
                lockedFinal ? 'scale-105 contrast-150 brightness-75' : 'scale-100'
              }`}
            />
            <div
              aria-hidden="true"
              className="horror-scanlines pointer-events-none absolute inset-0 opacity-45"
            />
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#0B0B0D] via-[#0B0B0D]/82 to-transparent p-5">
              <div className="flex items-end justify-between gap-4">
                <div>
                  <p className="ui-osd text-[11px] tracking-wider text-[#A39D93]">FM TUNER</p>
                  <p
                    data-testid="radio-freq-readout"
                    className={`ui-osd mt-0.5 text-3xl font-semibold tracking-tight tabular-nums ${
                      lockedFinal
                        ? 'text-[#FCA5A5]'
                        : matchedStation
                          ? 'text-[#FBBF24]'
                          : 'text-[#F5E6C8]'
                    }`}
                  >
                    {freq.toFixed(1)} <span className="text-base font-normal text-[#A39D93]">MHz</span>
                  </p>
                </div>
                <div className="w-32 text-right">
                  <p className="ui-osd text-[11px] text-[#A39D93]">
                    SIGNAL <span className="tabular-nums text-[#FBBF24]">{signalStrength}%</span>
                  </p>
                  <div className="mt-1.5 h-1.5 w-full bg-white/15">
                    <div
                      className={`h-full transition-[width] duration-100 ${
                        signalStrength >= 90 ? 'bg-[#DC2626]' : 'bg-[#D97706]'
                      }`}
                      style={{ width: `${signalStrength}%` }}
                    />
                  </div>
                </div>
              </div>

              {/* Authentic backlit analog frequency dial scale & glowing needle */}
              <div
                aria-hidden="true"
                className="ui-osd relative mt-4 border border-white/15 bg-[#090806]/90 px-3 py-2"
              >
                <div className="flex items-center justify-between text-[10px] text-[#A39D93] tabular-nums">
                  <span>76</span>
                  <span>78</span>
                  <span>80</span>
                  <span>82</span>
                  <span>84</span>
                  <span>86</span>
                  <span>88</span>
                  <span>90</span>
                </div>
                <div className="mt-1.5 flex items-center justify-between opacity-35">
                  {Array.from({ length: 29 }).map((_, i) => (
                    <span
                      key={i}
                      className={`w-px bg-[#F5E6C8] ${i % 4 === 0 ? 'h-2.5' : 'h-1.5'}`}
                    />
                  ))}
                </div>
                <div
                  className="pointer-events-none absolute top-1 bottom-1 w-0.5 bg-[#EF4444] shadow-[0_0_8px_rgba(239,68,68,0.9)]"
                  style={{
                    left: `calc(${((freq - 76) / 14) * 100}% * 0.92 + 4%)`,
                  }}
                />
              </div>
            </div>
          </div>

          <div className="space-y-4 p-4 sm:p-5">
            <label className="block">
              <span className="jp-phrase text-xs font-medium text-[#C7C1B7]">
                ダイヤルを動かして電波を合わせる（76.0〜90.0 MHz）
              </span>
              <input
                type="range"
                min={76.0}
                max={90.0}
                step={0.1}
                value={freq}
                disabled={lockedFinal}
                onChange={(e) => handleTune(Number(e.target.value))}
                aria-label="ラジオ周波数ダイヤル"
                className="mt-3 h-2 w-full cursor-pointer accent-[#B91C1C]"
              />
            </label>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <span className="text-xs text-[#9E988E]">
                同調が上がると音声が入ります
              </span>
              <button
                type="button"
                aria-expanded={showHints}
                onClick={() => setShowHints((v) => !v)}
                className="inline-flex items-center gap-1.5 whitespace-nowrap border border-white/15 bg-[#141418] px-3 py-1.5 text-xs font-medium text-[#C7C1B7] transition-colors duration-150 hover:border-white/40 hover:text-white"
              >
                <HelpCircle className="h-3.5 w-3.5 text-[#FCA5A5]" aria-hidden="true" />
                <span>{showHints ? 'ヒントを閉じる' : 'ヒント'}</span>
              </button>
            </div>

            {showHints && (
              <div className="flex flex-wrap items-center gap-2 border-t border-white/10 pt-3">
                {STATIONS.map((station) => {
                  const captured = capturedIds.includes(station.id);
                  const locked = station.id === 'room' && !firstTwoCaptured;
                  return (
                    <button
                      key={station.id}
                      type="button"
                      disabled={lockedFinal || locked}
                      onClick={() => handleTune(station.freq)}
                      className={`ui-osd inline-flex items-center gap-1.5 whitespace-nowrap border px-3 py-1.5 text-xs font-medium tabular-nums transition-colors duration-150 disabled:opacity-45 ${
                        captured
                          ? 'border-[#991B1B] bg-[#7F1D1D]/30 text-[#FCA5A5]'
                          : 'border-white/15 bg-[#0B0B0D] text-[#C7C1B7] hover:border-white/40 hover:text-white'
                      }`}
                    >
                      <Radio className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>
                        {locked ? '87〜90 MHz帯（要2局）' : `${station.freq.toFixed(1)} MHz`}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Live broadcast transcript & intercepted log */}
        <div className="flex flex-col justify-between gap-6 border border-white/12 bg-[#121216] p-6">
          <div>
            <p className="ui-osd text-xs font-semibold text-[#FCA5A5]">
              {earlyWarning
                ? '微弱な電波 · 音声混入'
                : matchedStation
                  ? matchedStation.label
                  : '砂嵐のみ'}
            </p>
            <p
              className={`jp-phrase mt-4 min-h-[112px] leading-relaxed ${
                earlyWarning || matchedStation
                  ? 'text-lg text-[#FAF7F2]'
                  : 'text-sm text-[#9E988E]'
              }`}
            >
              {earlyWarning
                ? `「${earlyWarning}」`
                : matchedStation
                  ? `「${matchedStation.transcript}」`
                  : 'ザァ……ザザッ……微かな呼吸音のようなノイズだけが流れている。'}
            </p>
          </div>

          <div className="border-t border-white/10 pt-5">
            <p className="text-sm font-semibold text-[#EAE6DF]">傍受ログ</p>
            <ul className="mt-3 space-y-3 text-sm text-[#A39D93]">
              {STATIONS.map((station) => {
                const done = capturedIds.includes(station.id);
                return (
                  <li key={station.id} className="leading-relaxed">
                    <span className={done ? 'text-[#EAE6DF]' : 'text-[#7F7970]'}>
                      {done ? `【傍受済】${station.label}` : `【未受信】${station.bandHint}`}
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      </div>

      <ScareOverlay
        visible={scareVisible}
        intensity={intensity}
        variant="radio-signal"
        headline="発信元は、この部屋の中です"
        subline="古い受信機のコードは最初から抜けていました。ノイズの奥で繰り返されていた「404」だけが、まだ耳に残っています。"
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
