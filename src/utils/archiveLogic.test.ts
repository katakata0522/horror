import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_PREFERENCES,
  DEFAULT_PROGRESS,
  TOTAL_TRAIN_ENDINGS,
  buildMirrorClimaxSubline,
  createNextRedRoomPopup,
  evaluateCctvReport,
  filterStories,
  formatHorrorClock,
  formatMidnightClock,
  formatRedRoomRosterTimestamp,
  formatVisitorCounter,
  getMirrorAnswerReaction,
  getNextRecommendedExperience,
  getVisitorRank,
  markExperienceCompleted,
  markStoryRead,
  normalizeArchiveCode,
  parseArchiveProgress,
  parseUserPreferences,
  recordTrainEnding,
  toggleStoryBookmark,
  unlockSecretArchive,
} from './archiveLogic';
import type { HorrorExperience, HorrorStory } from '../types/horror';

const SAMPLE_STORIES: HorrorStory[] = [
  {
    id: 's1',
    title: '午前二時の留守番電話',
    category: '電話・着信',
    scareLevel: 5,
    readMinutes: 4,
    recordedYear: '令和六年',
    lead: '非通知の留守電に録音されていたのは、自分の部屋の時計の音だった。',
    paragraphs: ['本文テキスト1'],
  },
  {
    id: 's2',
    title: '引っ越し先の挨拶',
    category: '意味怖',
    scareLevel: 3,
    readMinutes: 2,
    recordedYear: '令和五年',
    lead: '上の階から聞こえる足音の正体に気づいた夜。',
    paragraphs: ['本文テキスト2'],
    explanation: '最上階だった。',
  },
  {
    id: 's3',
    title: '【封鎖記録 404】深夜閲覧室の管理日誌',
    category: '禁忌・実話風',
    scareLevel: 5,
    readMinutes: 5,
    recordedYear: '令和七年',
    secretOnly: true,
    lead: '鍵番号404で封鎖されていた文書。',
    paragraphs: ['秘密の本文'],
  },
];

test('parseArchiveProgress safely handles invalid JSON, non-objects, validates all 9 experience IDs, and restores secretUnlocked', () => {
  assert.deepEqual(parseArchiveProgress(null), DEFAULT_PROGRESS);
  assert.deepEqual(parseArchiveProgress('not-json'), DEFAULT_PROGRESS);
  assert.deepEqual(parseArchiveProgress('null'), DEFAULT_PROGRESS);
  assert.deepEqual(parseArchiveProgress('[]'), DEFAULT_PROGRESS);

  const parsed = parseArchiveProgress(
    JSON.stringify({
      completedExperiences: ['red-room', 'cursed-radio', 'cursed-train', 'spot-anomaly', 'invalid-id', 'red-room'],
      readStories: ['s1', 's1'],
      bookmarkedStories: ['s2'],
      secretUnlocked: true,
      trainEndings: ['ending-a', 'ending-escape-car', 'invalid-ending', 'ending-a', 'ending-c', 'ending-attendant'],
    })
  );
  assert.deepEqual(parsed, {
    completedExperiences: ['red-room', 'cursed-radio', 'cursed-train', 'spot-anomaly'],
    readStories: ['s1'],
    bookmarkedStories: ['s2'],
    secretUnlocked: true,
    trainEndings: ['ending-escape-tracks', 'ending-escape-car', 'ending-look-back', 'ending-attendant'],
  });
  assert.equal(TOTAL_TRAIN_ENDINGS, 5);
});

test('parseUserPreferences safely validates intensity, soundEnabled, musicTrack, and volume bounds', () => {
  assert.deepEqual(parseUserPreferences(null), DEFAULT_PREFERENCES);
  assert.deepEqual(parseUserPreferences('bad-json'), DEFAULT_PREFERENCES);
  assert.deepEqual(parseUserPreferences('[]'), DEFAULT_PREFERENCES);

  const valid = parseUserPreferences(
    JSON.stringify({
      intensity: 'mild',
      soundEnabled: false,
      musicTrack: 'rain',
      volume: 0.42,
    })
  );
  assert.deepEqual(valid, {
    intensity: 'mild',
    soundEnabled: false,
    musicTrack: 'rain',
    volume: 0.42,
  });

  const clamped = parseUserPreferences(
    JSON.stringify({
      intensity: 'invalid-level',
      soundEnabled: 'yes',
      musicTrack: 'unknown',
      volume: 2.5,
    })
  );
  assert.deepEqual(clamped, {
    intensity: 'normal',
    soundEnabled: true,
    musicTrack: 'musicbox',
    volume: 1,
  });
});

