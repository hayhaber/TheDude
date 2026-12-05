// The Jam's backing band: a chord loop played by drums, bass and a chord
// part in one of the Songwriter band's styles (bandPlayer.js), round and
// round until stopped. Each pass is scheduled ~1.5 s before it starts, the
// drums a little ahead while playing (as the Songwriter's band does).
import { getAudioContext } from '../audioContext';
import { schedulePianoNotes } from '../pianoPlayer';
import { scheduleGuitarNotes } from '../chordPlayer';
import { scheduleBassNotes } from '../bassPlayer';
import { playDrumHit } from '../drumSounds';
import { drumHits } from '../studio/drumTrack';
import { accompaniment } from '../songwriter/harmonyPlayer';
import { BAND_STYLES, bassLine, pianoHits, prepareBand } from '../songwriter/bandPlayer';

export { prepareBand };

/** One pass of the loop, in beats from 0: {guitar, piano, bass}. */
export function loopNotes(chords, style, bpb = 4, { noBass = false } = {}) {
  const band = BAND_STYLES[style] ?? BAND_STYLES.pop;
  const guitar = [];
  const piano = [];
  const bass = [];
  let at = 0;
  chords.forEach((c, i) => {
    const from = at;
    const to = at + c.beats;
    const barStart = Math.floor(from / bpb + 1e-6) * bpb;
    const next = chords[(i + 1) % chords.length];
    if (!noBass) bass.push(...bassLine(band.bass, c.symbol, from, to, barStart, bpb, next?.symbol ?? null));
    if (band.comp === 'guitarStrum' || band.comp === 'guitarBlock') {
      guitar.push(
        ...accompaniment(c.symbol, from, to, barStart, { instrument: 'guitar', style: band.comp === 'guitarBlock' ? 'block' : 'strum', bpb }).map((n) => ({
          ...n,
          velocity: Math.round((n.velocity ?? 80) * 0.8),
        }))
      );
    } else if (band.comp === 'pianoArp') {
      piano.push(...accompaniment(c.symbol, from, to, barStart, { instrument: 'piano', style: 'arp', bpb }));
    } else if (band.comp === 'pianoSkank') {
      piano.push(...pianoHits(c.symbol, from, to, barStart, bpb, [1, 3], 0.28));
    } else {
      piano.push(...pianoHits(c.symbol, from, to, barStart, bpb, [1, 2.5], 0.6));
    }
    at = to;
  });
  return { guitar, piano, bass, beats: at };
}

/**
 * chords: [{symbol, beats}] · bpm · style (BAND_STYLES key) · noBass.
 * -> { stop, now (s since the loop's start, as HEARD) }.
 */
export function startJam({ chords, bpm = 96, style = 'pop', bpb = 4, noBass = false }) {
  if (!chords?.length) return null;
  const ctx = getAudioContext();
  if (ctx.state !== 'running') ctx.resume().catch(() => {});
  const band = BAND_STYLES[style] ?? BAND_STYLES.pop;
  const spb = 60 / bpm;
  // noBass: the bassist plays the bass part himself (the Jam on the bass)
  const loop = loopNotes(chords, style, bpb, { noBass });
  const cycle = loop.beats * spb;
  const startAt = ctx.currentTime + 0.2;
  const stops = [];
  const sec = (k) => (n) => ({ ...n, start: n.start * spb + k * cycle, dur: n.dur * spb });

  let nextCycle = 0;
  const schedule = (k) => {
    if (loop.guitar.length) stops.push(scheduleGuitarNotes(loop.guitar.map(sec(k)), startAt));
    if (loop.piano.length) stops.push(schedulePianoNotes(loop.piano.map(sec(k)), startAt, { velocity: 52 }));
    if (loop.bass.length) stops.push(scheduleBassNotes(loop.bass.map(sec(k)), startAt));
  };

  const out = ctx.createGain();
  out.gain.value = band.drumLevel ?? 0.8;
  out.connect(ctx.destination);
  let drumsTo = 0;
  const pump = () => {
    const now = ctx.currentTime - startAt;
    while (nextCycle * cycle < now + 1.5) {
      schedule(nextCycle);
      nextCycle += 1;
    }
    const until = now + 0.35;
    if (until > drumsTo) {
      const hits = drumHits({ style: band.drums, fills: !!band.fills }, bpm, bpb, drumsTo, until);
      for (const h of hits) playDrumHit(ctx, h.instrument, startAt + h.time, h.velocity, out);
      drumsTo = until;
    }
  };
  pump();
  const timer = setInterval(pump, 60);
  const lag = () => ctx.outputLatency || ctx.baseLatency || 0;
  return {
    stop: () => {
      clearInterval(timer);
      stops.forEach((s) => s?.());
      try {
        out.disconnect();
      } catch {
        /* already gone */
      }
    },
    now: () => ctx.currentTime - startAt - lag(),
    cycle,
  };
}
