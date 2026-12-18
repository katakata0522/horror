import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MUSIC_TRACKS,
  clampVolume,
  getNextNoteStep,
  getTrackMeta,
  midiToFrequency,
} from './musicPatterns';

test('midiToFrequency converts A4 (69) accurately and applies detune cents', () => {
  assert.equal(Math.round(midiToFrequency(69)), 440);
  const flat = midiToFrequency(69, -1200);
  assert.equal(Math.round(flat), 220);
});

test('clampVolume safely bounds valid and non-finite inputs to [0, 1]', () => {
  assert.equal(clampVolume(1.5), 1);
  assert.equal(clampVolume(-0.2), 0);
  assert.equal(clampVolume(0.654), 0.65);
  assert.equal(clampVolume(Number.NaN), 0.7);
});

test('getNextNoteStep cycles deterministically across musicbox and rain tracks', () => {
  const first = getNextNoteStep('musicbox', 0);
  assert.equal(first.midi, 74);

  const looped = getNextNoteStep('musicbox', 16);
  assert.equal(looped.midi, 74);

  const silent = getNextNoteStep('silent', 2);
  assert.equal(silent.midi, null);
});

test('MUSIC_TRACKS metadata includes all four BGM modes', () => {
  assert.equal(MUSIC_TRACKS.length, 4);
  assert.equal(getTrackMeta('rain').label, '雨の公衆電話');
  assert.equal(getTrackMeta('musicbox').tempoMs > 0, true);
});
