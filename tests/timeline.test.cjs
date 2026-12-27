const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const vm = require('node:vm');

const source = readFileSync(require.resolve('../campaign/timeline.js'), 'utf8');
const { create } = vm.runInNewContext(source + '\nOrbitTimeline');
const cards = ['streak', 'late', 'weekday', 'peak', 'months'].map((id) =>
  Object.freeze({ id, title: id + ' title', line: id + ' line', caption: id + ' caption' }),
);

test('three to five discoveries share exactly 40 seconds and keep their original order', () => {
  for (const count of [3, 4, 5]) {
    const discoveries = Object.freeze(cards.slice(0, count));
    const film = create(discoveries);
    assert.equal(film.read(0).playing, false);
    const scenes = ['intro', ...discoveries.map(() => 'discovery'), 'letter', 'home', 'end'];
    const boundaries = [0, ...discoveries.map((_, i) => 6000 + i * (40000 / count)), 46000, 53000, 60000];
    film.play(0);
    for (const [index, start] of boundaries.entries()) {
      if (index) assert.equal(film.read(start - 0.001).index, index - 1);
      const state = film.read(start);
      const end = boundaries[index + 1] ?? 60000;
      assert.equal(state.duration, 60000);
      assert.equal(state.progress, start / 60000);
      assert.equal(state.index, index);
      assert.equal(state.kind, scenes[index]);
      assert.equal(state.card, discoveries[index - 1] ?? null);
      assert.equal(state.start, start);
      assert.equal(state.end, end);
      assert.equal(state.sceneElapsed, 0);
      assert.equal(state.sceneProgress, start === 60000 ? 1 : 0);
      if (start < end) {
        const mid = film.read((start + end) / 2);
        assert.ok(Math.abs(mid.sceneProgress - 0.5) < 1e-12);
        assert.ok(Math.abs(mid.sceneElapsed - (end - start) / 2) < 1e-9);
      }
    }
  }
});

test('play and pause are idempotent, and time spent in the background is excluded', () => {
  const film = create(cards);
  assert.equal(film.read(10000).elapsed, 0);
  assert.equal(film.play(10000).playing, true);
  assert.equal(film.play(12000).elapsed, 2000);
  const paused = film.pause(16500);
  assert.equal(paused.elapsed, 6500);
  assert.equal(paused.playing, false);
  assert.deepEqual(film.pause(80000), paused);
  assert.deepEqual(film.read(120000), paused);
  assert.equal(film.play(120000).elapsed, 6500);
  assert.equal(film.read(122500).elapsed, 9000);
  assert.equal(film.read(122490).elapsed, 9000);
  assert.equal(film.read(122510).elapsed, 9010);
});

test('a live seek rebases playback and a paused scrub stays paused until explicitly resumed', () => {
  const film = create(cards);
  film.play(2000);
  const jumped = film.seek(48500, 3100);
  assert.equal(jumped.kind, 'letter');
  assert.equal(jumped.sceneElapsed, 2500);
  assert.equal(jumped.playing, true);
  assert.equal(film.read(3600).elapsed, 49000);
  film.pause(3800);
  assert.equal(film.seek(-200, 3900).elapsed, 0);
  assert.equal(film.seek(54000, 4000).playing, false);
  assert.equal(film.seek(14000, 4700).card, cards[1]);
  assert.equal(film.read(7000).elapsed, 14000);
  film.play(7500);
  assert.equal(film.read(8000).elapsed, 14500);
});

test('step uses the current time, snaps to adjacent starts and clamps at both endpoints', () => {
  const film = create(cards);
  assert.equal(film.previous(0).elapsed, 0);
  assert.equal(film.next(0).elapsed, 6000);
  assert.equal(film.next(10).playing, false);
  film.play(20);
  assert.equal(film.previous(8020).elapsed, 14000);
  assert.equal(film.next(9000).elapsed, 22000);
  assert.equal(film.read(9010).elapsed, 22010);
  film.seek(46000, 9020);
  assert.equal(film.next(9020).elapsed, 53000);
  const end = film.next(9020);
  assert.equal(end.ended, true);
  assert.equal(end.playing, false);
  assert.deepEqual(film.next(9030), end);
  const home = film.previous(9040);
  assert.equal(home.elapsed, 53000);
  assert.equal(home.playing, false);
  assert.equal(home.ended, false);
});

test('elapsed time is clamped at the end, and play restarts after completion', () => {
  const film = create(cards);
  film.play(8000);
  assert.equal(film.read(67999).kind, 'home');
  const end = film.read(68000);
  assert.equal(end.kind, 'end');
  assert.equal(end.ended, true);
  assert.equal(end.playing, false);
  assert.equal(end.progress, 1);
  assert.deepEqual(film.read(140000), end);
  assert.equal(film.play(141000).elapsed, 0);
  assert.equal(film.read(141001).elapsed, 1);
  assert.deepEqual(film.play(201000), end);
  film.play(202000);
  assert.deepEqual(film.seek(72000, 202002), end);
  assert.equal(film.seek(0, 202003).playing, false);
});

test('invalid input cannot poison the clock or accidentally consume elapsed time', () => {
  for (const invalid of [null, [], cards.slice(0, 2), [...cards, cards[0]]])
    assert.throws(() => create(invalid), { name: 'RangeError' });
  const film = create(cards);
  film.play(0);
  assert.throws(() => film.pause(NaN), { name: 'TypeError' });
  assert.throws(() => film.seek(Infinity, 99999), { name: 'TypeError' });
  assert.throws(() => film.play(), { name: 'TypeError' });
  assert.equal(film.read(1250).elapsed, 1250);
});
