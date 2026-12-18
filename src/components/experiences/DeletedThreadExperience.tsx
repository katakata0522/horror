import { useEffect, useRef, useState } from 'react';
import { Image as ImageIcon } from 'lucide-react';
import { HORROR_ASSETS } from '../../data/assets';
import type { ExperienceContinuationProps, ScareIntensity } from '../../types/horror';
import { formatMidnightClock } from '../../utils/archiveLogic';
import { soundEngine } from '../../utils/soundEngine';
import { ScareOverlay } from '../ScareOverlay';
import { VhsCanvasOverlay } from '../VhsCanvasOverlay';

interface DeletedThreadExperienceProps extends ExperienceContinuationProps {
  intensity: ScareIntensity;
  onComplete: () => void;
  onExit: () => void;
}

interface ThreadPost {
  num: number;
  author: string;
  idTag: string;
  date: string;
  body: string;
  corrupted?: boolean;
  hasAttachment?: boolean;
}

const GHOST_MESSAGE = 'うしろにいるよ。ふりむいて。404。';

export function DeletedThreadExperience({
  intensity,
  onComplete,
  onExit,
  nextExperienceLabel,
  onNextExperience,
  relatedStoryTitle,
  onOpenRelatedStory,
}: DeletedThreadExperienceProps) {
  const [clock] = useState(() => formatMidnightClock());
  const [revealedCount, setRevealedCount] = useState(4);
  const [viewerCount, setViewerCount] = useState(1);
  const [draftReply, setDraftReply] = useState('');
  const [hijacking, setHijacking] = useState(false);
  const [hijackedPostAdded, setHijackedPostAdded] = useState(false);
  const [attachmentOpened, setAttachmentOpened] = useState(false);
  const [scareVisible, setScareVisible] = useState(false);

  const timersRef = useRef<number[]>([]);

  const clearAllTimers = () => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  };

  useEffect(() => {
    return () => clearAllTimers();
  }, []);

  const basePosts: ThreadPost[] = [
    {
      num: 1,
      author: '名無しの閲覧者',
      idTag: 'ID:8kPq09xA',
      date: '2004/08/19(木) 01:42:11',
      body: '実家の押し入れ片付けてたら、昔のフロッピーにURL書いた付箋が貼ってあった。開いてみたら白背景に女の後ろ姿だけ置いてある個人サイトだったんだけど、これ知ってる奴いる？',
    },
    {
      num: 2,
      author: '名無しの閲覧者',
      idTag: 'ID:mR2nL7v0',
      date: '2004/08/19(木) 01:46:03',
      body: 'それ、何年か前に「リロードするたび振り向く」って噂になって消えたサイトの跡地じゃね？もうプロバイダごと死んでるはずだろ',
    },
    {
      num: 3,
      author: '名無しの閲覧者',
      idTag: 'ID:w9Xc41dE',
      date: '2004/08/19(木) 01:51:28',
      body: '>>1 まだ開いてるなら今すぐ落とせ。そこのカウンター、自分のアクセスだけじゃなくて「今見てる人数」が出るんだろ。増えたらヤバいぞ',
    },
    {
      num: 4,
      author: '名無しの閲覧者',
      idTag: 'ID:8kPq09xA',
      date: '2004/08/19(木) 02:03:54',
      body: '>>1 だけどブラウザの×が効かない。タスクマネージャも開かない。画面の上に「いま見ている人数：2人」って出てる。俺の部屋ひとりなのに、後ろでイスがきしんだ',
    },
    {
      num: 5,
      author: '管理人（削除済）',
      idTag: 'ID:00000404',
      date: `本日 ${clock}:00`,
      body: '平成十六年に消したはずのスレを、どうして今開いているんですか。まだ戻れますよ。……たぶん。',
      corrupted: true,
    },
    {
      num: 6,
      author: 'そこにいるよ',
      idTag: 'ID:SAME_ROOM',
      date: `本日 ${clock}:04`,
      body: '下まで読んでくれてありがとう。画面をスクロールしてる指、ずっと見えてたよ。最後に置いた写真、開いて。',
      corrupted: true,
      hasAttachment: true,
    },
  ];

  const posts: ThreadPost[] = hijackedPostAdded
    ? [
        ...basePosts,
        {
          num: 7,
          author: 'あなた（自動書き込み）',
          idTag: 'ID:LOCALHOST',
          date: `たった今 ${clock}`,
          body: GHOST_MESSAGE,
          corrupted: true,
        },
      ]
    : basePosts;

  const handleLoadMore = () => {
    soundEngine.playCameraClick();
    setRevealedCount((prev) => Math.max(prev, basePosts.length));
    setViewerCount(2);
    soundEngine.playEerieKnock(3);
  };

  const replyUnlocked = revealedCount >= basePosts.length;

  /**
   * Classic cursed BBS gimmick: trying to type/submit into the 2ch reply box
   * gets hijacked by ghost auto-typing keystroke by keystroke (only after loading continuation posts).
   */
  const startGhostReplyHijack = () => {
    if (!replyUnlocked || hijacking || hijackedPostAdded) return;
    setHijacking(true);
    setDraftReply('');
    setViewerCount(2);

    const chars = Array.from(GHOST_MESSAGE);
    chars.forEach((ch, idx) => {
      const t = window.setTimeout(() => {
        soundEngine.playKeyGhostTap();
        setDraftReply((prev) => prev + ch);
      }, (idx + 1) * 95);
      timersRef.current.push(t);
    });

    const finishTimer = window.setTimeout(() => {
      soundEngine.playAnalogGlitchTear();
      setHijacking(false);
      setHijackedPostAdded(true);
      setRevealedCount(basePosts.length + 1);
      setDraftReply('');
    }, (chars.length + 4) * 95);
    timersRef.current.push(finishTimer);
  };

  const handleOpenAttachment = () => {
    if (attachmentOpened) return;
    setAttachmentOpened(true);
    setViewerCount(2);
    soundEngine.playAnalogGlitchTear();
    const t = window.setTimeout(() => {
      setScareVisible(true);
      onComplete();
    }, 1450);
    timersRef.current.push(t);
  };

  const handleReplay = () => {
    clearAllTimers();
    setRevealedCount(4);
    setViewerCount(1);
    setDraftReply('');
    setHijacking(false);
    setHijackedPostAdded(false);
    setAttachmentOpened(false);
    setScareVisible(false);
  };

  const visiblePosts = posts.slice(0, revealedCount);
  const isCorruptedStage = revealedCount > 4 || hijackedPostAdded;

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-5">
      {/* Authentic 2004 Japanese BBS past-log archive header (zero garbled image text) */}
      <div className="overflow-hidden border border-white/15 bg-[#0F1013]">
        <div className="ui-win98 flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-[#18181D] px-4 py-2 text-xs text-[#9E988E] tabular-nums">
          <span className="truncate">
            http://occult.2ch.net/test/read.cgi/occult/1092847331/
          </span>
          <span
            data-testid="bbs-viewer-count"
            className={`shrink-0 font-semibold ${
              viewerCount > 1 ? 'text-[#FCA5A5]' : 'text-[#C7C1B7]'
            }`}
          >
            いま見ている人数：{viewerCount}人
            {viewerCount > 1 ? '（同一回線あり）' : ''}
          </span>
        </div>

        <div className="relative px-5 py-6 sm:px-6">
          <VhsCanvasOverlay
            mode={isCorruptedStage ? 'crimson' : 'subtle'}
            className="absolute inset-0 z-0 opacity-45"
          />
          <div className="relative z-10">
            <h2 className="font-display text-2xl tracking-[0.04em] text-[#FAF7F2] sm:text-3xl">
              旧掲示板・消されたスレ
            </h2>
            <p className="ui-win98 mt-2 text-sm text-[#D6D0C6]">
              実家の押し入れから出た平成十六年のURLを踏んだ件（dat落ち過去ログ）
            </p>
          </div>
        </div>
      </div>

      {/* Classic 2004 2ch-style BBS thread surface */}
      <div className="divide-y divide-white/10 border border-white/15 bg-[#121215]">
        {visiblePosts.map((post) => (
          <article
            key={post.num}
            className={`px-5 py-5 sm:px-6 ${
              post.corrupted ? 'bg-[#1D080A]/92' : 'ui-win98'
            }`}
          >
            <div className="ui-win98 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#A39D93] tabular-nums">
              <span
                className={
                  post.corrupted
                    ? 'font-bold text-[#FCA5A5]'
                    : 'font-semibold text-[#86EFAC]'
                }
              >
                {post.num} ：{post.author}
              </span>
              <span>{post.date}</span>
              <span className="text-[#8A847A]">{post.idTag}</span>
            </div>
            <p
              className={`mt-2.5 text-sm leading-relaxed sm:text-[15px] ${
                post.corrupted ? 'font-serif text-[#FAF7F2]' : 'text-[#DDD8CF]'
              }`}
            >
              {post.body}
            </p>

            {post.hasAttachment && (
              <div className="mt-4">
                {!attachmentOpened ? (
                  <button
                    type="button"
                    onClick={handleOpenAttachment}
                    className={`ui-win98 inline-flex items-center gap-2 border px-4 py-2.5 text-xs font-semibold text-[#FAF7F2] transition-colors duration-150 ${
                      hijackedPostAdded
                        ? 'border-[#EF4444] bg-[#7F1D1D] shadow-[0_0_20px_rgba(220,38,38,0.45)] hover:bg-[#991B1B]'
                        : 'border-[#DC2626]/65 bg-[#450A0A]/80 hover:bg-[#7F1D1D]'
                    }`}
                  >
                    <ImageIcon className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>添付画像を開く（archive_2004_0819.jpg）</span>
                  </button>
                ) : (
                  <div className="relative mt-2 max-w-sm overflow-hidden border border-[#DC2626]/70 bg-black">
                    <img
                      src={HORROR_ASSETS.bbsPhoto2004}
                      alt="2004年のデジカメで撮影された暗いパソコンデスクと椅子の背後に立つ蒼白い女"
                      referrerPolicy="no-referrer"
                      className="animate-dialup-reveal aspect-[4/3] w-full object-cover object-center contrast-110"
                    />
                    <p className="ui-win98 border-t border-[#DC2626]/40 bg-[#1B0709] px-3 py-1.5 text-xs text-[#FCA5A5] tabular-nums">
                      画像展開中…… 同期完了（接続元：2）
                    </p>
                  </div>
                )}
              </div>
            )}
          </article>
        ))}
      </div>

      {revealedCount < basePosts.length && (
        <div className="flex justify-center pt-1">
          <button
            type="button"
            onClick={handleLoadMore}
            className="ui-win98 border border-white/20 bg-[#141418] px-6 py-3 text-sm font-medium text-[#EAE6DF] transition-colors duration-150 hover:border-[#DC2626] hover:bg-[#1B0A0C]"
          >
            削除された続きのレスを読む（2件）
          </button>
        </div>
      )}

      {/* Classic 2ch reply box with ghost auto-typing hijack (unlocked after loading continuation) */}
      <div className="ui-win98 border border-white/12 bg-[#141418] p-5 sm:p-6">
        <p className="text-xs font-semibold text-[#C7C1B7]">
          {replyUnlocked
            ? 'スレッドへ書き込む（過去ログ倉庫・書き込み停止中）'
            : 'スレッドへ書き込む（続きのレス読み込み待ち）'}
        </p>
        <div className="mt-3 flex flex-col gap-3 sm:flex-row">
          <input
            type="text"
            value={draftReply}
            readOnly={!replyUnlocked || hijacking || hijackedPostAdded}
            disabled={!replyUnlocked || hijackedPostAdded}
            onFocus={startGhostReplyHijack}
            onChange={() => {
              if (replyUnlocked && !hijacking && !hijackedPostAdded) {
                startGhostReplyHijack();
              }
            }}
            aria-label="掲示板への返信入力欄"
            placeholder={
              !replyUnlocked
                ? '先に上の「削除された続きのレスを読む」を開いてください'
                : hijackedPostAdded
                  ? '書き込みが自動で送信されました……上の添付画像を確認してください'
                  : 'ここに返信を入力してみる……'
            }
            className="flex-1 border border-white/15 bg-[#0B0B0D] px-3.5 py-2.5 text-sm text-[#FAF7F2] placeholder:text-[#7E7970] focus:border-[#DC2626] focus:outline-none disabled:cursor-not-allowed disabled:opacity-55"
          />
          <button
            type="button"
            disabled={!replyUnlocked || hijacking || hijackedPostAdded}
            onClick={startGhostReplyHijack}
            className="whitespace-nowrap border border-white/20 bg-[#1C1C22] px-5 py-2.5 text-xs font-semibold text-[#EAE6DF] transition-colors duration-150 hover:border-[#DC2626] hover:bg-[#7F1D1D] hover:text-white disabled:cursor-not-allowed disabled:opacity-45"
          >
            {hijacking ? '入力中……' : hijackedPostAdded ? '送信済み' : '書き込む'}
          </button>
        </div>
      </div>

      <ScareOverlay
        visible={scareVisible}
        intensity={intensity}
        variant="bsod-corrupt"
        headline="いま見ている人数：2人"
        subline="過去ログの最終更新が、たった今の時刻に書き換わりました。今、同じ画面を後ろから覗いている誰かがいます。"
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
