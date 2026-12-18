import { ArrowLeft } from 'lucide-react';
import { HORROR_EXPERIENCES } from '../data/experiences';
import { HORROR_STORIES } from '../data/stories';
import type {
  ExperienceContinuationProps,
  ExperienceId,
  MusicTrackId,
  ScareIntensity,
  TrainEndingId,
} from '../types/horror';
import {
  RELATED_STORY_BY_EXPERIENCE,
  getNextRecommendedExperience,
} from '../utils/archiveLogic';
import { SettingsPopover } from './SettingsPopover';
import { CctvExperience } from './experiences/CctvExperience';
import { CursedRadioExperience } from './experiences/CursedRadioExperience';
import { CursedTrainExperience } from './experiences/CursedTrainExperience';
import { DeletedThreadExperience } from './experiences/DeletedThreadExperience';
import { DontSearchExperience } from './experiences/DontSearchExperience';
import { MidnightCallExperience } from './experiences/MidnightCallExperience';
import { MirrorTestExperience } from './experiences/MirrorTestExperience';
import { RedRoomExperience } from './experiences/RedRoomExperience';
import { SpotAnomalyExperience } from './experiences/SpotAnomalyExperience';

interface ExperienceStageProps {
  experienceId: ExperienceId;
  completedExperiences: readonly ExperienceId[];
  intensity: ScareIntensity;
  soundEnabled: boolean;
  musicTrack: MusicTrackId;
  musicPlaying: boolean;
  volume: number;
  trainEndings: readonly TrainEndingId[];
  onRecordTrainEnding: (endingId: TrainEndingId) => void;
  onChangeIntensity: (next: ScareIntensity) => void;
  onToggleSound: () => void;
  onChangeTrack: (track: MusicTrackId) => void;
  onToggleMusic: () => void;
  onChangeVolume: (next: number) => void;
  onOpenExperience: (id: ExperienceId) => void;
  onOpenStoryById: (storyId: string) => void;
  onComplete: (id: ExperienceId) => void;
  onExit: () => void;
}

export function ExperienceStage({
  experienceId,
  completedExperiences,
  intensity,
  soundEnabled,
  musicTrack,
  musicPlaying,
  volume,
  trainEndings,
  onRecordTrainEnding,
  onChangeIntensity,
  onToggleSound,
  onChangeTrack,
  onToggleMusic,
  onChangeVolume,
  onOpenExperience,
  onOpenStoryById,
  onComplete,
  onExit,
}: ExperienceStageProps) {
  const handleDone = () => onComplete(experienceId);

  const nextExp = getNextRecommendedExperience(
    experienceId,
    completedExperiences,
    HORROR_EXPERIENCES
  );
  const relatedStoryId = RELATED_STORY_BY_EXPERIENCE[experienceId];
  const relatedStory = HORROR_STORIES.find((s) => s.id === relatedStoryId && !s.secretOnly);

  const continuation: ExperienceContinuationProps = {
    nextExperienceLabel: nextExp?.title,
    onNextExperience: nextExp ? () => onOpenExperience(nextExp.id) : undefined,
    relatedStoryTitle: relatedStory?.title,
    onOpenRelatedStory: relatedStory ? () => onOpenStoryById(relatedStory.id) : undefined,
  };

  return (
    <section
      aria-label="怪異体験ステージ"
      data-testid="experience-stage"
      className="min-h-screen bg-[#0B0B0D] px-4 pt-5 pb-20 sm:px-8"
    >
      {/* Quiet, distraction-free stage header with unified 音量・設定 popover */}
      <div className="mx-auto mb-7 flex w-full max-w-5xl items-center justify-between gap-4 border-b border-white/10 pb-3.5">
        <button
          type="button"
          onClick={onExit}
          className="inline-flex items-center gap-2 whitespace-nowrap text-sm font-medium text-[#D6D0C6] transition-colors duration-150 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#DC2626]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>一覧へ戻る</span>
        </button>

        <SettingsPopover
          title="音量・演出の設定"
          intensity={intensity}
          onChangeIntensity={onChangeIntensity}
          soundEnabled={soundEnabled}
          onToggleSound={onToggleSound}
          musicTrack={musicTrack}
          musicPlaying={musicPlaying}
          onChangeTrack={onChangeTrack}
          onToggleMusic={onToggleMusic}
          volume={volume}
          onChangeVolume={onChangeVolume}
        />
      </div>

      {experienceId === 'dont-search' && (
        <DontSearchExperience
          intensity={intensity}
          onComplete={handleDone}
          onExit={onExit}
          {...continuation}
        />
      )}
      {experienceId === 'red-room' && (
        <RedRoomExperience
          intensity={intensity}
          onComplete={handleDone}
          onExit={onExit}
          {...continuation}
        />
      )}
      {experienceId === 'midnight-call' && (
        <MidnightCallExperience
          intensity={intensity}
          onComplete={handleDone}
          onExit={onExit}
          {...continuation}
        />
      )}
      {experienceId === 'cctv-404' && (
        <CctvExperience
          intensity={intensity}
          onComplete={handleDone}
          onExit={onExit}
          {...continuation}
        />
      )}
      {experienceId === 'mirror-test' && (
        <MirrorTestExperience
          intensity={intensity}
          onComplete={handleDone}
          onExit={onExit}
          {...continuation}
        />
      )}
      {experienceId === 'deleted-thread' && (
        <DeletedThreadExperience
          intensity={intensity}
          onComplete={handleDone}
          onExit={onExit}
          {...continuation}
        />
      )}
      {experienceId === 'cursed-radio' && (
        <CursedRadioExperience
          intensity={intensity}
          onComplete={handleDone}
          onExit={onExit}
          {...continuation}
        />
      )}
      {experienceId === 'cursed-train' && (
        <CursedTrainExperience
          intensity={intensity}
          discoveredEndings={trainEndings}
          onRecordEnding={onRecordTrainEnding}
          onComplete={handleDone}
          onExit={onExit}
          {...continuation}
        />
      )}
      {experienceId === 'spot-anomaly' && (
        <SpotAnomalyExperience
          intensity={intensity}
          onComplete={handleDone}
          onExit={onExit}
          {...continuation}
        />
      )}
    </section>
  );
}
