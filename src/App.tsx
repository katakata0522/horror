import { useCallback, useEffect, useState } from 'react';
import { ArrowRight, Menu, X } from 'lucide-react';
import { HORROR_ASSETS } from './data/assets';
import { HORROR_EXPERIENCES } from './data/experiences';
import { HORROR_STORIES } from './data/stories';
import type {
  ArchiveProgress,
  ExperienceId,
  HorrorStory,
  MusicTrackId,
  ScareIntensity,
  TrainEndingId,
  UserPreferences,
} from './types/horror';
import {
  DEFAULT_PREFERENCES,
  DEFAULT_PROGRESS,
  formatVisitorCounter,
  markExperienceCompleted,
  markStoryRead,
  parseArchiveProgress,
  parseUserPreferences,
  recordTrainEnding,
  toggleStoryBookmark,
  unlockSecretArchive,
} from './utils/archiveLogic';
import { clampVolume } from './utils/musicPatterns';
import { soundEngine } from './utils/soundEngine';
import { ArchiveRecordModal } from './components/ArchiveRecordModal';
import { AudioControlsBar } from './components/AudioControlsBar';
import { DossierVisual } from './components/DossierVisual';
import { ExperienceStage } from './components/ExperienceStage';
import { SettingsPopover } from './components/SettingsPopover';
import { StoryArchive } from './components/StoryArchive';
import { StoryReader } from './components/StoryReader';
import { VhsCanvasOverlay } from './components/VhsCanvasOverlay';

const STORAGE_KEY = 'shinya_etsuran_progress_v1';
const PREFS_STORAGE_KEY = 'shinya_etsuran_prefs_v1';
const VISITS_STORAGE_KEY = 'shinya_etsuran_visits_v1';
const VISITS_SESSION_KEY = 'shinya_etsuran_visit_counted_v1';

const QUIET_TENSION_EXPERIENCES: ReadonlySet<ExperienceId> = new Set([
  'midnight-call',
  'cctv-404',
  'cursed-radio',
]);

type ActiveSection = 'experiences' | 'stories' | null;

// Curated exhibition order (narrative pacing across 4 visual acts)
const LEAD_WIDE_EXPERIENCE = HORROR_EXPERIENCES.find((e) => e.id === 'dont-search');
const LEAD_PORTRAIT_EXPERIENCE = HORROR_EXPERIENCES.find((e) => e.id === 'midnight-call');
const WIDESCREEN_EXPERIENCE = HORROR_EXPERIENCES.find((e) => e.id === 'cursed-train');
const GALLERY_EXPERIENCES = HORROR_EXPERIENCES.filter(
  (e) => e.id === 'red-room' || e.id === 'cctv-404' || e.id === 'cursed-radio'
);
const DOSSIER_EXPERIENCES = HORROR_EXPERIENCES.filter(
  (e) => e.id === 'spot-anomaly' || e.id === 'mirror-test' || e.id === 'deleted-thread'
);

const GALLERY_NUMERALS = ['〇四', '〇五', '〇六'] as const;
const DOSSIER_NUMERALS = ['〇七', '〇八', '〇九'] as const;

