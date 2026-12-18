import { useEffect, useState } from 'react';
import { RotateCcw, X } from 'lucide-react';
import type { ArchiveProgress, ExperienceId, HorrorExperience, HorrorStory } from '../types/horror';
import { TOTAL_TRAIN_ENDINGS, getVisitorRank } from '../utils/archiveLogic';

interface ArchiveRecordModalProps {
  open: boolean;
  progress: ArchiveProgress;
  experiences: readonly HorrorExperience[];
  stories: readonly HorrorStory[];
  onOpenExperience: (id: ExperienceId) => void;
  onOpenStory: (story: HorrorStory) => void;
  onJumpToSecret: () => void;
  onResetProgress: () => void;
  onClose: () => void;
}

export function ArchiveRecordModal({
  open,
  progress,
  experiences,
  stories,
  onOpenExperience,
  onOpenStory,
  onJumpToSecret,
  onResetProgress,
  onClose,
}: ArchiveRecordModalProps) {
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    if (!open) {
      setConfirmReset(false);
      return;
    }
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [open, onClose]);

  if (!open) return null;

  const rank = getVisitorRank(
    progress.completedExperiences.length,
    progress.readStories.length,
    progress.secretUnlocked
  );

  const visibleStories = stories.filter((s) => !s.secretOnly || progress.secretUnlocked);
  const secretStory = stories.find((s) => s.secretOnly);
  const bookmarkedList = visibleStories.filter((s) => progress.bookmarkedStories.includes(s.id));

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="record-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 px-4 py-8 backdrop-blur-xs"
    >
      <div className="max-h-[88vh] w-full max-w-2xl overflow-y-auto border border-white/15 bg-[#121216] p-6 sm:p-8">
        <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-5">
          <div>
            <h2
              id="record-modal-title"
              className="font-display text-2xl tracking-[0.04em] text-[#FAF7F2]"
            >
              あなたの閲覧記録
            </h2>
            <p className="mt-1.5 text-sm text-[#A39D93]">
              閲覧段階：{rank.label} · 閲覧済み{' '}
              <span className="tabular-nums text-[#EAE6DF]">
                {progress.completedExperiences.length}/{experiences.length}
              </span>{' '}
              · 既読怪談{' '}
              <span className="tabular-nums text-[#EAE6DF]">
                {progress.readStories.length}/{visibleStories.length}
              </span>{' '}
              · 黒淵口結末{' '}
              <span className="tabular-nums text-[#EAE6DF]">
                {progress.trainEndings.length}/{TOTAL_TRAIN_ENDINGS}
              </span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="閲覧記録を閉じる"
            className="flex h-9 w-9 items-center justify-center border border-white/15 text-[#A39D93] transition-colors duration-150 hover:border-white/40 hover:text-white"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <p className="mt-5 text-sm leading-relaxed text-[#C7C1B7]">{rank.note}</p>

        {/* Secret 404 dossier status */}
        {secretStory && (
          <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border border-white/10 bg-[#0B0B0D] px-4 py-3.5 text-sm">
            <div>
              <p className="font-medium text-[#EAE6DF]">封鎖記録 404</p>
              <p className="text-xs text-[#9E988E]">
                {progress.secretUnlocked
                  ? '鍵番号「404」で封鎖解除済み'
                  : '未解除（記録の中に残された三桁の番号で開きます）'}
              </p>
            </div>
            {progress.secretUnlocked ? (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenStory(secretStory);
                }}
                className="shrink-0 whitespace-nowrap bg-[#9F1219] px-3.5 py-1.5 text-xs font-semibold text-[#FAF7F2] transition-colors duration-150 hover:bg-[#B91C1C]"
              >
                記録を読む
              </button>
            ) : (
              <button
                type="button"
                onClick={onJumpToSecret}
                className="shrink-0 whitespace-nowrap border border-white/20 px-3.5 py-1.5 text-xs font-medium text-[#EAE6DF] transition-colors duration-150 hover:border-[#DC2626] hover:text-white"
              >
                鍵番号を入力する
              </button>
            )}
          </div>
        )}

        {/* Interactive experience log */}
        <div className="mt-8">
          <h3 className="font-serif text-lg font-bold text-[#EAE6DF]">
            怪異記録の閲覧状況
          </h3>
          <ul className="mt-3 divide-y divide-white/10 border-t border-b border-white/10">
            {experiences.map((exp) => {
              const cleared = progress.completedExperiences.includes(exp.id);
              return (
                <li
                  key={exp.id}
                  className="flex items-center justify-between gap-4 py-3.5 text-sm"
                >
                  <div>
                    <p className="font-medium text-[#EAE6DF]">{exp.title}</p>
                    <p className="text-xs text-[#9E988E]">
                      {cleared ? '最後まで見届けました' : '未閲覧'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenExperience(exp.id);
                    }}
                    className="whitespace-nowrap border border-white/15 px-3.5 py-1.5 text-xs font-medium text-[#EAE6DF] transition-colors duration-150 hover:border-[#DC2626] hover:text-white"
                  >
                    {cleared ? 'もう一度' : '開く'}
                  </button>
                </li>
              );
            })}
          </ul>
        </div>

        {/* Bookmarked stories */}
        <div className="mt-8">
          <h3 className="font-serif text-lg font-bold text-[#EAE6DF]">
            しおりを挟んだ怖い話
          </h3>
          {bookmarkedList.length === 0 ? (
            <p className="mt-3 text-sm text-[#9E988E]">
              まだしおりに保存した話はありません。気になる怪談の閲覧画面から保存できます。
            </p>
          ) : (
            <ul className="mt-3 divide-y divide-white/10 border-t border-b border-white/10">
              {bookmarkedList.map((story) => (
                <li
                  key={story.id}
                  className="flex items-center justify-between gap-4 py-3 text-sm"
                >
                  <span className="text-[#EAE6DF]">{story.title}</span>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenStory(story);
                    }}
                    className="whitespace-nowrap text-xs font-medium text-[#FCA5A5] hover:underline"
                  >
                    読む
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-5">
          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="inline-flex items-center gap-2 text-xs text-[#A39D93] transition-colors duration-150 hover:text-[#FCA5A5]"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>閲覧記録をすべて消去</span>
            </button>
          ) : (
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="text-[#FCA5A5]">本当に消去しますか？</span>
              <button
                type="button"
                onClick={() => {
                  onResetProgress();
                  setConfirmReset(false);
                }}
                className="bg-[#9F1219] px-3 py-1 font-semibold text-[#FAF7F2] transition-colors duration-150 hover:bg-[#B91C1C]"
              >
                消去する
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="border border-white/20 px-3 py-1 text-[#C7C1B7] transition-colors duration-150 hover:text-white"
              >
                やめる
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={onClose}
            className="bg-[#EAE6DF] px-5 py-2 text-xs font-semibold text-[#0B0B0D] transition-colors duration-150 hover:bg-white"
          >
            閉じる
          </button>
        </div>
      </div>
    </div>
  );
}
