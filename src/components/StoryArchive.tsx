import { useMemo, useState, type FormEvent } from 'react';
import { ArrowRight, Bookmark, Lock, LockOpen, Search, Shuffle } from 'lucide-react';
import type { HorrorStory, StoryCategory, StorySortOrder } from '../types/horror';
import { filterStories } from '../utils/archiveLogic';
import { soundEngine } from '../utils/soundEngine';

interface StoryArchiveProps {
  stories: readonly HorrorStory[];
  readIds: readonly string[];
  bookmarkedIds: readonly string[];
  secretUnlocked: boolean;
  onUnlockSecret: (code: string) => boolean;
  onSelectStory: (story: HorrorStory) => void;
}

const CATEGORIES: readonly StoryCategory[] = [
  'すべて',
  '電話・着信',
  '意味怖',
  'ネット怪談',
  '日常の異変',
  '禁忌・実話風',
];

function formatStoryIndex(index: number): string {
  return String(index).padStart(2, '0');
}

export function StoryArchive({
  stories,
  readIds,
  bookmarkedIds,
  secretUnlocked,
  onUnlockSecret,
  onSelectStory,
}: StoryArchiveProps) {
  const [category, setCategory] = useState<StoryCategory>('すべて');
  const [query, setQuery] = useState('');
  const [bookmarkedOnly, setBookmarkedOnly] = useState(false);
  const [sortOrder, setSortOrder] = useState<StorySortOrder>('default');
  const [codeInput, setCodeInput] = useState('');
  const [codeError, setCodeError] = useState<string | null>(null);

  const visiblePool = useMemo(
    () => stories.filter((s) => !s.secretOnly || secretUnlocked),
    [stories, secretUnlocked]
  );

  const secretStory = useMemo(
    () => stories.find((s) => s.secretOnly),
    [stories]
  );

  const filtered = useMemo(
    () =>
      filterStories(stories, {
        category,
        query,
        bookmarkedOnly,
        bookmarkedIds,
        sortOrder,
        includeSecret: secretUnlocked,
      }),
    [stories, category, query, bookmarkedOnly, bookmarkedIds, sortOrder, secretUnlocked]
  );

  const featuredStory = visiblePool.find((s) => s.featured) ?? visiblePool[0];
  const showFeaturedSpotlight =
    category === 'すべて' &&
    query.trim() === '' &&
    !bookmarkedOnly &&
    sortOrder === 'default' &&
    Boolean(featuredStory);

  const listStories = showFeaturedSpotlight
    ? filtered.filter((s) => s.id !== featuredStory.id)
    : filtered;

  const handleRandomStory = () => {
    const unread = visiblePool.filter((s) => !readIds.includes(s.id));
    const pool = unread.length > 0 ? unread : visiblePool;
    if (pool.length === 0) return;
    const picked = pool[Math.floor(Math.random() * pool.length)];
    onSelectStory(picked);
  };

  const handleSubmitCode = (e: FormEvent) => {
    e.preventDefault();
    const ok = onUnlockSecret(codeInput);
    if (ok) {
      soundEngine.playPopupChime();
      setCodeError(null);
      setCodeInput('');
    } else {
      soundEngine.playStaticBurst(0.18, 0.08);
      setCodeError(
        '鍵番号が一致しません。監視映像や深夜の周波数に残された三桁の数字を確かめてください。'
      );
    }
  };

  return (
    <section
      id="stories"
      aria-labelledby="stories-heading"
      className="mx-auto w-full max-w-[1200px] border-t border-white/10 px-6 py-24 lg:px-10"
    >
      {/* Editorial Header */}
      <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-xl">
          <h2
            id="stories-heading"
            className="font-display text-3xl tracking-[0.04em] text-[#FAF7F2] sm:text-4xl"
          >
            収集された怖い話
          </h2>
          <p className="jp-phrase mt-3 text-base leading-[1.85] text-[#A8A298]">
            聞いた本人が二度と口にしたがらない話ばかり、二十二編を書き起こしてあります。
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-5">
          <div className="flex flex-wrap items-center gap-x-2 text-sm text-[#9E988E] tabular-nums">
            <span>
              全 {visiblePool.length} 編 · 既読 {readIds.length} 編 · しおり {bookmarkedIds.length} 件
            </span>
            {secretStory && (
              <>
                <span aria-hidden="true">·</span>
                <a
                  href="#secret-dossier"
                  className="text-[#FCA5A5] underline decoration-[#9F1219]/70 underline-offset-4 transition-colors duration-150 hover:text-white"
                >
                  {secretUnlocked ? '封鎖記録 404（解除済）' : '未公開の封鎖記録 1件'}
                </a>
              </>
            )}
          </div>
          <button
            type="button"
            onClick={handleRandomStory}
            className="inline-flex items-center gap-2 whitespace-nowrap border border-white/20 bg-transparent px-4 py-2 text-sm font-medium text-[#EAE6DF] transition-colors duration-150 hover:border-[#DC2626] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#DC2626]"
          >
            <Shuffle className="h-4 w-4 text-[#FCA5A5]" aria-hidden="true" />
            <span>どれか一編を読む</span>
          </button>
        </div>
      </div>

      {/* Calm, well-ordered filter & search toolbar */}
      <div className="mt-12 space-y-5">
        <div
          role="tablist"
          aria-label="怖い話の分類"
          className="flex flex-wrap items-center gap-x-7 gap-y-2 border-b border-white/10"
        >
          {CATEGORIES.map((cat) => {
            const active = category === cat;
            return (
              <button
                key={cat}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setCategory(cat)}
                className={`relative whitespace-nowrap pb-3.5 text-sm font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#DC2626] ${
                  active
                    ? 'text-[#FAF7F2]'
                    : 'text-[#9E988E] hover:text-[#EAE6DF]'
                }`}
              >
                {cat}
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 bottom-[-1px] h-[2px] bg-[#B91C1C]"
                  />
                )}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-1 flex-wrap items-center gap-3">
            <label className="relative min-w-[210px] flex-1 sm:max-w-xs">
              <span className="sr-only">怖い話を検索</span>
              <Search
                className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#8E887F]"
                aria-hidden="true"
              />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="キーワードで探す"
                className="w-full border border-white/12 bg-[#111115] py-2 pr-3 pl-10 text-sm text-[#EAE6DF] placeholder:text-[#7F7970] focus:border-[#B91C1C] focus:outline-none"
              />
            </label>

            <label className="inline-flex items-center">
              <span className="sr-only">並び替え</span>
              <select
                aria-label="怖い話の並び替え"
                value={sortOrder}
                onChange={(e) => setSortOrder(e.target.value as StorySortOrder)}
                className="border border-white/12 bg-[#111115] px-3.5 py-2 text-sm text-[#EAE6DF] focus:border-[#B91C1C] focus:outline-none"
              >
                <option value="default">収録順</option>
                <option value="scariest">恐怖度が高い順</option>
              </select>
            </label>

            <button
              type="button"
              aria-pressed={bookmarkedOnly}
              onClick={() => setBookmarkedOnly((prev) => !prev)}
              className={`inline-flex items-center gap-2 whitespace-nowrap border px-4 py-2 text-sm font-medium transition-colors duration-150 ${
                bookmarkedOnly
                  ? 'border-[#DC2626] bg-[#7F1D1D]/25 text-[#FAF7F2]'
                  : 'border-white/12 bg-[#111115] text-[#BDB6AC] hover:border-white/30 hover:text-white'
              }`}
            >
              <Bookmark className="h-4 w-4" aria-hidden="true" />
              <span>しおりのみ</span>
            </button>
          </div>

          <p className="text-xs text-[#8E887F] tabular-nums">
            表示中 {filtered.length} 編
          </p>
        </div>
      </div>

      {/* Featured story editorial spotlight */}
      {showFeaturedSpotlight && featuredStory && (
        <article className="mt-12 grid items-center gap-10 border-b border-white/10 pb-14 lg:grid-cols-[1.18fr_1fr] lg:gap-12">
          <figure>
            <div className="relative aspect-[16/10] w-full overflow-hidden border border-white/10 bg-[#111115]">
              {featuredStory.imageSrc && (
                <img
                  src={featuredStory.imageSrc}
                  alt={featuredStory.imageAlt ?? featuredStory.title}
                  loading="lazy"
                  decoding="async"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
              )}
            </div>
            <figcaption className="mt-2.5 text-xs text-[#8E887F] tabular-nums">
              採録筆頭 · {featuredStory.recordedYear} · {featuredStory.category}
            </figcaption>
          </figure>

          <div className="flex flex-col justify-center">
            <p className="text-sm text-[#9E988E] tabular-nums">
              01 · 恐怖度 {featuredStory.scareLevel}/5 · {featuredStory.category}
            </p>
            <h3 className="font-display mt-3 text-3xl tracking-[0.03em] text-[#FAF7F2] sm:text-4xl">
              {featuredStory.title}
            </h3>
            <p className="jp-phrase mt-4 text-base leading-[1.85] text-[#D6D0C6]">
              {featuredStory.lead}
            </p>
            <p className="jp-phrase mt-4 border-t border-white/10 pt-4 text-sm leading-[1.9] text-[#A8A298]">
              {featuredStory.paragraphs[0]}
            </p>
            <div className="mt-7">
              <button
                type="button"
                onClick={() => onSelectStory(featuredStory)}
                className="inline-flex items-center gap-2.5 whitespace-nowrap bg-[#9F1219] px-6 py-3 text-sm font-semibold tracking-[0.05em] text-[#FAF7F2] transition-colors duration-150 hover:bg-[#B91C1C] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#DC2626]"
              >
                <span>読む</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </article>
      )}

      {/* Story anthology 2-column ledger */}
      {filtered.length === 0 ? (
        <div className="py-16 text-center">
          <p className="text-xl font-bold text-[#EAE6DF]">
            条件に一致する記録は見つかりませんでした。
          </p>
          <p className="mt-2 text-sm text-[#A39D93]">
            検索語句や分類の絞り込みを解除してもう一度お試しください。
          </p>
          <button
            type="button"
            onClick={() => {
              setCategory('すべて');
              setQuery('');
              setBookmarkedOnly(false);
              setSortOrder('default');
            }}
            className="mt-5 border border-white/20 px-5 py-2.5 text-sm font-medium text-[#EAE6DF] transition-colors duration-150 hover:border-white/45"
          >
            絞り込みを解除
          </button>
        </div>
      ) : (
        <div className="mt-4 grid grid-cols-1 gap-x-12 md:grid-cols-2">
          {listStories.map((story, idx) => {
            const isRead = readIds.includes(story.id);
            const isSaved = bookmarkedIds.includes(story.id);
            const displayNumber = showFeaturedSpotlight ? idx + 2 : idx + 1;
            return (
              <article key={story.id} className="border-b border-white/10">
                <button
                  type="button"
                  onClick={() => onSelectStory(story)}
                  className="group flex h-full w-full items-start gap-4 py-6 text-left transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#DC2626]"
                >
                  <span className="mt-1 shrink-0 text-xs text-[#7F7970] tabular-nums">
                    {formatStoryIndex(displayNumber)}
                  </span>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-4">
                      <h3 className="text-lg font-bold leading-snug text-[#EAE6DF] transition-colors duration-150 group-hover:text-[#FCA5A5]">
                        {story.title}
                      </h3>
                      {story.imageSrc && (
                        <div className="hidden h-14 w-20 shrink-0 overflow-hidden border border-white/10 bg-[#141418] sm:block">
                          <img
                            src={story.imageSrc}
                            alt={story.imageAlt ?? story.title}
                            loading="lazy"
                            decoding="async"
                            referrerPolicy="no-referrer"
                            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.06]"
                          />
                        </div>
                      )}
                    </div>

                    <p className="mt-2 line-clamp-2 text-sm leading-[1.8] text-[#A8A298]">
                      {story.lead}
                    </p>

                    <div className="mt-3 flex flex-wrap items-center gap-x-2 text-xs text-[#8E887F] tabular-nums">
                      <span>恐怖度 {story.scareLevel}/5</span>
                      <span aria-hidden="true">·</span>
                      <span>{story.category}</span>
                      {story.secretOnly && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-[#FCA5A5]">封鎖解除</span>
                        </>
                      )}
                      {isSaved && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-[#FCA5A5]">しおり済み</span>
                        </>
                      )}
                      {isRead && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-[#C7C1B7]">既読</span>
                        </>
                      )}
                    </div>
                  </div>
                </button>
              </article>
            );
          })}
        </div>
      )}

      {/* Secret 404 Locked Dossier Panel */}
      {secretStory && (
        <div
          id="secret-dossier"
          className="mt-16 border-x border-b border-t-2 border-white/10 border-t-[#991B1B]/70 bg-[#111115] p-7 sm:p-9"
        >
          {secretUnlocked ? (
            <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
              <div className="max-w-2xl">
                <p className="inline-flex items-center gap-2 text-sm text-[#FCA5A5] tabular-nums">
                  <LockOpen className="h-4 w-4" aria-hidden="true" />
                  <span>封鎖解除済み · 鍵番号 404</span>
                </p>
                <h3 className="mt-2.5 text-2xl font-bold text-[#FAF7F2]">
                  {secretStory.title}
                </h3>
                <p className="mt-2 text-sm leading-[1.85] text-[#C7C1B7]">
                  {secretStory.lead}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onSelectStory(secretStory)}
                className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap bg-[#9F1219] px-6 py-3 text-sm font-semibold text-[#FAF7F2] transition-colors duration-150 hover:bg-[#B91C1C] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#DC2626]"
              >
                <span>封鎖記録を読む</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          ) : (
            <div className="grid gap-8 lg:grid-cols-[1.25fr_1fr] lg:items-center">
              <div>
                <p className="inline-flex items-center gap-2 text-sm text-[#A8A298]">
                  <Lock className="h-4 w-4 text-[#FCA5A5]" aria-hidden="true" />
                  <span>未公開の封鎖記録が一件残っています</span>
                </p>
                <h3 className="mt-2.5 text-2xl font-bold text-[#FAF7F2]">
                  封鎖記録の鍵番号を入力
                </h3>
                <p className="jp-phrase mt-2.5 text-sm leading-[1.85] text-[#A8A298]">
                  記録の中に繰り返し現れる「三桁の数字」を入力すると、封鎖された管理日誌が開きます。
                </p>
              </div>

              <form onSubmit={handleSubmitCode} className="space-y-3">
                <div className="flex flex-wrap gap-2">
                  <label className="min-w-0 flex-1">
                    <span className="sr-only">三桁の鍵番号</span>
                    <input
                      id="secret-code-input"
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      value={codeInput}
                      onChange={(e) => {
                        setCodeInput(e.target.value);
                        if (codeError) setCodeError(null);
                      }}
                      placeholder="三桁の数字を入力"
                      className="w-full border border-white/20 bg-[#0B0B0D] px-4 py-2.5 text-sm text-[#FAF7F2] tabular-nums placeholder:text-[#7E7870] focus:border-[#B91C1C] focus:outline-none"
                    />
                  </label>
                  <button
                    type="submit"
                    className="shrink-0 whitespace-nowrap bg-[#9F1219] px-5 py-2.5 text-sm font-semibold text-[#FAF7F2] transition-colors duration-150 hover:bg-[#B91C1C] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#DC2626]"
                  >
                    封鎖を解く
                  </button>
                </div>
                {codeError && (
                  <p role="alert" className="text-xs leading-relaxed text-[#FCA5A5]">
                    {codeError}
                  </p>
                )}
              </form>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
