import type {
  ArchiveProgress,
  ExperienceId,
  HorrorExperience,
  HorrorStory,
  MusicTrackId,
  RedRoomChoice,
  RedRoomPopup,
  ScareIntensity,
  StoryCategory,
  StorySortOrder,
  TrainEndingId,
  UserPreferences,
} from '../types/horror';
import { clampVolume } from './musicPatterns';

export const SECRET_ARCHIVE_CODE = '404';
export const TOTAL_TRAIN_ENDINGS = 5;

export const RELATED_STORY_BY_EXPERIENCE: Record<ExperienceId, string> = {
  'dont-search': 'old-archive-mirror-hall',
  'midnight-call': 'voicemail-clock',
  'red-room': 'white-counter',
  'cctv-404': 'room-404-handover-note',
  'cursed-train': 'kurobuchi-timetable-record',
  'cursed-radio': 'recorded-sleeptalk',
  'spot-anomaly': 'moving-greeting',
  'mirror-test': 'elevator-mirror',
  'deleted-thread': 'updating-blog',
};

export const DEFAULT_PROGRESS: ArchiveProgress = {
  completedExperiences: [],
  readStories: [],
  bookmarkedStories: [],
  secretUnlocked: false,
  trainEndings: [],
};

export const DEFAULT_PREFERENCES: UserPreferences = {
  intensity: 'normal',
  soundEnabled: true,
  musicTrack: 'musicbox',
  volume: 0.75,
};

const VALID_INTENSITIES: ReadonlySet<string> = new Set<ScareIntensity>([
  'mild',
  'normal',
  'intense',
]);

const VALID_TRACKS: ReadonlySet<string> = new Set<MusicTrackId>([
  'musicbox',
  'corridor',
  'rain',
  'silent',
]);

const VALID_TRAIN_ENDINGS: ReadonlySet<string> = new Set<TrainEndingId>([
  'ending-escape-car',
  'ending-escape-tracks',
  'ending-confront-woman',
  'ending-attendant',
  'ending-look-back',
]);

const LEGACY_TRAIN_ENDING_MAP: Record<string, TrainEndingId> = {
  'ending-a': 'ending-escape-tracks',
  'ending-b': 'ending-confront-woman',
  'ending-c': 'ending-look-back',
};

const VALID_EXPERIENCE_IDS: ReadonlySet<string> = new Set<ExperienceId>([
  'dont-search',
  'red-room',
  'midnight-call',
  'cctv-404',
  'mirror-test',
  'deleted-thread',
  'cursed-radio',
  'cursed-train',
  'spot-anomaly',
]);

export function parseUserPreferences(raw: string | null): UserPreferences {
  if (!raw) return { ...DEFAULT_PREFERENCES };
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return { ...DEFAULT_PREFERENCES };
    }
    const obj = parsed as Partial<UserPreferences>;
    const intensity: ScareIntensity =
      typeof obj.intensity === 'string' && VALID_INTENSITIES.has(obj.intensity)
        ? (obj.intensity as ScareIntensity)
        : DEFAULT_PREFERENCES.intensity;
    const soundEnabled =
      typeof obj.soundEnabled === 'boolean'
        ? obj.soundEnabled
        : DEFAULT_PREFERENCES.soundEnabled;
    const musicTrack: MusicTrackId =
      typeof obj.musicTrack === 'string' && VALID_TRACKS.has(obj.musicTrack)
        ? (obj.musicTrack as MusicTrackId)
        : DEFAULT_PREFERENCES.musicTrack;
    const volume =
      typeof obj.volume === 'number' && Number.isFinite(obj.volume)
        ? clampVolume(obj.volume)
        : DEFAULT_PREFERENCES.volume;
    return { intensity, soundEnabled, musicTrack, volume };
  } catch {
    return { ...DEFAULT_PREFERENCES };
  }
}

