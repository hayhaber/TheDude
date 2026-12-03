// What key a chart is in, and what to improvise with (v1.0.327).
// Pure — no React. Reads the chords as written (the Performer passes the
// ORIGINAL chords; a moved key is a shift of the result, see `shiftKey`).
//
// The method is the one a teacher uses reading a lead sheet: every key is
// tried against the chords (how many fit its scale), the song's first and
// last chord and the V -> I cadences point at the home chord, a bVII with no
// V points at Mixolydian, a major IV in a minor song at Dorian, and dominant
// 7ths on I / IV / V at the blues. Chords that don't fit are explained the
// way theory names them (the minor key's major V, a secondary dominant, a
// chord borrowed from the parallel minor).
import { parseChartChord } from './chordView';
import { chordTones } from '../chordLibrary';

const mod = (n, m = 12) => ((n % m) + m) % m;

const SHARP = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'];
const FLAT = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'G♭', 'G', 'A♭', 'A', 'B♭', 'B'];

export const SCALES = {
  major: [0, 2, 4, 5, 7, 9, 11],
  minor: [0, 2, 3, 5, 7, 8, 10],
  harmonic: [0, 2, 3, 5, 7, 8, 11],
  mixolydian: [0, 2, 4, 5, 7, 9, 10],
  dorian: [0, 2, 3, 5, 7, 9, 10],
  majPent: [0, 2, 4, 7, 9],
  minPent: [0, 3, 5, 7, 10],
  blues: [0, 3, 5, 6, 7, 10],
};

// the major key each mode's notes come from (for sharps / flats)
const PARENT = { major: 0, mixolydian: 5, minor: 3, dorian: 10, blues: 0 };
const FLAT_MAJORS = [5, 10, 3, 8, 1, 6];

export function usesFlats(tonic, mode) {
  return FLAT_MAJORS.includes(mod(tonic + (PARENT[mode] ?? 0)));
}
export const noteName = (pc, flats) => (flats ? FLAT : SHARP)[mod(pc)];
const isMinorMode = (mode) => mode === 'minor' || mode === 'dorian';

/** "Am" / "G" / "D dorian" — the key's short name. */
export function keyName(key) {
  if (!key) return '';
  const flats = usesFlats(key.tonic, key.mode);
  return noteName(key.tonic, flats) + (isMinorMode(key.mode) ? 'm' : '');
}

/** A chord as {root, quality, pcs (core tones), seventh, token}. */
function info(token) {
  const c = parseChartChord(token);
  if (!c) return null;
  const tones = chordTones(c.rootPc, c.typeKey);
  const third = tones.find((x) => x.role === 'third');
  const fifth = tones.find((x) => x.role === 'fifth');
  const sev = tones.find((x) => x.role === 'seventh');
  const st = third?.semitones;
  const quality =
    st === 3 ? (fifth?.semitones === 6 ? 'dim' : 'minor') : st === 4 ? (fifth?.semitones === 8 ? 'aug' : 'major') : 'open';
  const core = tones.filter((x) => x.degree <= 7);
  return {
    token,
    root: c.rootPc,
    quality,
    dom7: st === 4 && sev?.semitones === 10,
    pcs: [...new Set(core.map((x) => x.pc))],
    names: Object.fromEntries(core.map((x) => [x.pc, x.name])), // spelled as the chord spells them
    seventhPc: sev ? sev.pc : null,
  };
}

function fits(ch, scale) {
  const inScale = (pc) => scale.includes(pc);
  if (ch.pcs.every(inScale)) return 1;
  const triad = ch.pcs.filter((pc) => pc !== ch.seventhPc);
  return triad.every(inScale) ? 0.6 : -0.5;
}

function scaleOf(tonic, mode) {
  return SCALES[mode].map((s) => mod(tonic + s));
}

const MODES = ['major', 'minor', 'mixolydian', 'dorian'];
const PRIOR = { major: 0, minor: 0, mixolydian: -1.6, dorian: -1.6 };

