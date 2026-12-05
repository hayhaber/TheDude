// Jam (Create › Improvise › Jam): a backing band loops a chord progression,
// the neck shows a scale to improvise with — the current chord's tones lit —
// and the mic can check that the notes stay in the scale. Pure — no React.
//
// The progressions are the standard "backing tracks" every improvisation
// method starts with (JustinGuitar's blues and pentatonic jams, TrueFire's
// Trading Solos idea): the 12-bar blues, the I–V–vi–IV pop loop, the
// Mixolydian I–♭VII–IV rock vamp, the minor i–VI–III–VII loop, the
// Andalusian cadence, a Dorian i–IV vamp, the jazz ii–V–I.
import { realize } from '../songwriter/progressions';
import { findKey, scalesFor } from '../sheets/keyAnalysis';
import { parseChartChord } from '../sheets/chordView';
import { chordTones } from '../chordLibrary';
import { parseLyrics } from '../sheets/lyricsText';
import { transposeChord } from '../sheets/chartChords';
import { buildPositionExercise } from '../scalePracticeContent';
import { fivePositionWindows } from '../scaleShapes';
import { STANDARD_TUNING, BASS_TUNING } from '../notes';
import { SCALE_FAMILIES } from '../scalesCurriculum';

const mod = (n, m = 12) => ((n % m) + m) % m;

// tokens = Roman numerals (progressions.js realize()); bars = bars per chord
export const JAM_PRESETS = [
  { id: 'blues', mode: 'blues', style: 'blues', bpm: 96, tokens: ['I7', 'I7', 'I7', 'I7', 'IV7', 'IV7', 'I7', 'I7', 'V7', 'IV7', 'I7', 'V7'], root: 9 },
  { id: 'pop', mode: 'major', style: 'pop', bpm: 96, tokens: ['I', 'V', 'vi', 'IV'], root: 7 },
  { id: 'ballad', mode: 'major', style: 'ballad', bpm: 72, tokens: ['I', 'vi', 'IV', 'V'], root: 0 },
  { id: 'rock', mode: 'mixolydian', style: 'rock', bpm: 112, tokens: ['I', 'bVII', 'IV', 'I'], root: 2 },
  { id: 'minorPop', mode: 'minor', style: 'pop', bpm: 92, tokens: ['i', 'VI', 'III', 'VII'], root: 9 },
  { id: 'andalusian', mode: 'minor', style: 'rock', bpm: 100, tokens: ['i', 'VII', 'VI', 'V'], root: 9 },
  { id: 'dorian', mode: 'dorian', style: 'reggae', bpm: 90, tokens: ['i7', 'IV7'], bars: 2, root: 2 },
  { id: 'jazz', mode: 'major', style: 'jazz', bpm: 120, tokens: ['ii7', 'V7', 'Imaj7', 'Imaj7'], root: 5 },
];
export const presetById = (id) => JAM_PRESETS.find((p) => p.id === id) ?? JAM_PRESETS[0];

const minorMode = (mode) => mode === 'minor' || mode === 'dorian';

/** A preset in a key (tonic pc) -> [{symbol, beats}] (4/4, a bar = 4 beats). */
export function presetChords(preset, tonic) {
  const key = { pc: mod(tonic), minor: minorMode(preset.mode) };
  const beats = 4 * (preset.bars ?? 1);
  return preset.tokens.map((tok) => ({ symbol: realize(tok, key), beats }));
}

export const presetKey = (preset, tonic) => ({ tonic: mod(tonic), mode: preset.mode, sure: true, alt: null });

/** "B♭" style names for the key pop-up (flats where a key signature has them). */
const SHARP = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];
export const tonicName = (pc) => SHARP[mod(pc)];