export function parseArchiveProgress(raw: string | null): ArchiveProgress {
  if (!raw) return { ...DEFAULT_PROGRESS };
  try {
    const parsedRaw: unknown = JSON.parse(raw);
    if (!parsedRaw || typeof parsedRaw !== 'object' || Array.isArray(parsedRaw)) {
      return { ...DEFAULT_PROGRESS };
    }
    const parsed = parsedRaw as Partial<ArchiveProgress>;
    const completedExperiences = Array.isArray(parsed.completedExperiences)
      ? Array.from(
          new Set(
            parsed.completedExperiences.filter(
              (id): id is ExperienceId => typeof id === 'string' && VALID_EXPERIENCE_IDS.has(id)
            )
          )
        )
      : [];
    const readStories = Array.isArray(parsed.readStories)
      ? Array.from(new Set(parsed.readStories.filter((id): id is string => typeof id === 'string')))
      : [];
    const bookmarkedStories = Array.isArray(parsed.bookmarkedStories)
      ? Array.from(
          new Set(parsed.bookmarkedStories.filter((id): id is string => typeof id === 'string'))
        )
      : [];
    const secretUnlocked = Boolean(parsed.secretUnlocked);
    const trainEndings = Array.isArray(parsed.trainEndings)
      ? Array.from(
          new Set(
            parsed.trainEndings
              .map((id) =>
                typeof id === 'string' && id in LEGACY_TRAIN_ENDING_MAP
                  ? LEGACY_TRAIN_ENDING_MAP[id]
                  : id
              )
              .filter(
                (id): id is TrainEndingId =>
                  typeof id === 'string' && VALID_TRAIN_ENDINGS.has(id)
              )
          )
        )
      : [];
    return { completedExperiences, readStories, bookmarkedStories, secretUnlocked, trainEndings };
  } catch {
    return { ...DEFAULT_PROGRESS };
  }
}

export function recordTrainEnding(
  progress: ArchiveProgress,
  endingId: TrainEndingId
): ArchiveProgress {
  if (progress.trainEndings.includes(endingId)) {
    return progress;
  }
  return {
    ...progress,
    trainEndings: [...progress.trainEndings, endingId],
  };
}

export function normalizeArchiveCode(input: string): string {
  return input
    .trim()
    .replace(/[０-９]/g, (ch) => String.fromCharCode(ch.charCodeAt(0) - 0xfee0))
    .replace(/\s+/g, '');
}

export function unlockSecretArchive(
  progress: ArchiveProgress,
  rawCode: string
): { unlocked: boolean; nextProgress: ArchiveProgress } {
  const normalized = normalizeArchiveCode(rawCode);
  if (normalized !== SECRET_ARCHIVE_CODE) {
    return { unlocked: false, nextProgress: progress };
  }
  if (progress.secretUnlocked) {
    return { unlocked: true, nextProgress: progress };
  }
  return {
    unlocked: true,
    nextProgress: {
      ...progress,
      secretUnlocked: true,
    },
  };
}

export function markExperienceCompleted(
  progress: ArchiveProgress,
  id: ExperienceId
): ArchiveProgress {
  if (progress.completedExperiences.includes(id)) {
    return progress;
  }
  return {
    ...progress,
    completedExperiences: [...progress.completedExperiences, id],
  };
}

export function markStoryRead(progress: ArchiveProgress, storyId: string): ArchiveProgress {
  if (progress.readStories.includes(storyId)) {
    return progress;
  }
  return {
    ...progress,
    readStories: [...progress.readStories, storyId],
  };
}

export function toggleStoryBookmark(progress: ArchiveProgress, storyId: string): ArchiveProgress {
  const exists = progress.bookmarkedStories.includes(storyId);
  return {
    ...progress,
    bookmarkedStories: exists
      ? progress.bookmarkedStories.filter((id) => id !== storyId)
      : [...progress.bookmarkedStories, storyId],
  };
}