function scoreKey(chords, tonic, mode) {
  const scale = scaleOf(tonic, mode);
  const harm = mode === 'minor' ? scaleOf(tonic, 'harmonic') : null;
  const tonicQ = isMinorMode(mode) ? 'minor' : 'major';
  const isTonic = (ch) => ch && ch.root === tonic && (ch.quality === tonicQ || ch.quality === 'open');
  let s = PRIOR[mode];
  let fit = 0;
  chords.forEach((ch, i) => {
    let f = fits(ch, scale);
    if (harm && f < 1) f = Math.max(f, fits(ch, harm) * 0.9);
    s += f;
    if (f > 0.5) fit += 1;
    if (isTonic(ch)) s += 0.6;
    const nx = chords[i + 1];
    // V(7) -> I: the strongest pointer to a home chord
    if (nx && isTonic(nx) && ch.root === mod(tonic + 7) && ch.quality === 'major') s += mode === 'major' || mode === 'minor' ? 1.2 : 0.4;
  });
  if (isTonic(chords[0])) s += 1.5;
  if (isTonic(chords[chords.length - 1])) s += 2;
  const roots = new Set(chords.map((c) => c.root));
  // a mode needs its own colour chord, or it is just the major / minor key
  if (mode === 'mixolydian') {
    const bVII = chords.some((c) => c.root === mod(tonic + 10) && c.quality === 'major');
    const V = chords.some((c) => c.root === mod(tonic + 7) && c.quality === 'major');
    if (!bVII || V) s -= 4;
  }
  if (mode === 'dorian') {
    const IV = chords.some((c) => c.root === mod(tonic + 5) && c.quality === 'major');
    const bVI = roots.has(mod(tonic + 8));
    if (!IV || bVI) s -= 4;
  }
  return { tonic, mode, score: s, fit: fit / chords.length };
}

function bluesKey(chords) {
  const doms = chords.filter((c) => c.dom7);
  if (doms.length < Math.max(2, chords.length * 0.5)) return null;
  for (const tonic of new Set(doms.map((c) => c.root))) {
    const set = new Set([tonic, mod(tonic + 5), mod(tonic + 7)]);
    const all = chords.every((c) => set.has(c.root));
    const has = new Set(doms.map((c) => c.root));
    if (all && has.has(tonic) && has.size >= 2 && chords[0].root === tonic) return { tonic, mode: 'blues' };
  }
  return null;
}

/**
 * The key of a list of chord tokens -> {tonic, mode, sure, alt, fit} | null.
 * `sure` = the best key wins clearly; `alt` = the runner-up (another
 * reading, e.g. the relative major / minor) when it doesn't.
 */
export function findKey(tokens) {
  const chords = tokens.map(info).filter(Boolean);
  if (chords.length < 2) return null;
  const blues = bluesKey(chords);
  if (blues) return { ...blues, sure: true, alt: null, fit: 1 };
  const all = [];
  for (let t = 0; t < 12; t++) for (const m of MODES) all.push(scoreKey(chords, t, m));
  all.sort((a, b) => b.score - a.score);
  const best = all[0];
  const second = all.find((k) => k.tonic !== best.tonic || k.mode !== best.mode);
  const gap = best.score - (second?.score ?? -99);
  const sure = gap >= 1.5;
  return {
    tonic: best.tonic,
    mode: best.mode,
    sure,
    alt: sure ? null : { tonic: second.tonic, mode: second.mode },
    fit: best.fit,
  };
}

/** The key moved by n semitones (the Key stepper). */
export const shiftKey = (key, n) => (key ? { ...key, tonic: mod(key.tonic + n), alt: key.alt ? { ...key.alt, tonic: mod(key.alt.tonic + n) } : null } : key);

/** The scales to improvise with, best first: [{id, root, notes}]. */
export function scalesFor(key) {
  if (!key) return [];
  const flats = usesFlats(key.tonic, key.mode);
  // the blues scale's added note is the ♭5 (E♭ in A blues, never D♯)
  const mk = (id, root = key.tonic) => ({
    id,
    root: noteName(root, flats),
    notes: SCALES[id].map((s) => noteName(root + s, flats || (id === 'blues' && s === 6))),
  });
  switch (key.mode) {
    case 'major':
      return [mk('majPent'), mk('major')];
    case 'minor':
      return [mk('minPent'), mk('blues'), mk('minor')];
    case 'mixolydian':
      return [mk('mixolydian'), mk('majPent'), mk('blues')];
    case 'dorian':
      return [mk('dorian'), mk('minPent')];
    case 'blues':
      return [mk('minPent'), mk('blues'), mk('majPent')];
    default:
      return [];
  }
}

