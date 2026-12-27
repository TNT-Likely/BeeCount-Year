// All times are milliseconds on the caller's monotonic clock.
const OrbitTimeline = (() => {
  const duration = 60000;

  function create(cards) {
    if (!Array.isArray(cards) || cards.length < 3 || cards.length > 5)
      throw new RangeError('A film needs three to five discoveries.');

    const scenes = [
      { kind: 'intro', start: 0 },
      ...cards.map((card, i) => ({ kind: 'discovery', card, start: 6000 + (40000 * i) / cards.length })),
      { kind: 'letter', start: 46000 },
      { kind: 'home', start: 53000 },
      { kind: 'end', start: duration },
    ];
    let elapsed = 0;
    let anchor = null;

    function advance(now) {
      if (!Number.isFinite(now)) throw new TypeError('Expected a clock timestamp.');
      if (!anchor) return;
      // A queued animation frame can carry a timestamp older than the last input event.
      const position = anchor.position + (now - anchor.time);
      elapsed = Math.min(duration, Math.max(elapsed, position));
      if (elapsed === duration) anchor = null;
    }

    function sceneIndex() {
      let index = 0;
      while (index + 1 < scenes.length && scenes[index + 1].start <= elapsed) index++;
      return index;
    }

    function snapshot() {
      const index = sceneIndex();
      const { kind, card = null, start } = scenes[index];
      const end = scenes[index + 1]?.start ?? duration;
      const ended = elapsed === duration;
      return {
        elapsed,
        duration,
        progress: elapsed / duration,
        playing: anchor !== null,
        ended,
        index,
        kind,
        card,
        start,
        end,
        sceneElapsed: elapsed - start,
        sceneProgress: ended ? 1 : (elapsed - start) / (end - start),
      };
    }

    function moveTo(ms, now) {
      elapsed = Math.max(0, Math.min(duration, ms));
      if (anchor) anchor = elapsed === duration ? null : { time: now, position: elapsed };
      return snapshot();
    }

    function step(direction, now) {
      advance(now);
      const index = Math.max(0, Math.min(scenes.length - 1, sceneIndex() + direction));
      return moveTo(scenes[index].start, now);
    }

    return {
      read(now) {
        advance(now);
        return snapshot();
      },
      play(now) {
        const wasPlaying = anchor !== null;
        advance(now);
        if (!wasPlaying) {
          if (elapsed === duration) elapsed = 0;
          anchor = { time: now, position: elapsed };
        }
        return snapshot();
      },
      pause(now) {
        advance(now);
        anchor = null;
        return snapshot();
      },
      seek(ms, now) {
        if (!Number.isFinite(ms)) throw new TypeError('Expected a playback position.');
        advance(now);
        return moveTo(ms, now);
      },
      previous: (now) => step(-1, now),
      next: (now) => step(1, now),
    };
  }

  return { create };
})();