test('progress updates are immutable and idempotent for completions, train endings, and reads', () => {
  const p1 = markExperienceCompleted(DEFAULT_PROGRESS, 'cursed-train');
  assert.deepEqual(p1.completedExperiences, ['cursed-train']);
  assert.equal(markExperienceCompleted(p1, 'cursed-train'), p1);

  const p1b = recordTrainEnding(p1, 'ending-confront-woman');
  assert.deepEqual(p1b.trainEndings, ['ending-confront-woman']);
  assert.equal(recordTrainEnding(p1b, 'ending-confront-woman'), p1b);

  const p2 = markStoryRead(p1, 's1');
  assert.deepEqual(p2.readStories, ['s1']);

  const p3 = toggleStoryBookmark(p2, 's2');
  assert.deepEqual(p3.bookmarkedStories, ['s2']);
  const p4 = toggleStoryBookmark(p3, 's2');
  assert.deepEqual(p4.bookmarkedStories, []);
});

test('unlockSecretArchive accepts half-width and full-width 404 and rejects wrong codes', () => {
  assert.equal(normalizeArchiveCode(' ４０４ '), '404');

  const wrong = unlockSecretArchive(DEFAULT_PROGRESS, '999');
  assert.equal(wrong.unlocked, false);
  assert.equal(wrong.nextProgress.secretUnlocked, false);

  const right = unlockSecretArchive(DEFAULT_PROGRESS, '４０４');
  assert.equal(right.unlocked, true);
  assert.equal(right.nextProgress.secretUnlocked, true);

  const already = unlockSecretArchive(right.nextProgress, '404');
  assert.equal(already.unlocked, true);
  assert.equal(already.nextProgress, right.nextProgress);
});

test('filterStories filters by category, search, bookmarks, secretOnly, and sortOrder', () => {
  const hiddenSecret = filterStories(SAMPLE_STORIES, {
    category: 'すべて',
    query: '',
    bookmarkedOnly: false,
    bookmarkedIds: [],
    includeSecret: false,
  });
  assert.equal(hiddenSecret.length, 2);

  const withSecret = filterStories(SAMPLE_STORIES, {
    category: 'すべて',
    query: '',
    bookmarkedOnly: false,
    bookmarkedIds: [],
    includeSecret: true,
  });
  assert.equal(withSecret.length, 3);

  const sortedShortest = filterStories(SAMPLE_STORIES, {
    category: 'すべて',
    query: '',
    bookmarkedOnly: false,
    bookmarkedIds: [],
    sortOrder: 'shortest',
    includeSecret: true,
  });
  assert.deepEqual(
    sortedShortest.map((s) => s.id),
    ['s2', 's1', 's3']
  );

  const sortedScariest = filterStories(SAMPLE_STORIES, {
    category: 'すべて',
    query: '',
    bookmarkedOnly: false,
    bookmarkedIds: [],
    sortOrder: 'scariest',
    includeSecret: false,
  });
  assert.deepEqual(
    sortedScariest.map((s) => s.id),
    ['s1', 's2']
  );

  const byCategory = filterStories(SAMPLE_STORIES, {
    category: '意味怖',
    query: '',
    bookmarkedOnly: false,
    bookmarkedIds: [],
  });
  assert.equal(byCategory.length, 1);
  assert.equal(byCategory[0].id, 's2');

  const byBookmark = filterStories(SAMPLE_STORIES, {
    category: 'すべて',
    query: '',
    bookmarkedOnly: true,
    bookmarkedIds: ['s2'],
  });
  assert.equal(byBookmark.length, 1);
  assert.equal(byBookmark[0].id, 's2');
});