/**
 * The chords outside the key, each with what to do over it:
 * [{chord, kind: 'harmonicV' | 'secondary' | 'borrowed' | 'outside', notes, target}]
 * `notes` = its notes the key doesn't have (the ones to change to).
 */
export function outsideChords(tokens, key) {
  if (!key || key.mode === 'blues') return [];
  const flats = usesFlats(key.tonic, key.mode);
  const scale = scaleOf(key.tonic, key.mode === 'minor' ? 'minor' : key.mode);
  const out = [];
  const seen = new Set();
  for (const tok of tokens) {
    const ch = info(tok);
    if (!ch || seen.has(ch.token)) continue;
    const miss = ch.pcs.filter((pc) => !scale.includes(pc) && pc !== ch.seventhPc);
    if (!miss.length) continue;
    seen.add(ch.token);
    const notes = miss.map((pc) => ch.names[pc] ?? noteName(pc, flats));
    const rel = mod(ch.root - key.tonic);
    let kind = 'outside';
    let target = null;
    if (key.mode === 'minor' && rel === 7 && ch.quality === 'major') kind = 'harmonicV';
    else if (ch.quality === 'major' && scale.includes(mod(ch.root + 5)) && mod(ch.root + 5) !== key.tonic) {
      kind = 'secondary';
      // the chord it leads to: the key's chord a 5th below
      const to = mod(ch.root + 5);
      const minorThird = scale.includes(mod(to + 3)) && !scale.includes(mod(to + 4));
      target = noteName(to, flats) + (minorThird ? 'm' : '');
    } else if (key.mode === 'major' && ch.pcs.every((pc) => scaleOf(key.tonic, 'minor').includes(pc))) kind = 'borrowed';
    // the same advice for several chords ("E", "E7") = one line
    const same = out.find((o) => o.kind === kind && o.target === target && o.notes.join() === notes.join());
    if (same) same.chord += ' · ' + ch.token;
    else out.push({ chord: ch.token, kind, notes, target });
  }
  return out;
}

/** Song sections that sit in a key of their own: [{label, key}]. */
export function sectionKeys(sections, songKey) {
  if (!songKey || songKey.mode === 'blues') return [];
  const song = scaleOf(songKey.tonic, songKey.mode === 'minor' ? 'harmonic' : songKey.mode);
  const out = [];
  for (const s of sections) {
    if (!s.label || s.chords.length < 4) continue;
    const k = findKey(s.chords);
    if (!k || !k.sure) continue;
    const same = k.tonic === songKey.tonic && k.mode === songKey.mode;
    const relative = mod(k.tonic - songKey.tonic) === (isMinorMode(songKey.mode) ? 3 : 9);
    if (same || relative) continue;
    const chords = s.chords.map(info).filter(Boolean);
    const fitSong = chords.filter((c) => fits(c, song) > 0.5).length / chords.length;
    if (fitSong < 0.7) out.push({ label: s.label, key: k });
  }
  return out;
}

/**
 * Over one chord in this key: the chord tones to land on ({name, degree})
 * and the scale notes a half step above a chord tone — the "avoid" notes on
 * a strong beat.
 */
export function overChord(token, key) {
  const c = parseChartChord(token);
  if (!c) return null;
  const tones = chordTones(c.rootPc, c.typeKey).filter((x) => x.degree <= 7);
  const pcs = tones.map((x) => x.pc);
  const land = tones.map((x) => ({ name: x.name, degree: x.interval }));
  if (!key || key.mode === 'blues') return { land, avoid: [] };
  const flats = usesFlats(key.tonic, key.mode);
  let scale = scaleOf(key.tonic, key.mode);
  // over a chord outside the key the chord's own notes replace their neighbours
  scale = scale.filter((pc) => pcs.includes(pc) || !pcs.some((q) => Math.abs(mod(q - pc + 6) - 6) === 1 && !scale.includes(q)));
  for (const q of pcs) if (!scale.includes(q)) scale.push(q);
  const avoid = scale.filter((pc) => !pcs.includes(pc) && pcs.includes(mod(pc - 1))).map((pc) => noteName(pc, flats));
  return { land, avoid };
}