export function filterStories(
  stories: readonly HorrorStory[],
  options: {
    category: StoryCategory;
    query: string;
    bookmarkedOnly: boolean;
    bookmarkedIds: readonly string[];
    sortOrder?: StorySortOrder;
    includeSecret?: boolean;
  }
): HorrorStory[] {
  const normalizedQuery = options.query.trim().toLowerCase();
  const matched = stories.filter((story) => {
    if (story.secretOnly && !options.includeSecret) {
      return false;
    }
    if (options.category !== 'すべて' && story.category !== options.category) {
      return false;
    }
    if (options.bookmarkedOnly && !options.bookmarkedIds.includes(story.id)) {
      return false;
    }
    if (normalizedQuery.length > 0) {
      const haystack = `${story.title} ${story.lead} ${story.category} ${story.paragraphs.join(' ')}`.toLowerCase();
      if (!haystack.includes(normalizedQuery)) {
        return false;
      }
    }
    return true;
  });

  if (options.sortOrder === 'scariest') {
    return [...matched].sort((a, b) => b.scareLevel - a.scareLevel || b.readMinutes - a.readMinutes);
  }
  if (options.sortOrder === 'shortest') {
    return [...matched].sort((a, b) => a.readMinutes - b.readMinutes || b.scareLevel - a.scareLevel);
  }
  return matched;
}

export function getVisitorRank(
  completedCount: number,
  readCount: number,
  secretUnlocked = false
): { label: string; note: string } {
  const score = completedCount * 2 + readCount + (secretUnlocked ? 4 : 0);
  if (score >= 24) {
    return {
      label: '四〇四号室の観測者',
      note: '封鎖記録を含め、閲覧室の奥底まで踏み込みました。今夜は画面を早めに閉じてください。',
    };
  }
  if (score >= 16) {
    return {
      label: '深層閲覧者',
      note: 'ほとんどの怪異記録に目を通しました。まだ開いていない扉の向こうに気配が残っています。',
    };
  }
  if (score >= 8) {
    return {
      label: '深夜の目撃者',
      note: '複数の異変を最後まで見届けました。残りの記録も静かに待っています。',
    };
  }
  if (score >= 3) {
    return {
      label: '初見の訪問者',
      note: '閲覧室の扉を少しだけ開いた状態です。まだ奥の記録が残っています。',
    };
  }
  return {
    label: '未確認',
    note: 'まだどの記録も開いていません。気になる記録から確かめてみてください。',
  };
}

const RED_ROOM_SCRIPT_NO: ReadonlyArray<{ title: string; message: string }> = [
  { title: '確認', message: 'あなたは　　　好きですか？' },
  { title: 'Microsoft Internet Explorer', message: 'いいえを選んでも、画面の裏側には残ります。' },
  { title: 'Microsoft Internet Explorer', message: '嘘をついても分かります。あなたは赤い部屋が好きですか？' },
  { title: '再確認', message: 'もうすぐあなたの番です。本当に嫌いですか？' },
  { title: '警告：赤い部屋（応答なし）', message: 'うしろのドア、閉め忘れていませんか？' },
  { title: '赤い部屋', message: '逃げられないよ。今、見えています。' },
];

const RED_ROOM_SCRIPT_YES: ReadonlyArray<{ title: string; message: string }> = [
  { title: '確認', message: 'あなたは　　　好きですか？' },
  { title: 'Microsoft Internet Explorer', message: '……よかった。あなたも赤い部屋が好きなんですね。' },
  { title: 'Microsoft Internet Explorer', message: '素直に答えてくれてありがとう。もう少しだけ近くへ来ます。' },
  { title: '招待', message: 'もう部屋は用意してあります。今夜から一緒ですね。' },
  { title: '警告：赤い部屋（応答なし）', message: 'そんなに好きなら、もう向こうへ戻らなくていいよ。' },
  { title: '赤い部屋', message: '約束したよね。今、扉が開きます。' },
];

