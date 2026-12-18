export type ScareIntensity = 'normal' | 'intense' | 'mild';

export type ScareVariant =
  | 'apparition'
  | 'call-whisper'
  | 'red-room'
  | 'cctv-breach'
  | 'station-fog'
  | 'radio-signal'
  | 'fusuma-eyes'
  | 'mirror-crack'
  | 'bsod-corrupt';

export type TrainEndingId =
  | 'ending-escape-car'
  | 'ending-escape-tracks'
  | 'ending-confront-woman'
  | 'ending-attendant'
  | 'ending-look-back';

export type RedRoomChoice = 'yes' | 'no' | 'close';

export interface ExperienceContinuationProps {
  nextExperienceLabel?: string;
  onNextExperience?: () => void;
  relatedStoryTitle?: string;
  onOpenRelatedStory?: () => void;
}

export type MusicTrackId = 'musicbox' | 'corridor' | 'rain' | 'silent';

export type ExperienceId =
  | 'dont-search'
  | 'red-room'
  | 'midnight-call'
  | 'cctv-404'
  | 'mirror-test'
  | 'deleted-thread'
  | 'cursed-radio'
  | 'cursed-train'
  | 'spot-anomaly';

export interface HorrorExperience {
  id: ExperienceId;
  title: string;
  subtitle: string;
  scareLevel: 1 | 2 | 3 | 4 | 5;
  summary: string;
  imageSrc?: string;
  imageAlt?: string;
}

export type StoryCategory =
  | 'すべて'
  | '電話・着信'
  | '意味怖'
  | 'ネット怪談'
  | '日常の異変'
  | '禁忌・実話風';

export type StorySortOrder = 'default' | 'scariest' | 'shortest';

export interface HorrorStory {
  id: string;
  title: string;
  category: Exclude<StoryCategory, 'すべて'>;
  scareLevel: 1 | 2 | 3 | 4 | 5;
  readMinutes: number;
  recordedYear: string;
  lead: string;
  paragraphs: string[];
  explanation?: string;
  featured?: boolean;
  secretOnly?: boolean;
  imageSrc?: string;
  imageAlt?: string;
}

export interface ArchiveProgress {
  completedExperiences: ExperienceId[];
  readStories: string[];
  bookmarkedStories: string[];
  secretUnlocked: boolean;
  trainEndings: TrainEndingId[];
}

export interface UserPreferences {
  intensity: ScareIntensity;
  soundEnabled: boolean;
  musicTrack: MusicTrackId;
  volume: number;
}

export interface RedRoomPopup {
  id: number;
  title: string;
  message: string;
  xPercent: number;
  yPercent: number;
  accent: 'dark' | 'crimson';
}

export interface CctvFeed {
  id: 'CAM-01' | 'CAM-02' | 'CAM-03' | 'CAM-04';
  label: string;
  location: string;
  normalNote: string;
  anomalyNote: string;
}