export default function App() {
  const [progress, setProgress] = useState<ArchiveProgress>(() => {
    if (typeof window === 'undefined') return DEFAULT_PROGRESS;
    return parseArchiveProgress(window.localStorage.getItem(STORAGE_KEY));
  });

  const [prefs, setPrefs] = useState<UserPreferences>(() => {
    if (typeof window === 'undefined') return DEFAULT_PREFERENCES;
    return parseUserPreferences(window.localStorage.getItem(PREFS_STORAGE_KEY));
  });

  const [activeExperience, setActiveExperience] = useState<ExperienceId | null>(() => {
    if (typeof window === 'undefined') return null;
    const expParam = new URLSearchParams(window.location.search).get('exp') as ExperienceId | null;
    return expParam && HORROR_EXPERIENCES.some((e) => e.id === expParam) ? expParam : null;
  });
  const [activeStory, setActiveStory] = useState<HorrorStory | null>(() => {
    if (typeof window === 'undefined') return null;
    const storyParam = new URLSearchParams(window.location.search).get('story');
    if (!storyParam) return null;
    const initialProgress = parseArchiveProgress(window.localStorage.getItem(STORAGE_KEY));
    return (
      HORROR_STORIES.find(
        (s) => s.id === storyParam && (!s.secretOnly || initialProgress.secretUnlocked)
      ) ?? null
    );
  });
  const [visitCount] = useState<number>(() => {
    if (typeof window === 'undefined') return 1;
    try {
      const prev = Number.parseInt(window.localStorage.getItem(VISITS_STORAGE_KEY) ?? '0', 10);
      const safePrev = Number.isFinite(prev) && prev >= 0 ? prev : 0;
      if (!window.sessionStorage.getItem(VISITS_SESSION_KEY)) {
        const next = safePrev + 1;
        window.localStorage.setItem(VISITS_STORAGE_KEY, String(next));
        window.sessionStorage.setItem(VISITS_SESSION_KEY, '1');
        return next;
      }
      return Math.max(1, safePrev);
    } catch {
      return 1;
    }
  });
  const [recordOpen, setRecordOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [activeSection, setActiveSection] = useState<ActiveSection>(null);
  const [musicPlaying, setMusicPlaying] = useState(false);
  const [secretUnlockNotice, setSecretUnlockNotice] = useState(false);

  const { intensity, soundEnabled, musicTrack, volume } = prefs;

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
    } catch {
      // ignore storage quota errors
    }
  }, [progress]);

  useEffect(() => {
    try {
      window.localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(prefs));
    } catch {
      // ignore storage quota errors
    }
  }, [prefs]);

  useEffect(() => {
    soundEngine.setVolume(volume);
  }, [volume]);

  useEffect(() => {
    soundEngine.setEnabled(soundEnabled);
    if (!soundEnabled) {
      setMusicPlaying(false);
    }
  }, [soundEnabled]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 36);
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Track which major section is currently in view for subtle nav grounding
  useEffect(() => {
    if (activeExperience || activeStory || typeof IntersectionObserver === 'undefined') {
      return;
    }
    const ids: Array<Exclude<ActiveSection, null>> = ['experiences', 'stories'];
    const elements = ids
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => Boolean(el));
    if (elements.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible.length > 0) {
          setActiveSection(visible[0].target.id as ActiveSection);
        } else if (window.scrollY < 260) {
          setActiveSection(null);
        }
      },
      { rootMargin: '-28% 0px -52% 0px', threshold: [0.05, 0.25] }
    );

    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [activeExperience, activeStory]);

  useEffect(() => {
    return () => {
      soundEngine.stopMusic();
      soundEngine.stopSpeech();
    };
  }, []);

  // Duck BGM gently during quiet-tension interactive experiences so audio cues & silence hit harder
  useEffect(() => {
    const shouldDuck = Boolean(activeExperience && QUIET_TENSION_EXPERIENCES.has(activeExperience));
    soundEngine.setBgmDucking(shouldDuck);
    return () => {
      soundEngine.setBgmDucking(false);
    };
  }, [activeExperience]);

  // Sync browser Back / Forward navigation (including mobile swipe-back) cleanly between views
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const syncFromUrl = () => {
      const params = new URLSearchParams(window.location.search);
      const expParam = params.get('exp') as ExperienceId | null;
      const storyParam = params.get('story');

      if (expParam && HORROR_EXPERIENCES.some((e) => e.id === expParam)) {
        setActiveStory(null);
        setActiveExperience(expParam);
        return;
      }

      if (storyParam) {
        const matched = HORROR_STORIES.find(
          (s) => s.id === storyParam && (!s.secretOnly || progress.secretUnlocked)
        );
        if (matched) {
          setActiveExperience(null);
          setActiveStory(matched);
          return;
        }
      }

      soundEngine.stopSpeech();
      setActiveExperience(null);
      setActiveStory(null);
    };

    window.addEventListener('popstate', syncFromUrl);
    return () => window.removeEventListener('popstate', syncFromUrl);
  }, [progress.secretUnlocked]);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileMenuOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileMenuOpen]);

  // Classic haunted website gimmick: silently alter browser tab title while visitor looks away
  useEffect(() => {
    const baseTitle = '深夜閲覧室';
    let restoreTimer: number | null = null;

    const onVisibilityChange = () => {
      if (intensity === 'mild') {
        document.title = baseTitle;
        return;
      }
      if (document.hidden) {
        if (restoreTimer) window.clearTimeout(restoreTimer);
        document.title = progress.secretUnlocked
          ? '四〇四号室でお待ちしています'
          : '……後ろを見ないで';
      } else {
        restoreTimer = window.setTimeout(() => {
          document.title = baseTitle;
        }, 950);
      }
    };

    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      if (restoreTimer) window.clearTimeout(restoreTimer);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      document.title = baseTitle;
    };
  }, [intensity, progress.secretUnlocked]);

  const handleChangeIntensity = useCallback((next: ScareIntensity) => {
    setPrefs((prev) => (prev.intensity === next ? prev : { ...prev, intensity: next }));
  }, []);

  const handleChangeVolume = useCallback((next: number) => {
    const bounded = clampVolume(next);
    setPrefs((prev) => ({ ...prev, volume: bounded }));
    soundEngine.setVolume(bounded);
  }, []);

  const handleChangeTrack = useCallback(
    (track: MusicTrackId) => {
      setPrefs((prev) => ({ ...prev, musicTrack: track }));
      if (track === 'silent') {
        soundEngine.setTrack('silent', false);
        setMusicPlaying(false);
        return;
      }
      if (soundEnabled) {
        soundEngine.setTrack(track, true);
        setMusicPlaying(true);
      } else {
        soundEngine.setTrack(track, false);
      }
    },
    [soundEnabled]
  );

  const handleToggleMusic = useCallback(() => {
    if (!soundEnabled || musicTrack === 'silent') return;
    if (musicPlaying) {
      soundEngine.stopMusic();
      setMusicPlaying(false);
    } else {
      soundEngine.startMusic(musicTrack);
      setMusicPlaying(true);
    }
  }, [soundEnabled, musicTrack, musicPlaying]);

  const handleToggleSound = useCallback(() => {
    const next = !soundEnabled;
    setPrefs((prev) => ({ ...prev, soundEnabled: next }));
    soundEngine.setEnabled(next);
    if (!next) {
      setMusicPlaying(false);
    }
  }, [soundEnabled]);

  const pushRouteUrl = useCallback((params: { exp?: ExperienceId; story?: string } | null) => {
    if (typeof window === 'undefined') return;
    const url = new URL(window.location.href);
    url.searchParams.delete('exp');
    url.searchParams.delete('story');
    if (params?.exp) url.searchParams.set('exp', params.exp);
    if (params?.story) url.searchParams.set('story', params.story);
    const nextHref = `${url.pathname}${url.search}${url.hash}`;
    const state = params?.exp
      ? { shinyaView: 'experience', id: params.exp }
      : params?.story
        ? { shinyaView: 'story', id: params.story }
        : { shinyaView: 'home' };
    window.history.pushState(state, '', nextHref);
  }, []);

  const handleOpenExperience = useCallback(
    (id: ExperienceId) => {
      setActiveStory(null);
      setActiveExperience(id);
      setMobileMenuOpen(false);
      pushRouteUrl({ exp: id });
      window.scrollTo({ top: 0, behavior: 'auto' });
      const isQuietTension = QUIET_TENSION_EXPERIENCES.has(id);
      if (soundEnabled && musicTrack !== 'silent' && !musicPlaying && !isQuietTension) {
        soundEngine.startMusic(musicTrack);
        setMusicPlaying(true);
      }
    },
    [soundEnabled, musicTrack, musicPlaying, pushRouteUrl]
  );

  const handleCloseExperience = useCallback(() => {
    soundEngine.stopSpeech();
    setActiveExperience(null);
    if (typeof window !== 'undefined') {
      if (window.history.state?.shinyaView === 'experience') {
        window.history.back();
      } else if (window.location.search.includes('exp=')) {
        const url = new URL(window.location.href);
        url.searchParams.delete('exp');
        window.history.replaceState({ shinyaView: 'home' }, '', `${url.pathname}${url.search}${url.hash}`);
      }
    }
    window.requestAnimationFrame(() => {
      document.getElementById('experiences')?.scrollIntoView({ behavior: 'auto' });
    });
  }, []);

  const handleCompleteExperience = useCallback((id: ExperienceId) => {
    setProgress((prev) => markExperienceCompleted(prev, id));
  }, []);

  const handleRecordTrainEnding = useCallback((endingId: TrainEndingId) => {
    setProgress((prev) => recordTrainEnding(prev, endingId));
  }, []);

  const handleSelectStory = useCallback(
    (story: HorrorStory) => {
      setActiveExperience(null);
      setActiveStory(story);
      setProgress((prev) => markStoryRead(prev, story.id));
      setMobileMenuOpen(false);
      pushRouteUrl({ story: story.id });
      window.scrollTo({ top: 0, behavior: 'auto' });
      if (soundEnabled && musicTrack !== 'silent' && !musicPlaying) {
        soundEngine.startMusic(musicTrack);
        setMusicPlaying(true);
      }
    },
    [soundEnabled, musicTrack, musicPlaying, pushRouteUrl]
  );

  const handleOpenStoryById = useCallback(
    (storyId: string) => {
      const found = HORROR_STORIES.find(
        (s) => s.id === storyId && (!s.secretOnly || progress.secretUnlocked)
      );
      if (found) {
        handleSelectStory(found);
      }
    },
    [progress.secretUnlocked, handleSelectStory]
  );

  const handleCloseStory = useCallback(() => {
    setActiveStory(null);
    if (typeof window !== 'undefined') {
      if (window.history.state?.shinyaView === 'story') {
        window.history.back();
      } else if (window.location.search.includes('story=')) {
        const url = new URL(window.location.href);
        url.searchParams.delete('story');
        window.history.replaceState({ shinyaView: 'home' }, '', `${url.pathname}${url.search}${url.hash}`);
      }
    }
    window.requestAnimationFrame(() => {
      document.getElementById('stories')?.scrollIntoView({ behavior: 'auto' });
    });
  }, []);

  const handleJumpToSecretDossier = useCallback(() => {
    setRecordOpen(false);
    window.requestAnimationFrame(() => {
      const section = document.getElementById('secret-dossier');
      section?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      const input = document.getElementById('secret-code-input') as HTMLInputElement | null;
      input?.focus({ preventScroll: true });
    });
  }, []);

  const handleToggleBookmark = useCallback((storyId: string) => {
    setProgress((prev) => toggleStoryBookmark(prev, storyId));
  }, []);

  const handleNextStory = useCallback(() => {
    if (!activeStory) return;
    const pool = HORROR_STORIES.filter((s) => !s.secretOnly || progress.secretUnlocked);
    const idx = pool.findIndex((s) => s.id === activeStory.id);
    const next = pool[(idx + 1) % pool.length];
    if (next) handleSelectStory(next);
  }, [activeStory, progress.secretUnlocked, handleSelectStory]);

  const handleUnlockSecret = useCallback(
    (code: string): boolean => {
      const wasUnlocked = progress.secretUnlocked;
      const result = unlockSecretArchive(progress, code);
      if (result.unlocked) {
        setProgress(result.nextProgress);
        if (!wasUnlocked) {
          soundEngine.playEerieKnock(2);
          setSecretUnlockNotice(true);
          window.setTimeout(() => setSecretUnlockNotice(false), 6200);
        }
      }
      return result.unlocked;
    },
    [progress]
  );

  const handleRandomExperience = useCallback(() => {
    const unfinished = HORROR_EXPERIENCES.filter(
      (e) => !progress.completedExperiences.includes(e.id)
    );
    const pool = unfinished.length > 0 ? unfinished : HORROR_EXPERIENCES;
    const picked = pool[Math.floor(Math.random() * pool.length)];
    handleOpenExperience(picked.id);
  }, [progress.completedExperiences, handleOpenExperience]);

  const handleResetProgress = useCallback(() => {
    setProgress(DEFAULT_PROGRESS);
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore storage errors
    }
  }, []);

  if (activeExperience) {
    return (
      <ExperienceStage
        experienceId={activeExperience}
        completedExperiences={progress.completedExperiences}
        intensity={intensity}
        soundEnabled={soundEnabled}
        musicTrack={musicTrack}
        musicPlaying={musicPlaying}
        volume={volume}
        trainEndings={progress.trainEndings}
        onRecordTrainEnding={handleRecordTrainEnding}
        onChangeIntensity={handleChangeIntensity}
        onToggleSound={handleToggleSound}
        onChangeTrack={handleChangeTrack}
        onToggleMusic={handleToggleMusic}
        onChangeVolume={handleChangeVolume}
        onOpenExperience={handleOpenExperience}
        onOpenStoryById={handleOpenStoryById}
        onComplete={handleCompleteExperience}
        onExit={handleCloseExperience}
      />
    );
  }

  if (activeStory) {
    return (
      <StoryReader
        story={activeStory}
        isBookmarked={progress.bookmarkedStories.includes(activeStory.id)}
        soundEnabled={soundEnabled}
        musicTrack={musicTrack}
        musicPlaying={musicPlaying}
        volume={volume}
        onToggleBookmark={handleToggleBookmark}
        onToggleSound={handleToggleSound}
        onChangeTrack={handleChangeTrack}
        onToggleMusic={handleToggleMusic}
        onChangeVolume={handleChangeVolume}
        onNextStory={handleNextStory}
        onClose={handleCloseStory}
      />
    );
  }

  const visibleStoryCount = HORROR_STORIES.filter(
    (s) => !s.secretOnly || progress.secretUnlocked
  ).length;

  const navLinkClass = (section: Exclude<ActiveSection, null>) =>
    `shrink-0 whitespace-nowrap py-1 transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#DC2626] ${
      activeSection === section
        ? 'text-[#FAF7F2] underline decoration-[#B91C1C] decoration-1 underline-offset-[10px]'
        : 'text-[#BDB6AC] hover:text-[#FAF7F2]'
    }`;

  return (
    <div className="relative min-h-screen bg-[#0B0B0D] text-[#EAE6DF]">
      {/* Subtle 35mm analog film grain layer */}
      <div
        aria-hidden="true"
        className="horror-grain pointer-events-none fixed inset-0 z-30 opacity-[0.045]"
      />

      {/* Clean 3-zone Top Navigation Bar */}
      <header
        className={`fixed inset-x-0 top-0 z-40 transition-colors duration-200 ${
          scrolled
            ? 'border-b border-white/10 bg-[#0B0B0D]/94 backdrop-blur-md'
            : 'bg-gradient-to-b from-[#0B0B0D]/75 to-transparent'
        }`}
      >
        <div className="mx-auto flex max-w-[1240px] items-center justify-between gap-3 px-4 py-3.5 sm:px-6 md:gap-8 md:py-4 lg:px-10">
          {/* Zone 1: Commanding single-line brand wordmark */}
          <a
            href="#top"
            className="font-display shrink-0 whitespace-nowrap text-xl tracking-[0.14em] text-[#FAF7F2] transition-opacity duration-150 hover:opacity-85 sm:text-2xl sm:tracking-[0.16em]"
          >
            深夜閲覧室
          </a>

          {/* Zone 2: Ordered navigation (Page Sections | Archive Utilities) */}
          <nav
            aria-label="主要ナビゲーション"
            className="hidden items-center gap-7 text-sm font-medium md:flex"
          >
            <a href="#experiences" className={navLinkClass('experiences')}>
              怪異記録
            </a>
            <a href="#stories" className={navLinkClass('stories')}>
              怖い話
            </a>

            <span aria-hidden="true" className="h-3.5 w-px bg-white/15" />

            <button
              type="button"
              onClick={() => setRecordOpen(true)}
              className="shrink-0 whitespace-nowrap py-1 text-[#BDB6AC] transition-colors duration-150 hover:text-[#FAF7F2] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#DC2626]"
            >
              閲覧記録
            </button>

            <SettingsPopover
              triggerStyle="nav"
              title="音量・演出の設定"
              intensity={intensity}
              onChangeIntensity={handleChangeIntensity}
              soundEnabled={soundEnabled}
              onToggleSound={handleToggleSound}
              musicTrack={musicTrack}
              musicPlaying={musicPlaying}
              onChangeTrack={handleChangeTrack}
              onToggleMusic={handleToggleMusic}
              volume={volume}
              onChangeVolume={handleChangeVolume}
            />
          </nav>

          {/* Zone 3: Single primary action + mobile menu button */}
          <div className="flex shrink-0 items-center gap-2.5 sm:gap-3">
            <button
              type="button"
              onClick={handleRandomExperience}
              className="shrink-0 whitespace-nowrap bg-[#9F1219] px-3.5 py-2 text-xs font-semibold tracking-[0.05em] text-[#FAF7F2] transition-colors duration-150 hover:bg-[#B91C1C] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#DC2626] sm:px-5 sm:py-2.5 sm:text-sm"
            >
              どれかを開く
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label={mobileMenuOpen ? 'メニューを閉じる' : 'メニューを開く'}
              aria-expanded={mobileMenuOpen}
              className="inline-flex h-10 w-10 items-center justify-center border border-white/20 text-[#EAE6DF] md:hidden"
            >
              {mobileMenuOpen ? (
                <X className="h-5 w-5" aria-hidden="true" />
              ) : (
                <Menu className="h-5 w-5" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {/* Mobile dropdown navigation + integrated audio & scare settings */}
        {mobileMenuOpen && (
          <nav
            aria-label="モバイルナビゲーション"
            className="max-h-[82vh] overflow-y-auto border-t border-white/10 bg-[#0B0B0D]/98 px-6 py-5 md:hidden"
          >
            <div className="flex flex-col divide-y divide-white/8 text-sm font-medium text-[#EAE6DF]">
              <a
                href="#experiences"
                onClick={() => setMobileMenuOpen(false)}
                className="py-3"
              >
                怪異記録
              </a>
              <a
                href="#stories"
                onClick={() => setMobileMenuOpen(false)}
                className="py-3"
              >
                怖い話
              </a>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  setRecordOpen(true);
                }}
                className="py-3 text-left"
              >
                閲覧記録
              </button>
            </div>

            <div className="mt-5 border-t border-white/10 pt-5">
              <p className="mb-4 text-sm font-bold text-[#FAF7F2]">音量・演出の設定</p>
              <AudioControlsBar
                intensity={intensity}
                onChangeIntensity={handleChangeIntensity}
                soundEnabled={soundEnabled}
                onToggleSound={handleToggleSound}
                musicTrack={musicTrack}
                musicPlaying={musicPlaying}
                onChangeTrack={handleChangeTrack}
                onToggleMusic={handleToggleMusic}
                volume={volume}
                onChangeVolume={handleChangeVolume}
              />
            </div>
          </nav>
        )}
      </header>

      <main id="top">
        {/* Full-bleed dark corridor hero bleeding to y = 0 */}
        <section className="relative flex min-h-[100dvh] w-full items-end overflow-hidden border-b border-white/10 pb-20 pt-36 sm:pb-28">
          <img
            src={HORROR_ASSETS.heroCorridor}
            alt="深夜の暗いマンション廊下と遠くに灯る蛍光灯"
            fetchPriority="high"
            referrerPolicy="no-referrer"
            className="animate-slow-creep animate-subtle-flicker absolute inset-0 h-full w-full object-cover object-center"
          />
          <VhsCanvasOverlay
            mode={progress.secretUnlocked ? 'crimson' : 'subtle'}
            className="absolute inset-0 z-[5] opacity-70"
          />
          <div
            aria-hidden="true"
            className={`absolute inset-0 transition-colors duration-700 ${
              progress.secretUnlocked
                ? 'bg-gradient-to-r from-[#140608]/95 via-[#0B0B0D]/64 to-[#1A0507]/30'
                : 'bg-gradient-to-r from-[#0B0B0D]/92 via-[#0B0B0D]/58 to-[#0B0B0D]/28'
            }`}
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-[#0B0B0D] via-transparent to-[#0B0B0D]/60"
          />

          <div className="relative z-10 mx-auto w-full max-w-[1200px] px-6 lg:px-10">
            <h1 className="horror-ink-shadow font-display max-w-4xl text-[clamp(2.05rem,6.4vw,5.6rem)] leading-[1.15] tracking-[0.05em] text-[#FAF7F2]">
              <span className="block whitespace-nowrap">見てはいけない、</span>
              <span className="block whitespace-nowrap">
                {progress.secretUnlocked ? '四〇四号室の記録。' : '深夜の記録。'}
              </span>
            </h1>

            <p className="mt-7 max-w-xl text-base leading-[1.9] text-[#D6D0C6]">
              {progress.secretUnlocked ? (
                <>
                  <span className="block">四〇四の鍵が外れました。</span>
                  <span className="block">
                    今夜、ここを開いた人数は、さっきより一人だけ多いままです。
                  </span>
                </>
              ) : (
                <>
                  <span className="block">開いたまま戻ってこなかった人がいます。</span>
                  <span className="block">部屋の明かりは、消さないでください。</span>
                </>
              )}
            </p>

            <div className="mt-10">
              <a
                href="#experiences"
                className="inline-flex items-center gap-3 whitespace-nowrap bg-[#9F1219] px-7 py-3.5 text-sm font-semibold tracking-[0.06em] text-[#FAF7F2] transition-colors duration-150 hover:bg-[#B91C1C] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#DC2626]"
              >
                <span>記録を開く</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </a>
            </div>
          </div>
        </section>

        {/* Horror Archives Showcase — 4 curated exhibition acts with deliberate scale contrast */}
        <section
          id="experiences"
          aria-labelledby="experiences-heading"
          className="mx-auto w-full max-w-[1200px] px-6 py-24 lg:px-10"
        >
          {/* Editorial section header */}
          <div className="grid gap-6 border-b border-white/10 pb-10 lg:grid-cols-[1fr_1.15fr] lg:items-end">
            <div>
              <h2
                id="experiences-heading"
                className="font-display text-3xl tracking-[0.04em] text-[#FAF7F2] sm:text-4xl"
              >
                九つの怪異記録
              </h2>
            </div>

            <div className="flex flex-col gap-3 lg:items-end lg:text-right">
              <p className="jp-phrase max-w-xl text-base leading-[1.85] text-[#A8A298] lg:text-left">
                途中で閉じても、翌晩また開いた状態に戻っています。見始めたら最後まで見届けてください。
              </p>
              <p className="text-sm text-[#8E887F] tabular-nums lg:w-full lg:max-w-xl lg:text-left">
                閲覧済み {progress.completedExperiences.length} / {HORROR_EXPERIENCES.length} 件
              </p>
            </div>
          </div>

          {/* Act I: Asymmetric 7:5 Lead Duo (wide crowd streetscape vs portrait doorway silhouette) */}
          <div className="mt-14 grid gap-10 lg:grid-cols-12 lg:items-start lg:gap-12">
            {LEAD_WIDE_EXPERIENCE && (() => {
              const exp = LEAD_WIDE_EXPERIENCE;
              const cleared = progress.completedExperiences.includes(exp.id);
              return (
                <article className="lg:col-span-7">
                  <button
                    type="button"
                    onClick={() => handleOpenExperience(exp.id)}
                    className="group block w-full text-left focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#DC2626]"
                  >
                    <div className="relative aspect-[16/10] w-full overflow-hidden border border-white/10 bg-[#08080A] transition-colors duration-200 group-hover:border-white/25">
                      {exp.imageSrc && (
                        <img
                          src={exp.imageSrc}
                          alt={exp.imageAlt ?? exp.title}
                          loading="lazy"
                          decoding="async"
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover object-center transition-transform duration-500 group-hover:scale-[1.03]"
                        />
                      )}
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0B0B0D]/75 via-transparent to-transparent"
                      />
                    </div>

                    <div className="mt-6">
                      <p className="text-sm text-[#9E988E] tabular-nums">
                        記録 〇一 · 恐怖度 {exp.scareLevel}/5
                        {cleared ? ' · 閲覧済み' : ''}
                      </p>
                      <h3 className="mt-2.5 text-2xl font-bold tracking-[0.02em] text-[#FAF7F2] transition-colors duration-150 group-hover:text-[#FCA5A5] sm:text-[26px]">
                        {exp.title}
                      </h3>
                      <p className="jp-phrase mt-3 max-w-xl text-base leading-[1.85] text-[#BDB6AC]">
                        {exp.summary}
                      </p>
                      <span className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-[#EAE6DF] transition-colors duration-150 group-hover:text-[#FCA5A5]">
                        <span>{cleared ? 'もう一度' : '開く'}</span>
                        <ArrowRight
                          className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1"
                          aria-hidden="true"
                        />
                      </span>
                    </div>
                  </button>
                </article>
              );
            })()}

            {LEAD_PORTRAIT_EXPERIENCE && (() => {
              const exp = LEAD_PORTRAIT_EXPERIENCE;
              const cleared = progress.completedExperiences.includes(exp.id);
              return (
                <article className="lg:col-span-5 lg:pt-8">
                  <button
                    type="button"
                    onClick={() => handleOpenExperience(exp.id)}
                    className="group block w-full text-left focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#DC2626]"
                  >
                    <div className="relative aspect-[4/3] w-full overflow-hidden border border-white/10 bg-[#08080A] transition-colors duration-200 group-hover:border-white/25 lg:aspect-[4/4.3]">
                      {exp.imageSrc && (
                        <img
                          src={exp.imageSrc}
                          alt={exp.imageAlt ?? exp.title}
                          loading="lazy"
                          decoding="async"
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover object-top transition-transform duration-500 group-hover:scale-[1.03]"
                        />
                      )}
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0B0B0D]/80 via-transparent to-transparent"
                      />
                    </div>

                    <div className="mt-6">
                      <p className="text-sm text-[#9E988E] tabular-nums">
                        記録 〇二 · 恐怖度 {exp.scareLevel}/5
                        {cleared ? ' · 閲覧済み' : ''}
                      </p>
                      <h3 className="mt-2.5 text-2xl font-bold tracking-[0.02em] text-[#FAF7F2] transition-colors duration-150 group-hover:text-[#FCA5A5]">
                        {exp.title}
                      </h3>
                      <p className="jp-phrase mt-3 text-base leading-[1.85] text-[#BDB6AC]">
                        {exp.summary}
                      </p>
                      <span className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-[#EAE6DF] transition-colors duration-150 group-hover:text-[#FCA5A5]">
                        <span>{cleared ? 'もう一度' : '開く'}</span>
                        <ArrowRight
                          className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1"
                          aria-hidden="true"
                        />
                      </span>
                    </div>
                  </button>
                </article>
              );
            })()}
          </div>

          {/* Act II: Full-Width Atmospheric Centerpiece (Cursed Midnight Train) */}
          {WIDESCREEN_EXPERIENCE && (() => {
            const exp = WIDESCREEN_EXPERIENCE;
            const cleared = progress.completedExperiences.includes(exp.id);
            return (
              <article className="group relative mt-20 overflow-hidden border border-white/12 bg-[#08080A]">
                <div className="relative flex min-h-[380px] w-full items-end sm:min-h-[450px]">
                  {exp.imageSrc && (
                    <img
                      src={exp.imageSrc}
                      alt={exp.imageAlt ?? exp.title}
                      loading="lazy"
                      decoding="async"
                      referrerPolicy="no-referrer"
                      className="absolute inset-0 h-full w-full object-cover object-center transition-transform duration-700 group-hover:scale-[1.03]"
                    />
                  )}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#0B0B0D]/95 via-[#0B0B0D]/72 to-[#0B0B0D]/20"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0B0B0D]/92 via-transparent to-[#0B0B0D]/30"
                  />

                  <div className="relative z-10 max-w-xl p-7 sm:p-12">
                    <p className="text-sm text-[#B8B2A8] tabular-nums">
                      記録 〇三 · 恐怖度 {exp.scareLevel}/5
                      {cleared ? ' · 閲覧済み' : ''}
                    </p>
                    <h3 className="font-display mt-3 text-3xl tracking-[0.04em] text-[#FAF7F2] sm:text-4xl">
                      {exp.title}
                    </h3>
                    <p className="jp-phrase mt-4 text-base leading-[1.85] text-[#D6D0C6]">
                      {exp.summary}
                    </p>
                    <div className="mt-7">
                      <button
                        type="button"
                        onClick={() => handleOpenExperience(exp.id)}
                        className="inline-flex items-center gap-2.5 whitespace-nowrap bg-[#9F1219] px-6 py-3 text-sm font-semibold tracking-[0.05em] text-[#FAF7F2] transition-colors duration-150 hover:bg-[#B91C1C] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#DC2626]"
                      >
                        <span>{cleared ? 'もう一度' : 'ホームへ降りる'}</span>
                        <ArrowRight className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            );
          })()}

          {/* Act III: Open-Canvas 3-Column Media Artifacts (Red Room, CCTV 404, Cursed Radio) */}
          <div className="mt-20 border-t border-white/10 pt-14">
            <div className="grid gap-10 md:grid-cols-3 lg:gap-12">
              {GALLERY_EXPERIENCES.map((exp, idx) => {
                const cleared = progress.completedExperiences.includes(exp.id);
                return (
                  <article key={exp.id}>
                    <button
                      type="button"
                      onClick={() => handleOpenExperience(exp.id)}
                      className="group flex h-full w-full flex-col text-left focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#DC2626]"
                    >
                      <div className="relative aspect-[16/10] w-full overflow-hidden border border-white/10 bg-[#08080A] transition-colors duration-200 group-hover:border-white/25">
                        {exp.imageSrc && (
                          <img
                            src={exp.imageSrc}
                            alt={exp.imageAlt ?? exp.title}
                            loading="lazy"
                            decoding="async"
                            referrerPolicy="no-referrer"
                            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                          />
                        )}
                      </div>

                      <p className="mt-5 text-sm text-[#9E988E] tabular-nums">
                        記録 {GALLERY_NUMERALS[idx]} · 恐怖度 {exp.scareLevel}/5
                        {cleared ? ' · 閲覧済み' : ''}
                      </p>
                      <h3 className="mt-2 text-xl font-bold text-[#FAF7F2] transition-colors duration-150 group-hover:text-[#FCA5A5]">
                        {exp.title}
                      </h3>
                      <p className="jp-phrase mt-2.5 flex-1 text-sm leading-[1.85] text-[#BDB6AC]">
                        {exp.summary}
                      </p>
                      <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-[#D6D0C6] transition-colors duration-150 group-hover:text-[#FCA5A5]">
                        <span>{cleared ? 'もう一度' : '開く'}</span>
                        <ArrowRight
                          className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-1"
                          aria-hidden="true"
                        />
                      </span>
                    </button>
                  </article>
                );
              })}
            </div>
          </div>

          {/* Act IV: Horizontal Sealed Dossier Ledger (breaks 3x2 grid monotony) */}
          <div className="mt-20 border-t border-white/10 divide-y divide-white/10">
            {DOSSIER_EXPERIENCES.map((exp, idx) => {
              const cleared = progress.completedExperiences.includes(exp.id);
              const visualKind =
                exp.id === 'spot-anomaly'
                  ? 'spot-anomaly'
                  : exp.id === 'mirror-test'
                    ? 'mirror-test'
                    : 'deleted-thread';
              return (
                <article key={exp.id}>
                  <button
                    type="button"
                    onClick={() => handleOpenExperience(exp.id)}
                    className="group grid w-full grid-cols-1 items-center gap-6 py-8 text-left transition-colors duration-150 hover:bg-white/[0.015] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#DC2626] md:grid-cols-[240px_1fr_auto] md:gap-8 lg:grid-cols-[280px_1fr_auto]"
                  >
                    <DossierVisual kind={visualKind} />

                    <div className="min-w-0">
                      <p className="text-sm text-[#9E988E] tabular-nums">
                        記録 {DOSSIER_NUMERALS[idx]} · 恐怖度 {exp.scareLevel}/5
                        {cleared ? ' · 閲覧済み' : ''}
                      </p>
                      <h3 className="mt-2 text-xl font-bold text-[#FAF7F2] transition-colors duration-150 group-hover:text-[#FCA5A5] sm:text-2xl">
                        {exp.title}
                      </h3>
                      <p className="jp-phrase mt-2.5 max-w-lg text-sm leading-[1.85] text-[#BDB6AC]">
                        {exp.summary}
                      </p>
                    </div>

                    <span className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap text-sm font-medium text-[#D6D0C6] transition-colors duration-150 group-hover:text-[#FCA5A5] md:pr-2">
                      <span>{cleared ? 'もう一度' : '開く'}</span>
                      <ArrowRight
                        className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1"
                        aria-hidden="true"
                      />
                    </span>
                  </button>
                </article>
              );
            })}
          </div>
        </section>

        {/* Scary Story Archive */}
        <StoryArchive
          stories={HORROR_STORIES}
          readIds={progress.readStories}
          bookmarkedIds={progress.bookmarkedStories}
          secretUnlocked={progress.secretUnlocked}
          onUnlockSecret={handleUnlockSecret}
          onSelectStory={handleSelectStory}
        />

        {/* Editorial Notice & Archive Progress Entry */}
        <section
          id="notice"
          aria-labelledby="notice-heading"
          className="mx-auto w-full max-w-[1200px] border-t border-white/10 px-6 py-24 lg:px-10"
        >
          <div className="grid gap-12 lg:grid-cols-[1.25fr_1fr] lg:items-start">
            <div>
              <h2
                id="notice-heading"
                className="font-display text-3xl tracking-[0.04em] text-[#FAF7F2]"
              >
                閲覧上の注意
              </h2>
              <p className="jp-phrase mt-5 max-w-xl text-base leading-[1.9] text-[#A8A298]">
                収録されている記録と怖い話はすべて創作です。端末情報の取得やブラウザの妨害は行いません。
              </p>
              <p className="jp-phrase mt-3 max-w-xl text-base leading-[1.9] text-[#A8A298]">
                音量や演出の強さは、右上の「音量・設定」からいつでも変更できます。
              </p>
            </div>

            <div className="border-t border-white/15 pt-7 lg:border lg:border-white/10 lg:bg-[#111115] lg:p-8">
              <h3 className="text-xl font-bold text-[#FAF7F2]">
                現在の閲覧状況
              </h3>
              <p className="jp-phrase mt-3 text-base leading-[1.85] text-[#C7C1B7] tabular-nums">
                怪異記録 {progress.completedExperiences.length} / {HORROR_EXPERIENCES.length} 件、怖い話 {progress.readStories.length} / {visibleStoryCount} 編を閲覧済みです。
              </p>
              <div className="mt-6">
                <button
                  type="button"
                  onClick={() => setRecordOpen(true)}
                  className="inline-flex items-center gap-2 whitespace-nowrap border border-white/25 bg-transparent px-5 py-2.5 text-sm font-medium text-[#FAF7F2] transition-colors duration-150 hover:border-[#EAE6DF] hover:bg-white/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#DC2626]"
                >
                  <span>閲覧記録を見る</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
        </section>
      </main>

      {secretUnlockNotice && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 max-w-sm border border-[#B91C1C]/60 bg-[#120709]/95 px-5 py-4 text-sm text-[#FECACA] shadow-2xl backdrop-blur-md"
        >
          <p className="font-display text-base text-[#FAF7F2]">四〇四号室の封鎖が解かれました</p>
          <p className="mt-1 text-xs leading-relaxed text-[#FCA5A5]">
            非公開だった管理日誌が怖い話一覧に追加されました。画面の気配が変わっています。
          </p>
        </div>
      )}

      <footer className="border-t border-white/10 bg-[#08080A]">
        <div className="mx-auto flex max-w-[1200px] flex-col gap-4 px-6 py-12 text-sm text-[#9E988E] sm:flex-row sm:items-center sm:justify-between lg:px-10">
          <div className="flex flex-wrap items-baseline gap-5">
            <p className="font-display text-lg tracking-[0.12em] text-[#EAE6DF]">深夜閲覧室</p>
            <p
              data-testid="archive-counter"
              className={`text-xs tabular-nums ${
                progress.secretUnlocked ? 'text-[#FCA5A5]' : 'text-[#7F7970]'
              }`}
            >
              {progress.secretUnlocked
                ? '閲覧カウンタ：000404 · 封鎖解除済'
                : `閲覧カウンタ：${formatVisitorCounter(
                    4182,
                    visitCount,
                    progress.completedExperiences.length,
                    progress.readStories.length
                  )} · 既読 ${progress.readStories.length}`}
            </p>
          </div>
          <p>収録内容はすべて創作です。深夜の閲覧は音量にご注意ください。</p>
        </div>
      </footer>

      {recordOpen && (
        <ArchiveRecordModal
          open={recordOpen}
          progress={progress}
          experiences={HORROR_EXPERIENCES}
          stories={HORROR_STORIES}
          onOpenExperience={handleOpenExperience}
          onOpenStory={handleSelectStory}
          onJumpToSecret={handleJumpToSecretDossier}
          onResetProgress={handleResetProgress}
          onClose={() => setRecordOpen(false)}
        />
      )}
    </div>
  );
}