const RED_ROOM_SCRIPT_CLOSE: ReadonlyArray<{ title: string; message: string }> = [
  { title: '確認', message: 'あなたは　　　好きですか？' },
  { title: 'Microsoft Internet Explorer', message: '閉じようとしましたね。あなたは赤い部屋が好きですか？' },
  { title: 'Microsoft Internet Explorer', message: '×を押すたび、抜けていた文字が埋まっていきます。' },
  { title: '閉じられません', message: '何回閉じても、もう消えないよ。' },
  { title: '警告：赤い部屋（応答なし）', message: '閉じるボタンは、最初から効いていません。' },
  { title: '赤い部屋', message: 'もう逃げ場はありません。見ています。' },
];

export function createNextRedRoomPopup(
  step: number,
  choice: RedRoomChoice = 'no'
): RedRoomPopup {
  const script =
    choice === 'yes'
      ? RED_ROOM_SCRIPT_YES
      : choice === 'close'
        ? RED_ROOM_SCRIPT_CLOSE
        : RED_ROOM_SCRIPT_NO;
  const index = Math.min(step, script.length - 1);
  const template = script[index];
  // Deterministic staggered positions that stay safely inside the stage frame
  const positions: ReadonlyArray<[number, number]> = [
    [50, 48],
    [36, 34],
    [64, 38],
    [38, 60],
    [62, 56],
    [50, 46],
  ];
  const [xPercent, yPercent] = positions[index % positions.length];
  return {
    id: step + 1,
    title: template.title,
    message: template.message,
    xPercent,
    yPercent,
    accent: step >= 3 ? 'crimson' : 'dark',
  };
}

export function formatRedRoomRosterTimestamp(date: Date = new Date()): string {
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  const hh = String(date.getHours()).padStart(2, '0');
  const min = String(date.getMinutes()).padStart(2, '0');
  return `${yyyy}/${mm}/${dd} ${hh}:${min}　閲覧者（現在の端末）`;
}

export function getNextRecommendedExperience(
  currentId: ExperienceId,
  completedIds: readonly ExperienceId[],
  experiences: readonly HorrorExperience[]
): HorrorExperience | null {
  const remaining = experiences.filter(
    (exp) => exp.id !== currentId && !completedIds.includes(exp.id)
  );
  if (remaining.length > 0) {
    return remaining[0];
  }
  const idx = experiences.findIndex((exp) => exp.id === currentId);
  if (idx < 0 || experiences.length <= 1) return null;
  return experiences[(idx + 1) % experiences.length];
}

export interface CctvRound {
  round: number;
  anomalousCam: 'CAM-01' | 'CAM-02' | 'CAM-03' | 'CAM-04';
  clueText: string;
}

export const CCTV_ROUNDS: readonly CctvRound[] = [
  {
    round: 1,
    anomalousCam: 'CAM-01',
    clueText: 'エレベーター扉の隙間から、誰もいないのに長い影が伸びている。',
  },
  {
    round: 2,
    anomalousCam: 'CAM-03',
    clueText: '四階廊下の非常灯が赤く濁り、突き当たりに人影が立っている。',
  },
  {
    round: 3,
    anomalousCam: 'CAM-04',
    clueText: '四〇四号室のドアが数センチ開き、レンズをまっすぐ見つめる気配がある。',
  },
];

export function evaluateCctvReport(
  roundIndex: number,
  selectedCam: 'CAM-01' | 'CAM-02' | 'CAM-03' | 'CAM-04'
): { correct: boolean; finished: boolean; nextRoundIndex: number } {
  const current = CCTV_ROUNDS[roundIndex];
  if (!current) {
    return { correct: false, finished: true, nextRoundIndex: roundIndex };
  }
  if (selectedCam !== current.anomalousCam) {
    return { correct: false, finished: false, nextRoundIndex: roundIndex };
  }
  const nextRoundIndex = roundIndex + 1;
  return {
    correct: true,
    finished: nextRoundIndex >= CCTV_ROUNDS.length,
    nextRoundIndex,
  };
}

export function formatHorrorClock(date: Date = new Date()): string {
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}
