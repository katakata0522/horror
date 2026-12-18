import { useEffect, useRef, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { HORROR_ASSETS } from '../../data/assets';
import type {
  ExperienceContinuationProps,
  ScareIntensity,
  ScareVariant,
  TrainEndingId,
} from '../../types/horror';
import { TOTAL_TRAIN_ENDINGS } from '../../utils/archiveLogic';
import { soundEngine } from '../../utils/soundEngine';
import { ScareOverlay } from '../ScareOverlay';
import { VhsCanvasOverlay } from '../VhsCanvasOverlay';

interface CursedTrainExperienceProps extends ExperienceContinuationProps {
  intensity: ScareIntensity;
  discoveredEndings: readonly TrainEndingId[];
  onRecordEnding: (endingId: TrainEndingId) => void;
  onComplete: () => void;
  onExit: () => void;
}

interface TrainNode {
  id: string;
  timeLabel: string;
  sceneImage: string;
  sceneAlt: string;
  sceneFilter?: string;
  narrative: string;
  choices?: ReadonlyArray<{ label: string; nextId: string }>;
  endingId?: TrainEndingId;
  endingTitle?: string;
  endingSummary?: string;
  triggerScare?: boolean;
  scareVariant?: ScareVariant;
  scareImageSrc?: string;
  scareHeadline?: string;
  scareSubline?: string;
}

interface TrainEndingMeta {
  id: TrainEndingId;
  numeral: string;
  title: string;
}

const TRAIN_ENDING_CATALOG: readonly TrainEndingMeta[] = [
  { id: 'ending-escape-car', numeral: '一', title: '車内生還' },
  { id: 'ending-escape-tracks', numeral: '二', title: '霧の向こうからの生還' },
  { id: 'ending-confront-woman', numeral: '三', title: '四〇四番ホームへの案内' },
  { id: 'ending-attendant', numeral: '四', title: '改札の向こう側' },
  { id: 'ending-look-back', numeral: '五', title: '振り返った代償' },
];

const TRAIN_SCRIPT: Record<string, TrainNode> = {
  start: {
    id: 'start',
    timeLabel: '00:48 · 車内停車中',
    sceneImage: HORROR_ASSETS.trainInterior,
    sceneAlt: '深夜の無人車両の通路と濡れた窓ガラス',
    sceneFilter: 'brightness-90 contrast-110',
    narrative:
      '終電でいつの間にか眠っていた。ふと寒気で目を覚ますと、ドアが開いたまま電車が止まっている。乗客は一人もいない。濡れた駅名標の文字が剥がれかけていて、「黒淵口」とだけ読めた。',
    choices: [
      { label: 'ホームへ降りて時刻表と改札を確かめる', nextId: 'platform' },
      { label: '車内に残ったまま発車を待つ', nextId: 'stay_car' },
    ],
  },
  platform: {
    id: 'platform',
    timeLabel: '00:52 · 無人駅ホーム',
    sceneImage: HORROR_ASSETS.midnightStation,
    sceneAlt: '濃い霧に包まれた無人駅黒淵口の濡れたホーム',
    sceneFilter: 'brightness-90',
    narrative:
      '濡れたコンクリートへ一歩降りた途端、後ろのドアが音もなく閉まった。電車はヘッドライトを消したまま、霧の奥へ滑り込んで見えなくなる。待合室の古い公衆電話がジリリ、と一度だけ鳴り、暗い改札の影に駅員らしい人影が立っていた。',
    choices: [
      { label: '待合室の公衆電話の受話器を取る', nextId: 'payphone' },
      { label: '改札の人影に近づいて道を聞く', nextId: 'attendant' },
      { label: 'どちらも無視して線路沿いの砂利道を歩く', nextId: 'tracks' },
    ],
  },
  payphone: {
    id: 'payphone',
    timeLabel: '00:55 · 待合室の公衆電話',
    sceneImage: HORROR_ASSETS.payphoneRain,
    sceneAlt: '深夜の雨に濡れてぼんやり光る古い公衆電話ボックス',
    sceneFilter: 'brightness-85 contrast-115',
    narrative:
      '冷たく湿った受話器を耳に当てると、激しい砂嵐の奥から嗄れた男の声が聞こえた。「……おい、まだ間に合う。改札の奴には近づくな。線路沿いに北へ歩け。絶対に後ろを見るな。……あ、そっちのベンチの下、誰かいるぞ、走れ！」',
    choices: [
      { label: '受話器を落として線路沿いを走り出す', nextId: 'tracks' },
      { label: '念のため改札の方を確かめてから行く', nextId: 'attendant' },
    ],
  },
  stay_car: {
    id: 'stay_car',
    timeLabel: '00:54 · 暗い車両の奥',
    sceneImage: HORROR_ASSETS.trainInterior,
    sceneAlt: '蛍光灯が暗く沈み、向かいの足元に水たまりが広がる車内',
    sceneFilter: 'brightness-75 contrast-135 saturate-75',
    narrative:
      '降りない方がいいと判断して、元の席へ腰を下ろした。蛍光灯が一度だけジジッと消え、点き直した瞬間、さっきまで空だった向かいの座席に、びしょ濡れの黒いコートを着た女が俯いて座っていた。足元の床に、暗い水たまりが広がっている。',
    choices: [
      { label: '目を合わせず先頭車両の運転室へ向かう', nextId: 'conductor_cab' },
      { label: '「ここはどこですか」と声をかける', nextId: 'confront_woman' },
    ],
  },
  conductor_cab: {
    id: 'conductor_cab',
    timeLabel: '00:59 · 先頭車両の連結扉',
    sceneImage: HORROR_ASSETS.trainInterior,
    sceneAlt: '無人の運転室へ続く暗い先頭車両の通路',
    sceneFilter: 'brightness-70 contrast-145 grayscale-[0.35]',
    narrative:
      '隣の車両へ駆け込み、振り返らずに連結扉を閉めた。運転室を覗き込むと、座席は空なのに速度計の針だけが 40 km/h を指したまま揺れている。非常用ドアコックの横に、乾ききっていない赤ペンで「404番線に入るな」と走り書きがあった。',
    choices: [
      { label: '何も触らず、座席で目を固く閉じて耐える', nextId: 'escape_car' },
      { label: '乗務員室の曇りガラスをノックして確かめる', nextId: 'confront_woman' },
    ],
  },
  attendant: {
    id: 'attendant',
    timeLabel: '00:57 · 改札前',
    sceneImage: HORROR_ASSETS.midnightStation,
    sceneAlt: '霧の奥に沈む暗い改札口と無人ホーム',
    sceneFilter: 'brightness-65 contrast-150 grayscale',
    narrative:
      '近づくと、駅員の制服に見えたのは川底の泥のように濡れた古い外套だった。帽子の下から女の低い声が漏れる。「切符を拝見します。……ああ、もう片道分しかお持ちでないですね」。ゆっくりと、顎の先まで真っ白な顔が上がった。',
    endingId: 'ending-attendant',
    endingTitle: '結末 四：改札の向こう側',
    endingSummary:
      '翌朝、始発の運転士が見つけたのは、無人駅の濡れたベンチに置かれたままのあなたのスマートフォンだけだった。',
    triggerScare: true,
    scareVariant: 'station-fog',
    scareHeadline: '片道分しか、お持ちでないですね',
    scareSubline:
      '霧の改札をくぐった先には、もう元の路線の線路は続いていませんでした。ベンチにはあなたの携帯だけが残っています。',
  },
  tracks: {
    id: 'tracks',
    timeLabel: '01:09 · 霧の線路沿い',
    sceneImage: HORROR_ASSETS.tunnelMirror,
    sceneAlt: '霧に覆われた深夜の線路脇の暗い道とカーブミラー',
    sceneFilter: 'brightness-80 contrast-125',
    narrative:
      '後ろから、濡れた砂利を踏みしめる足音が一定の速さでついてくる。自分の足音より、わずかに歩幅が広い。手の中のスマホが一度震え、登録していない番号から「振り返るな」とだけ届いた。霧の向こうに、踏切の赤い警告灯がぼんやり滲んでいる。',
    choices: [
      { label: '息を止めて踏切の光まで走り抜ける', nextId: 'escape_end' },
      { label: 'すぐ後ろの足音を一瞬だけ振り返る', nextId: 'look_back_end' },
    ],
  },
  escape_car: {
    id: 'escape_car',
    timeLabel: '01:05 · いつもの路線',
    sceneImage: HORROR_ASSETS.trainInterior,
    sceneAlt: '静まり返った深夜の車内',
    sceneFilter: 'brightness-95 contrast-105',
    narrative:
      '耳を塞いで数十秒ほど耐えると、聞き慣れた最寄り駅のアナウンスが車内に流れた。窓の外には深夜営業のコンビニの明かりが見える。ほっとしてスマホの画面を点けると、時計は二時間進んでいた。',
    endingId: 'ending-escape-car',
    endingTitle: '結末 一：車内生還（降車確認・未完了）',
    endingSummary:
      '見慣れたホームへ降り立つことはできた。ただ、乗換案内の履歴から「黒淵口」の文字だけが、何度消しても戻ってくる。',
    triggerScare: false,
  },
  confront_woman: {
    id: 'confront_woman',
    timeLabel: '01:01 · 終着駅への線路',
    sceneImage: HORROR_ASSETS.trainInterior,
    sceneAlt: '赤暗く沈んだ深夜の車内',
    sceneFilter: 'sepia-[0.3] hue-rotate-[-45deg] saturate-150 brightness-65 contrast-150',
    narrative:
      '声をかけた瞬間、車内の電光掲示板が真っ赤に乱れた。長い黒髪の隙間から、瞬きをしない目がじっとこちらを見上げる。「やっと降りてくれるんですね。次は四〇四番ホームです」。',
    endingId: 'ending-confront-woman',
    endingTitle: '結末 三：四〇四番ホームへの案内',
    endingSummary: '扉が閉まる音と同時に車内灯が落ち、終電は地図にない闇の区間へ消えていった。',
    triggerScare: true,
    scareVariant: 'station-fog',
    scareHeadline: '次は、四〇四番ホームです',
    scareSubline:
      '車内灯が落ちた瞬間、向かいの座席にいたはずの女は、もうあなたのすぐ隣に座っていました。',
  },
  escape_end: {
    id: 'escape_end',
    timeLabel: '01:18 · 県道の踏切',
    sceneImage: HORROR_ASSETS.tunnelMirror,
    sceneAlt: '霧が晴れ始めた深夜の県道沿いの踏切',
    sceneFilter: 'brightness-95 contrast-105',
    narrative:
      '踏切の遮断機をくぐり抜けた瞬間、対向車のヘッドライトが視界を白く照らし、背後の足音がぷつりと止んだ。拾ってくれたタクシーの運転手は、バックミラー越しに黙って首を振り、「また黒淵口から歩いてきたのか」と小さく呟いた。',
    endingId: 'ending-escape-tracks',
    endingTitle: '結末 二：霧の向こうからの生還',
    endingSummary:
      '振り返らなかった判断だけが命を繋いだ。玄関で靴を脱ぐと、靴底に赤黒い泥がびっしりこびり付いていた。',
    triggerScare: false,
  },
  look_back_end: {
    id: 'look_back_end',
    timeLabel: '01:11 · 線路のカーブ',
    sceneImage: HORROR_ASSETS.tunnelMirror,
    sceneAlt: '深い霧に沈む深夜のカーブとすぐ背後の闇',
    sceneFilter: 'brightness-60 contrast-155 grayscale',
    narrative:
      'ほんの一瞬だけ、肩越しに後ろを見てしまった。霧の向こうではなかった。すぐ鼻先、吐く息が触れる距離に、濡れた長い黒髪と真っ白な顔がぴたりと並んでいた。',
    endingId: 'ending-look-back',
    endingTitle: '結末 五：振り返った代償',
    endingSummary:
      '「後ろを振り返らずにお降りください」という放送の意味を、その瞬間に思い出した。',
    triggerScare: true,
    scareVariant: 'apparition',
    scareImageSrc: HORROR_ASSETS.cursedFaceFlash,
    scareHeadline: '振り返りましたね',
    scareSubline:
      'すぐ肩越しに並んでいた濡れた黒髪と真っ白な顔。目を合わせた瞬間、背後の足音はぴたりと止まっていました。',
  },
};

export function CursedTrainExperience({
  intensity,
  discoveredEndings,
  onRecordEnding,
  onComplete,
  onExit,
  nextExperienceLabel,
  onNextExperience,
  relatedStoryTitle,
  onOpenRelatedStory,
}: CursedTrainExperienceProps) {
  const [nodeId, setNodeId] = useState<string>('start');
  const [history, setHistory] = useState<TrainNode[]>([TRAIN_SCRIPT.start]);
  const [scareVisible, setScareVisible] = useState(false);
  const timerRef = useRef<number | null>(null);
  const latestEntryRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, []);

  useEffect(() => {
    if (history.length > 1) {
      latestEntryRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }, [history.length]);

  const currentNode = TRAIN_SCRIPT[nodeId];

  const handleChoose = (nextId: string) => {
    if (scareVisible || !currentNode.choices) return;
    const nextNode = TRAIN_SCRIPT[nextId];
    if (!nextNode) return;
    soundEngine.playCameraClick();
    setNodeId(nextId);
    setHistory((prev) => [...prev, nextNode]);

    if (nextId === 'payphone') {
      soundEngine.playStaticBurst(0.28, 0.09);
    } else if (nextId === 'platform') {
      soundEngine.playPhoneRing();
    } else if (nextId === 'conductor_cab') {
      soundEngine.playEerieKnock(2);
    }

    if (nextNode.endingTitle && nextNode.endingId) {
      onRecordEnding(nextNode.endingId);
      if (nextNode.triggerScare) {
        soundEngine.playWhisperSweep();
        if (timerRef.current) window.clearTimeout(timerRef.current);
        timerRef.current = window.setTimeout(() => {
          setScareVisible(true);
          onComplete();
        }, 1250);
      } else {
        soundEngine.playHeartbeat();
        onComplete();
      }
    } else {
      soundEngine.playHeartbeat();
    }
  };

  const handleReplay = () => {
    if (timerRef.current) window.clearTimeout(timerRef.current);
    setNodeId('start');
    setHistory([TRAIN_SCRIPT.start]);
    setScareVisible(false);
  };

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-5">
      <div className="flex flex-wrap items-baseline justify-between gap-4 border-b border-white/10 pb-4">
        <div>
          <h2 className="font-display text-2xl tracking-[0.04em] text-[#FAF7F2] sm:text-3xl">
            終電・黒淵口駅
          </h2>
          <p className="mt-1 text-sm text-[#A39D93] tabular-nums">
            深夜停車記録 · 確認済みの結末{' '}
            <span className="text-[#EAE6DF]">
              {discoveredEndings.length} / {TOTAL_TRAIN_ENDINGS}
            </span>
          </p>
        </div>
        <span className="tabular-nums text-xs text-[#FCA5A5]">
          {currentNode.timeLabel}
        </span>
      </div>

      {/* Persistent split stage: sticky visual + 5-ending tracker on desktop, compact visible scene on mobile */}
      <div className="grid gap-5 lg:grid-cols-[0.92fr_1.08fr] lg:items-start lg:gap-7">
        <div className="space-y-4 lg:sticky lg:top-24">
          <div className="relative overflow-hidden border border-white/15 bg-[#08090B]">
            <img
              key={currentNode.id}
              src={currentNode.sceneImage}
              alt={currentNode.sceneAlt}
              referrerPolicy="no-referrer"
              className={`animate-slow-creep aspect-[16/9] w-full object-cover object-center transition-[filter] duration-700 lg:aspect-[4/3] ${
                currentNode.sceneFilter ?? 'brightness-90'
              }`}
            />
            <VhsCanvasOverlay
              mode={currentNode.triggerScare ? 'heavy' : 'subtle'}
              className="absolute inset-0 z-10 opacity-65"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0B0B0D]/90 via-transparent to-transparent"
            />
            <p className="pointer-events-none absolute inset-x-0 bottom-2.5 z-20 px-4 text-xs text-[#D6D0C6] tabular-nums">
              {currentNode.timeLabel}
            </p>
          </div>

          {/* 5-Ending discovery tracker */}
          <div className="border border-white/10 bg-[#101014] p-4">
            <div className="flex items-center justify-between text-xs text-[#A39D93] tabular-nums">
              <span className="font-medium text-[#EAE6DF]">分岐記録（全{TOTAL_TRAIN_ENDINGS}種）</span>
              <span>
                {discoveredEndings.length} / {TOTAL_TRAIN_ENDINGS}
              </span>
            </div>
            <ul className="mt-3 space-y-1.5 text-xs">
              {TRAIN_ENDING_CATALOG.map((item) => {
                const unlocked = discoveredEndings.includes(item.id);
                return (
                  <li
                    key={item.id}
                    className={`flex items-center justify-between gap-3 border-b border-white/6 pb-1.5 last:border-b-0 last:pb-0 ${
                      unlocked ? 'text-[#EAE6DF]' : 'text-[#736E66]'
                    }`}
                  >
                    <span>結末 {item.numeral}</span>
                    <span className="truncate">{unlocked ? item.title : '？？？'}</span>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>

        {/* Narrative log & branching choices */}
        <div className="space-y-4 border border-white/12 bg-[#121216] p-5 sm:p-6">
        {history.map((entry, idx) => {
          const isLatest = idx === history.length - 1;
          return (
            <div
              key={`${entry.id}-${idx}`}
              ref={isLatest ? latestEntryRef : undefined}
              className={idx > 0 ? 'border-t border-white/10 pt-4' : ''}
            >
              <p className="text-xs text-[#9E988E] tabular-nums">{entry.timeLabel}</p>
              <p
                className={`mt-2 leading-[1.95] ${
                  isLatest
                    ? 'text-base text-[#FAF7F2] sm:text-[17px]'
                    : 'text-sm text-[#9E988E]'
                }`}
              >
                {entry.narrative}
              </p>
            </div>
          );
        })}

        {/* Branching choices or ending summary */}
        {currentNode.choices ? (
          <div className="grid gap-3 border-t border-white/10 pt-5 sm:grid-cols-2">
            {currentNode.choices.map((choice) => (
              <button
                key={choice.nextId}
                type="button"
                onClick={() => handleChoose(choice.nextId)}
                className="border border-white/20 bg-[#0B0B0D] px-5 py-3.5 text-left text-sm font-semibold text-[#FAF7F2] transition-colors duration-150 hover:border-[#DC2626] hover:bg-[#1B090B]"
              >
                {choice.label}
              </button>
            ))}
          </div>
        ) : (
          <div className="border-t border-[#991B1B]/45 bg-[#17090B] p-5">
            <p className="font-display text-xl tracking-[0.04em] text-[#FAF7F2]">
              {currentNode.endingTitle}
            </p>
            <p className="jp-phrase mt-2 text-sm leading-relaxed text-[#D6D0C6]">
              {currentNode.endingSummary}
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-2.5 sm:gap-3">
              <button
                type="button"
                onClick={handleReplay}
                className="bg-[#9F1219] px-5 py-2 text-xs font-semibold text-[#FAF7F2] transition-colors duration-150 hover:bg-[#B91C1C]"
              >
                もう一度
              </button>
              {onNextExperience && (
                <button
                  type="button"
                  onClick={onNextExperience}
                  className="inline-flex items-center gap-1.5 border border-white/25 px-4 py-2 text-xs font-medium text-[#EAE6DF] transition-colors duration-150 hover:border-white/50 hover:text-white"
                >
                  <span>次の記録へ</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              )}
              <button
                type="button"
                onClick={onExit}
                className="border border-white/15 px-4 py-2 text-xs font-medium text-[#C7C1B7] transition-colors duration-150 hover:border-white/40 hover:text-white"
              >
                一覧へ戻る
              </button>
            </div>
            {onOpenRelatedStory && relatedStoryTitle && (
              <div className="mt-4 border-t border-white/10 pt-3">
                <button
                  type="button"
                  onClick={onOpenRelatedStory}
                  className="jp-phrase inline-flex items-center gap-1.5 text-xs text-[#D6D0C6] underline decoration-white/30 underline-offset-4 transition-colors duration-150 hover:text-[#FCA5A5] hover:decoration-[#FCA5A5]"
                >
                  <span>関連する話：{relatedStoryTitle}</span>
                  <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                </button>
              </div>
            )}
          </div>
        )}
        </div>
      </div>

      <ScareOverlay
        visible={scareVisible}
        intensity={intensity}
        variant={currentNode.scareVariant ?? 'station-fog'}
        imageSrc={currentNode.scareImageSrc}
        headline={currentNode.scareHeadline ?? 'まもなく、黒淵口です'}
        subline={
          currentNode.scareSubline ??
          '振り返らなかった者だけが、元の路線へ戻れると言われています。ホームの霧の奥では、今も誰かが終電を待っています。'
        }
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