/** Pretty chord names on screen: # -> ♯, b -> ♭ (after the root letter). */
export const pretty = (symbol) => String(symbol).replace(/^([A-G])#/, '$1♯').replace(/^([A-G])b/, '$1♭').replace(/\/([A-G])#/, '/$1♯').replace(/\/([A-G])b/, '/$1♭');
/** The engine's spelling: ♯ -> #, ♭ -> b. */
export const plain = (symbol) => String(symbol).replace(/♯/g, '#').replace(/♭/g, 'b');

/**
 * A song's chords (its words, moved by `tr` semitones) as loop parts:
 * [{label, chords: [symbol]}] — the whole song first, then each labelled
 * section once (repeats of a label folded). A chord held over several
 * words / lines counts once (one bar each).
 */
export function songParts(lyrics, tr = 0) {
  const sections = parseLyrics(lyrics || '');
  const flats = false;
  const move = (c) => (tr ? transposeChord(c, tr, flats) : c);
  const chordsIn = (sec) => {
    const out = [];
    for (const l of sec.lines) {
      const list = l.kind === 'chords' ? l.chords : l.kind === 'words' ? l.words.map((w) => w.chord).filter(Boolean) : [];
      for (const c of list) if (parseChartChord(c) && out[out.length - 1] !== c) out.push(c);
    }
    return out.map(move);
  };
  const parts = [];
  const all = [];
  const seen = new Set();
  for (const s of sections) {
    const cs = chordsIn(s);
    for (const c of cs) if (all[all.length - 1] !== c) all.push(c);
    const label = (s.label ?? '').trim();
    if (label && cs.length && !seen.has(label.toLowerCase())) {
      seen.add(label.toLowerCase());
      parts.push({ label, chords: cs });
    }
  }
  if (!all.length) return [];
  return [{ label: null, chords: all }, ...parts];
}

/** The key of a list of chords (keyAnalysis), or null. */
export const keyOfChords = (symbols) => (symbols.length ? findKey(symbols) : null);

// keyAnalysis scale ids -> the neck's scale families (scalesCurriculum.js)
const FAMILY = { majPent: 'majorPentatonic', minPent: 'minorPentatonic', blues: 'blues', major: 'major', minor: 'naturalMinor', mixolydian: 'mixolydian', dorian: 'dorian' };

/** The scales to improvise with for a key: [{id, family, root (name), notes, tonic}]. */
export function jamScales(key) {
  return scalesFor(key).map((s) => ({ ...s, family: FAMILY[s.id], tonic: key.tonic }));
}

/**
 * The scale's box on the neck: one of the five positions (0..4); `pos` null
 * = the box with the root on the 6th string between frets 3 and 14 (the
 * shape every method teaches first). -> {notes, index, count}.
 */
export function jamShape(family, tonic, pos = null) {
  const wins = fivePositionWindows(tonic);
  let index = pos;
  if (index == null) {
    let r6 = mod(tonic - 4);
    if (r6 < 3) r6 += 12;
    index = wins.reduce((best, w, i) => (Math.abs(w.rootFret - r6) < Math.abs(wins[best].rootFret - r6) ? i : best), 0);
  }
  index = Math.max(0, Math.min(wins.length - 1, index));
  const ex = buildPositionExercise(family, tonic, index);
  return { notes: ex.shapeNotes, index, count: wins.length };
}

// --- the bass (v1.0.337) ----------------------------------------------------
const NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const MINORISH = new Set(['minorPentatonic', 'blues', 'naturalMinor', 'dorian']);

/**
 * The scale's box on a 4-string bass: one finger per fret over five frets
 * (the shape bass methods teach — Simandl / one-finger-per-fret), anchored
 * at a scale tone on the E string. Default box: the root on the E string
 * under the 1st finger (minor scales) or the 2nd (major scales), frets 1–12.
 * -> {notes, index, count, starts}.
 */
export function bassShape(family, tonic, pos = null) {
  const fam = SCALE_FAMILIES[family] ?? SCALE_FAMILIES.minorPentatonic;
  const pcs = fam.intervals.map((i) => mod(tonic + i));
  const starts = [];
  for (let f = 0; f <= 12; f += 1) if (pcs.includes(mod(4 + f))) starts.push(f);
  let r = mod(tonic - 4);
  if (r === 0) r = 12;
  const want = MINORISH.has(family) ? r : r - 1;
  if (!starts.includes(want)) starts.push(want);
  starts.sort((a, b) => a - b);
  let index = pos ?? starts.indexOf(want);
  index = Math.max(0, Math.min(starts.length - 1, index));
  const a = starts[index];
  const notes = [];
  BASS_TUNING.forEach((s, string) => {
    for (let fret = a; fret <= a + 4; fret += 1) {
      const pc = mod(s.pitchClass + fret);
      const d = fam.intervals.indexOf(mod(pc - tonic));
      if (d < 0) continue;
      notes.push({ string, fret, degreeLabel: String(fam.degreeLabels[d]), noteName: NAMES[pc], isRoot: d === 0, finger: fret - a + 1 > 4 ? 4 : fret - a + 1 });
    }
  });
  return { notes, index, count: starts.length, starts };
}

/** The pitch classes of a chord symbol (its core tones), or null. */
export function chordPcs(symbol) {
  const c = parseChartChord(symbol);
  if (!c) return null;
  return new Set(chordTones(c.rootPc, c.typeKey).filter((x) => x.degree <= 7).map((x) => x.pc));
}

/** The shape with the sounding chord's tones marked: others dimmed (`isDim`). */
export function withChordTones(notes, symbol, tuning = STANDARD_TUNING) {
  const pcs = symbol ? chordPcs(symbol) : null;
  if (!pcs) return notes;
  return notes.map((n) => {
    const pc = mod(tuning[n.string].pitchClass + n.fret);
    return pcs.has(pc) ? { ...n, isChordTone: true } : { ...n, isDim: true };
  });
}

/** The chord names over which to land: "A · C · E". */
export function chordToneNames(symbol) {
  const c = parseChartChord(symbol);
  if (!c) return [];
  return chordTones(c.rootPc, c.typeKey)
    .filter((x) => x.degree <= 7)
    .map((x) => x.name);
}

/** Where we are in the loop: (seconds, chords [{beats}], bpm) -> {index, cycle}. */
export function chordAt(sec, chords, bpm) {
  if (!chords.length || sec < 0) return { index: -1, cycle: 0 };
  const spb = 60 / bpm;
  const total = chords.reduce((a, c) => a + c.beats, 0) * spb;
  const cycle = Math.floor(sec / total);
  let t = sec - cycle * total;
  for (let i = 0; i < chords.length; i += 1) {
    t -= chords[i].beats * spb;
    if (t < 0) return { index: i, cycle };
  }
  return { index: chords.length - 1, cycle };
}