test('createNextRedRoomPopup differentiates yes, no, and close choices and escalates accent', () => {
  const first = createNextRedRoomPopup(0);
  assert.equal(first.accent, 'dark');
  assert.ok(first.message.includes('好きですか'));

  const yesStep = createNextRedRoomPopup(2, 'yes');
  const noStep = createNextRedRoomPopup(2, 'no');
  const closeStep = createNextRedRoomPopup(2, 'close');
  assert.notEqual(yesStep.message, noStep.message);
  assert.notEqual(closeStep.message, noStep.message);

  const fourth = createNextRedRoomPopup(3, 'yes');
  assert.equal(fourth.accent, 'crimson');
  assert.ok(fourth.xPercent >= 25 && fourth.xPercent <= 75);
});

test('evaluateCctvReport validates all 4 ascending camera rounds and completes on CAM-04', () => {
  const wrong = evaluateCctvReport(0, 'CAM-02');
  assert.equal(wrong.correct, false);
  assert.equal(wrong.finished, false);
  assert.equal(wrong.nextRoundIndex, 0);

  const r1 = evaluateCctvReport(0, 'CAM-01');
  assert.equal(r1.correct, true);
  assert.equal(r1.finished, false);
  assert.equal(r1.nextRoundIndex, 1);

  const r2 = evaluateCctvReport(1, 'CAM-02');
  assert.equal(r2.correct, true);
  assert.equal(r2.finished, false);
  assert.equal(r2.nextRoundIndex, 2);

  const r3 = evaluateCctvReport(2, 'CAM-03');
  assert.equal(r3.correct, true);
  assert.equal(r3.finished, false);
  assert.equal(r3.nextRoundIndex, 3);

  const r4 = evaluateCctvReport(3, 'CAM-04');
  assert.equal(r4.correct, true);
  assert.equal(r4.finished, true);
});

test('getVisitorRank, clocks, visitor counter, mirror reactions, and next recommended experience work as expected', () => {
  assert.equal(getVisitorRank(0, 0).label, '未確認');
  assert.equal(getVisitorRank(6, 6).label, '深層閲覧者');
  assert.equal(getVisitorRank(9, 10, true).label, '四〇四号室の観測者');
  assert.equal(formatHorrorClock(new Date(2026, 0, 1, 2, 7)), '02:07');
  assert.equal(formatMidnightClock(new Date(2026, 0, 1, 16, 14, 9)), '02:14');
  assert.equal(formatMidnightClock(new Date(2026, 0, 1, 16, 14, 9), true), '02:14:09');
  assert.equal(formatMidnightClock(new Date(2026, 0, 1, 3, 5, 42), true), '03:05:42');
  assert.equal(formatVisitorCounter(4183, 1, 2, 3), '004189');
  assert.ok(getMirrorAnswerReaction(0, '明るくついている').includes('明るくついている'));
  assert.ok(getMirrorAnswerReaction(3, '本当は気づいている').includes('気づいている'));
  assert.ok(buildMirrorClimaxSubline(['明るくついている', '', '', '']).includes('明るい部屋'));
  assert.equal(
    formatRedRoomRosterTimestamp(new Date(2026, 11, 18, 2, 14)),
    '2026/12/18 02:14　閲覧者（現在の端末）'
  );

  const sampleExps: HorrorExperience[] = [
    { id: 'dont-search', title: 'A', subtitle: '', scareLevel: 5, summary: '' },
    { id: 'midnight-call', title: 'B', subtitle: '', scareLevel: 5, summary: '' },
    { id: 'red-room', title: 'C', subtitle: '', scareLevel: 4, summary: '' },
  ];
  assert.equal(
    getNextRecommendedExperience('dont-search', ['dont-search', 'midnight-call'], sampleExps)?.id,
    'red-room'
  );
  assert.equal(
    getNextRecommendedExperience('red-room', ['dont-search', 'midnight-call', 'red-room'], sampleExps)?.id,
    'dont-search'
  );
});

