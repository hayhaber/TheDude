// The guitar teacher's curriculum (Teacher, 2026-10-25).
//
// SKILLS = the map of what a student can do, by domain and level (levels
// follow the RSL Rockschool grades: 0 = before Debut, 1 = Debut, 2 = Grade 1,
// 3 = Grade 2 …). Each skill says how it is MEASURED (`check`) so the
// teacher marks it mastered only from evidence, never from a tap.
// LESSONS = the ordered path; a lesson teaches one objective in the steps a
// private teacher uses (review -> new material -> guided practice -> use in
// music -> homework). Lessons without `steps` are planned, not yet written.
//
// Method notes (sources in the plan doc "המורה של DudeStar — תכנון"):
//   • First chords D and A, then E: open shapes taught as whole-hand shapes,
//     checked string by string ("chord perfect"), then changed in the
//     one-minute-changes format; 30 changes/min = ready to move on
//     (JustinGuitar beginner course, Grade 1).
//   • Accuracy before speed; tempo up 4–5 % only after clean repetitions.
//   • Hear it before you play it (Suzuki / Kodály / Gordon): every new shape
//     is first played to the student.
//
// Text is inline {en, he}. Hebrew uses ⁦…⁩ around Latin chord names so
// the bidi algorithm keeps them in place.

import { TRIAD_SKILLS } from './triads';

const L = (en, he) => ({ en, he });
const H = (s) => `⁦${s}⁩`; // isolate a Latin token inside Hebrew

export const DOMAINS = [
  { key: 'fretting', title: L('Fretting hand', 'יד שמאל') },
  { key: 'picking', title: L('Picking hand', 'יד ימין') },
  { key: 'rhythm', title: L('Rhythm & timing', 'קצב ותזמון') },
  { key: 'lead', title: L('Scales & lead', 'סולמות וסולו') },
  { key: 'fretboard', title: L('Fretboard & harmony', 'הצוואר וההרמוניה') },
  { key: 'ear', title: L('Ear', 'שמיעה') },
  { key: 'reading', title: L('Reading', 'קריאה') },
  { key: 'repertoire', title: L('Songs', 'שירים') },
];

export const LEVELS = [
  { n: 0, grade: 'Pre-Debut', title: L('First steps', 'צעדים ראשונים') },
  { n: 1, grade: 'Debut', title: L('First chords and songs', 'אקורדים ושירים ראשונים') },
  { n: 2, grade: 'Grade 1', title: L('All open chords, first scale', 'כל האקורדים הפתוחים, סולם ראשון') },
  { n: 3, grade: 'Grade 2', title: L('Barre chords and the blues', 'אקורדי ברה ובלוז') },
  { n: 4, grade: 'Grade 3–4', title: L('Lead techniques', 'טכניקות סולו') },
];

// Standard-tuning open shapes (low E first; null = not played).
export const SHAPES = {
  D: { root: 2, type: 'major', frets: [null, null, 0, 2, 3, 2] },
  A: { root: 9, type: 'major', frets: [null, 0, 2, 2, 2, 0] },
  E: { root: 4, type: 'major', frets: [0, 2, 2, 1, 0, 0] },
  Am: { root: 9, type: 'minor', frets: [null, 0, 2, 2, 1, 0] },
  Em: { root: 4, type: 'minor', frets: [0, 2, 2, 0, 0, 0] },
  Dm: { root: 2, type: 'minor', frets: [null, null, 0, 2, 3, 1] },
  G: { root: 7, type: 'major', frets: [3, 2, 0, 0, 0, 3] },
  C: { root: 0, type: 'major', frets: [null, 3, 2, 0, 1, 0] },
  Fmaj7: { root: 5, type: 'maj7', frets: [null, null, 3, 2, 1, 0] },
  F: { root: 5, type: 'major', frets: [null, null, 3, 2, 1, 1] }, // the small F (mini barre on 1–2)
  // level 3 (v1.0.224): open dominant 7ths
  A7: { root: 9, type: 'dom7', frets: [null, 0, 2, 0, 2, 0] },
  D7: { root: 2, type: 'dom7', frets: [null, null, 0, 2, 1, 2] },
  E7: { root: 4, type: 'dom7', frets: [0, 2, 0, 1, 0, 0] },
  // power chords (root + 5th + octave); A5o / D5o = the shuffle's open root + 5th
  E5: { root: 4, type: 'power', frets: [0, 2, 2, null, null, null] },
  G5: { root: 7, type: 'power', frets: [3, 5, 5, null, null, null] },
  A5: { root: 9, type: 'power', frets: [5, 7, 7, null, null, null] },
  C5: { root: 0, type: 'power', frets: [null, 3, 5, 5, null, null] },
  A5o: { root: 9, type: 'power', name: 'A5', frets: [null, 0, 2, null, null, null] },
  D5o: { root: 2, type: 'power', name: 'D5', frets: [null, null, 0, 2, null, null] },
  // barre chords — the key is internal, `name` is what the student reads
  E234: { root: 4, type: 'major', name: 'E', frets: [0, 2, 2, 1, 0, 0] }, // E fingered 2-3-4 (the index free)
  barA5: { root: 9, type: 'major', name: 'A', frets: [5, 7, 7, 6, 5, 5] },
  barG3: { root: 7, type: 'major', name: 'G', frets: [3, 5, 5, 4, 3, 3] },
  barF1: { root: 5, type: 'major', name: 'F', frets: [1, 3, 3, 2, 1, 1] },
  barAm5: { root: 9, type: 'minor', name: 'Am', frets: [5, 7, 7, 5, 5, 5] },
  barB2: { root: 11, type: 'major', name: 'B', frets: [null, 2, 4, 4, 4, 2] },
  barC3: { root: 0, type: 'major', name: 'C', frets: [null, 3, 5, 5, 5, 3] },
  barBm2: { root: 11, type: 'minor', name: 'Bm', frets: [null, 2, 4, 4, 3, 2] },
};
/** The chord name a student reads for a shape key ('barF1' -> 'F'). */
export const shapeName = (key) => SHAPES[key]?.name ?? key;
// Fingers per string for the shapes above (low E first; 0 = open / none).
export const FINGERS = {
  D: [0, 0, 0, 1, 3, 2],
  A: [0, 0, 1, 2, 3, 0],
  E: [0, 2, 3, 1, 0, 0],
  Em: [0, 2, 3, 0, 0, 0],
  Am: [0, 0, 2, 3, 1, 0],
  Dm: [0, 0, 0, 2, 3, 1],
  G: [2, 1, 0, 0, 0, 3],
  C: [0, 3, 2, 0, 1, 0],
  Fmaj7: [0, 0, 3, 2, 1, 0],
  F: [0, 0, 3, 2, 1, 1],
  A7: [0, 0, 1, 0, 2, 0],
  D7: [0, 0, 0, 2, 1, 3],
  E7: [0, 2, 0, 1, 0, 0],
  E5: [0, 1, 2, 0, 0, 0],
  G5: [1, 3, 4, 0, 0, 0],
  A5: [1, 3, 4, 0, 0, 0],
  C5: [0, 1, 3, 4, 0, 0],
  A5o: [0, 0, 1, 0, 0, 0],
  D5o: [0, 0, 0, 1, 0, 0],
  E234: [0, 3, 4, 2, 0, 0],
  barA5: [1, 3, 4, 2, 1, 1],
  barG3: [1, 3, 4, 2, 1, 1],
  barF1: [1, 3, 4, 2, 1, 1],
  barAm5: [1, 3, 4, 1, 1, 1],
  barB2: [0, 1, 3, 3, 3, 1],
  barC3: [0, 1, 3, 3, 3, 1],
  barBm2: [0, 1, 3, 4, 2, 1],
};

// ---------------------------------------------------------------------------
// Skills. check = how mastery is shown:
//   {kind:'chord', chord}                   mic hears the shape (twice, 0.5 s apart)
//   {kind:'changes', pair:[a,b], min}       one-minute changes on the pair >= min
//   {kind:'quiz', id}                       the lesson's quiz answered right
//   {kind:'self'}                           a checklist the student confirms (never alone)
// ---------------------------------------------------------------------------

export const SKILLS = [
  { id: 'tuning', domain: 'fretting', level: 0, title: L('Tune the guitar with a tuner', 'לכוון את הגיטרה בטיונר'), check: { kind: 'self' } },
  { id: 'posture', domain: 'fretting', level: 0, title: L('Sitting position and hand shape', 'ישיבה ותנוחת יד'), check: { kind: 'self' } },
  { id: 'strings', domain: 'fretboard', level: 0, title: L('String names and numbers', 'שמות ומספרי המיתרים'), check: { kind: 'quiz', id: 'strings' } },
  { id: 'open-strings', domain: 'picking', level: 0, title: L('Pick the six open strings', 'לפרוט את ששת המיתרים הפתוחים'), check: { kind: 'play', arp: 'open-strings' } },
  { id: 'tone-semitone', domain: 'fretboard', level: 0, title: L('Tone and semitone on the neck', 'טון וחצי טון על הצוואר'), check: { kind: 'quiz', id: 'tone-semitone' } },
  { id: 'clean-notes', domain: 'fretting', level: 0, after: ['open-strings'], title: L('Clean fretted notes: a first melody', 'צלילים נקיים: מנגינה ראשונה'), check: { kind: 'play', arp: 'ode' } },
  { id: 'finger-1234', domain: 'fretting', level: 0, title: L('Fingers 1-2-3-4 on one string', `אצבעות ${H('1-2-3-4')} על מיתר אחד`), check: { kind: 'play', arp: 'spider-1' } },
  { id: 'chord-D', domain: 'fretting', level: 1, after: ['posture'], title: L('D chord', `אקורד ${H('D')}`), check: { kind: 'chord', chord: 'D' } },
  { id: 'chord-A', domain: 'fretting', level: 1, after: ['posture'], title: L('A chord', `אקורד ${H('A')}`), check: { kind: 'chord', chord: 'A' } },
  { id: 'chord-E', domain: 'fretting', level: 1, after: ['posture'], title: L('E chord', `אקורד ${H('E')}`), check: { kind: 'chord', chord: 'E' } },
  { id: 'changes-AD', domain: 'fretting', level: 1, after: ['chord-D', 'chord-A'], title: L('A–D changes, 30 a minute', `החלפות ${H('A–D')}, 30 בדקה`), check: { kind: 'changes', pair: ['A', 'D'], min: 30 } },
  { id: 'changes-AE', domain: 'fretting', level: 1, after: ['chord-A', 'chord-E'], title: L('A–E changes, 30 a minute', `החלפות ${H('A–E')}, 30 בדקה`), check: { kind: 'changes', pair: ['A', 'E'], min: 30 } },
  { id: 'changes-DE', domain: 'fretting', level: 1, after: ['chord-D', 'chord-E'], title: L('D–E changes, 30 a minute', `החלפות ${H('D–E')}, 30 בדקה`), check: { kind: 'changes', pair: ['D', 'E'], min: 30 } },
  { id: 'strum-down', domain: 'rhythm', level: 0, title: L('Down strums in time', 'פריטה למטה בזמן'), check: { kind: 'self' } },
  { id: 'strum-eighths', domain: 'rhythm', level: 1, after: ['strum-down'], title: L('Down-up eighth strums', 'פריטות שמיניות למטה־למעלה'), check: { kind: 'self' } },
  { id: 'strum-pattern', domain: 'rhythm', level: 1, after: ['strum-eighths'], title: L('The common strum pattern', 'דפוס הפריטה הנפוץ'), check: { kind: 'self' } },
  { id: 'strum-change', domain: 'rhythm', level: 1, after: ['strum-pattern', 'changes-AD'], title: L('Changing chords without stopping the strum', 'החלפת אקורד בלי לעצור את הפריטה'), check: { kind: 'self' } },
  { id: 'song-chart', domain: 'repertoire', level: 1, title: L('Play a song from a chord chart', 'לנגן שיר מטבלת אקורדים'), check: { kind: 'self' } },
  { id: 'song-12bar', domain: 'repertoire', level: 1, after: ['changes-AE', 'changes-AD'], title: L('12-bar blues in A', `בלוז 12 תיבות ב־${H('A')}`), check: { kind: 'self' } },
  { id: 'chord-Am', domain: 'fretting', level: 2, after: ['chord-A'], title: L('Am chord', `אקורד ${H('Am')}`), check: { kind: 'chord', chord: 'Am' } },
  { id: 'chord-Em', domain: 'fretting', level: 0, title: L('Em chord', `אקורד ${H('Em')}`), check: { kind: 'chord', chord: 'Em' } },
  { id: 'chord-Dm', domain: 'fretting', level: 2, after: ['chord-D'], title: L('Dm chord', `אקורד ${H('Dm')}`), check: { kind: 'chord', chord: 'Dm' } },
  { id: 'chord-G', domain: 'fretting', level: 2, title: L('G chord', `אקורד ${H('G')}`), check: { kind: 'chord', chord: 'G' } },
  { id: 'chord-C', domain: 'fretting', level: 2, title: L('C chord', `אקורד ${H('C')}`), check: { kind: 'chord', chord: 'C' } },
  { id: 'changes-EAm', domain: 'fretting', level: 2, after: ['chord-E', 'chord-Am'], title: L('E–Am changes, 30 a minute', `החלפות ${H('E–Am')}, 30 בדקה`), check: { kind: 'changes', pair: ['E', 'Am'], min: 30 } },
  { id: 'changes-AmDm', domain: 'fretting', level: 2, after: ['chord-Am', 'chord-Dm'], title: L('Am–Dm changes, 30 a minute', `החלפות ${H('Am–Dm')}, 30 בדקה`), check: { kind: 'changes', pair: ['Am', 'Dm'], min: 30 } },
  { id: 'changes-GC', domain: 'fretting', level: 2, after: ['chord-G', 'chord-C'], title: L('G–C changes, 30 a minute', `החלפות ${H('G–C')}, 30 בדקה`), check: { kind: 'changes', pair: ['G', 'C'], min: 30 } },
  { id: 'changes-CAm', domain: 'fretting', level: 2, after: ['chord-C', 'chord-Am'], title: L('C–Am changes, 40 a minute', `החלפות ${H('C–Am')}, 40 בדקה`), check: { kind: 'changes', pair: ['C', 'Am'], min: 40 } },
  { id: 'song-G', domain: 'repertoire', level: 2, after: ['changes-GC'], title: L('A song in G: G, D, Em, C', `שיר ב־${H('G')}: ${H('G, D, Em, C')}`), check: { kind: 'self' } },
  { id: 'penta-shape', domain: 'lead', level: 2, title: L('A minor pentatonic, position 1', `פנטטוני ${H('A')} מינור, תנוחה 1`), check: { kind: 'play', arp: 'am-penta-1' } },
  { id: 'penta-roots', domain: 'fretboard', level: 2, title: L('The roots in the pentatonic box', 'היסודות בתיבה הפנטטונית'), check: { kind: 'quiz', id: 'penta-roots' } },
  { id: 'penta-improv', domain: 'lead', level: 2, after: ['penta-shape'], title: L('First improvisation over a blues', 'אלתור ראשון על בלוז'), check: { kind: 'self' } },
  { id: 'chord-Fmaj7', domain: 'fretting', level: 3, after: ['chord-C'], title: L('Fmaj7 chord', `אקורד ${H('Fmaj7')}`), check: { kind: 'chord', chord: 'Fmaj7' } },
  { id: 'fmaj7-tones', domain: 'fretboard', level: 3, title: L('Fmaj7 and F: what the 7th is', `${H('Fmaj7')} ו־${H('F')}: מהי הספטימה`), check: { kind: 'quiz', id: 'fmaj7-tones' } },
  { id: 'chord-F', domain: 'fretting', level: 3, after: ['chord-Fmaj7'], title: L('The small F (first barre)', `${H('F')} הקטן (ברה ראשון)`), check: { kind: 'chord', chord: 'F' } },
  { id: 'changes-CF', domain: 'fretting', level: 3, after: ['chord-C', 'chord-F'], title: L('C–F changes, 30 a minute', `החלפות ${H('C–F')}, 30 בדקה`), check: { kind: 'changes', pair: ['C', 'F'], min: 30 } },
  { id: 'song-CAmFG', domain: 'repertoire', level: 3, after: ['changes-CF'], title: L('A song in C: C, Am, F, G', `שיר ב־${H('C')}: ${H('C, Am, F, G')}`), check: { kind: 'self' } },
  // level 3, v1.0.224: 7ths + blues, power chords, the two barre shapes
  { id: 'chord-A7', domain: 'fretting', level: 3, open: true, after: ['chord-A'], title: L('A7 chord', `אקורד ${H('A7')}`), check: { kind: 'chord', chord: 'A7' } },
  { id: 'chord-D7', domain: 'fretting', level: 3, open: true, after: ['chord-D'], title: L('D7 chord', `אקורד ${H('D7')}`), check: { kind: 'chord', chord: 'D7' } },
  { id: 'chord-E7', domain: 'fretting', level: 3, open: true, after: ['chord-E'], title: L('E7 chord', `אקורד ${H('E7')}`), check: { kind: 'chord', chord: 'E7' } },
  { id: 'dom7-tones', domain: 'fretboard', level: 3, title: L('What the ♭7 is', `מהי ה־${H('♭7')}`), check: { kind: 'quiz', id: 'dom7-tones' } },
  { id: 'changes-A7D7', domain: 'fretting', level: 3, after: ['chord-A7', 'chord-D7'], title: L('A7–D7 changes, 30 a minute', `החלפות ${H('A7–D7')}, 30 בדקה`), check: { kind: 'changes', pair: ['A7', 'D7'], min: 30 } },
  { id: 'song-blues7', domain: 'repertoire', level: 3, after: ['changes-A7D7'], title: L('The 12-bar blues in 7ths', 'הבלוז של 12 תיבות בספטימות'), check: { kind: 'self' } },
  { id: 'chord-G5', domain: 'fretting', level: 3, title: L('Movable power chord', 'אקורד פאוור נע'), check: { kind: 'chord', chord: 'G5' } },
  { id: 'notes-string6', domain: 'fretboard', level: 3, title: L('The notes on string 6', 'הצלילים על מיתר 6'), check: { kind: 'play', arp: 'notes-6' } },
  { id: 'notes-string5', domain: 'fretboard', level: 3, title: L('The notes on string 5', 'הצלילים על מיתר 5'), check: { kind: 'play', arp: 'notes-5' } },
  { id: 'power-names', domain: 'fretboard', level: 3, title: L('Name a power chord by its root', 'שם לאקורד פאוור לפי היסוד'), check: { kind: 'quiz', id: 'power-names' } },
  { id: 'palm-mute', domain: 'picking', level: 3, after: ['chord-G5'], title: L('Palm muting', 'השתקה בכף היד'), check: { kind: 'self' } },
  { id: 'blues-shuffle', domain: 'rhythm', level: 3, title: L('The blues shuffle', 'שאפל הבלוז'), check: { kind: 'self' } },
  { id: 'chord-A-barre', domain: 'fretting', level: 3, barre: true, after: ['notes-string6'], title: L('E-shape barre (A at fret 5)', `ברה בצורת ${H('E')} (${H('A')} בסריג 5)`), check: { kind: 'chord', chord: 'barA5' } },
  { id: 'chord-F-barre', domain: 'fretting', level: 3, barre: true, after: ['chord-A-barre'], title: L('F as a full barre', `${H('F')} בברה מלא`), check: { kind: 'chord', chord: 'barF1' } },
  { id: 'barre-names', domain: 'fretboard', level: 3, title: L('Name an E-shape barre', `שם לברה בצורת ${H('E')}`), check: { kind: 'quiz', id: 'barre-names' } },
  { id: 'chord-Am-barre', domain: 'fretting', level: 3, barre: true, after: ['chord-A-barre'], title: L('Minor E-shape barre', `ברה מינורי בצורת ${H('E')}`), check: { kind: 'chord', chord: 'barAm5' } },
  { id: 'changes-AmF', domain: 'fretting', level: 3, after: ['chord-F-barre'], title: L('Am–F (barre) changes, 20 a minute', `החלפות ${H('Am–F')} (ברה), 20 בדקה`), check: { kind: 'changes', pair: ['Am', 'F'], min: 20 } },
  { id: 'song-barre', domain: 'repertoire', level: 3, after: ['chord-Am-barre'], title: L('A song with one barre shape', 'שיר בצורת ברה אחת'), check: { kind: 'self' } },
  { id: 'chord-B', domain: 'fretting', level: 3, barre: true, after: ['notes-string5'], title: L('A-shape barre (B)', `ברה בצורת ${H('A')} (${H('B')})`), check: { kind: 'chord', chord: 'barB2' } },
  { id: 'barreA-names', domain: 'fretboard', level: 3, title: L('Name an A-shape barre', `שם לברה בצורת ${H('A')}`), check: { kind: 'quiz', id: 'barreA-names' } },
  { id: 'chord-Bm', domain: 'fretting', level: 3, barre: true, after: ['chord-B'], title: L('Bm chord', `אקורד ${H('Bm')}`), check: { kind: 'chord', chord: 'barBm2' } },
  { id: 'changes-DBm', domain: 'fretting', level: 3, after: ['chord-Bm'], title: L('D–Bm changes, 20 a minute', `החלפות ${H('D–Bm')}, 20 בדקה`), check: { kind: 'changes', pair: ['D', 'Bm'], min: 20 } },
  { id: 'song-DABmG', domain: 'repertoire', level: 3, after: ['changes-DBm'], title: L('A song in D: D, A, Bm, G', `שיר ב־${H('D')}: ${H('D, A, Bm, G')}`), check: { kind: 'self' } },
  { id: 'two-shapes', domain: 'fretboard', level: 3, title: L('Every chord in two places', 'כל אקורד בשני מקומות'), check: { kind: 'quiz', id: 'two-shapes' } },
  { id: 'arp-tones', domain: 'fretboard', level: 3, title: L('Chord tones: root, 3rd, 5th', 'צלילי האקורד: יסוד, טרצה, קווינטה'), check: { kind: 'quiz', id: 'arp-tones' } },
  { id: 'arp-C-open', domain: 'picking', level: 3, title: L('Open C arpeggio', `ארפג׳יו ${H('C')} פתוח`), check: { kind: 'play', arp: 'C-open' } },
  { id: 'arp-G-E', domain: 'lead', level: 3, title: L('Arpeggio, root on string 6', 'ארפג׳יו, יסוד על מיתר 6'), check: { kind: 'play', arp: 'G-E' } },
  { id: 'arp-C-top', domain: 'fretboard', level: 3, title: L('C triads up the neck', `משולשי ${H('C')} לאורך הצוואר`), check: { kind: 'play', arp: ['C-top1', 'C-top2', 'C-top3'] } },
  { id: 'tap-basic', domain: 'lead', level: 4, after: ['arp-C-top'], title: L('Tap and pull off', 'הקשה ו־pull-off'), check: { kind: 'play', arp: 'tap-pull' } },
  { id: 'tap-triplet', domain: 'lead', level: 4, after: ['tap-basic'], title: L('Tapping triplets (tap, pull, hammer)', 'טריולות טאפינג (הקשה, pull, hammer)'), check: { kind: 'play', arp: 'tap-Am' } },
  { id: 'tap-formula', domain: 'fretboard', level: 4, title: L('Build a tapped chord on one string', 'לבנות אקורד בטאפינג על מיתר אחד'), check: { kind: 'quiz', id: 'tap-formula' } },
  { id: 'tap-chords', domain: 'lead', level: 4, after: ['tap-triplet'], title: L('Tapped arpeggios over Am–F–C–G', `ארפג׳יו בטאפינג על ${H('Am–F–C–G')}`), check: { kind: 'play', arp: ['tap-Am2', 'tap-F', 'tap-C', 'tap-G'] } },
  { id: 'tap-melody', domain: 'lead', level: 4, after: ['tap-basic'], title: L('A tapped melody over a pedal note', 'מנגינה בטאפינג מעל צליל עוגב'), check: { kind: 'play', arp: 'tap-melody' } },
  { id: 'tap-solo', domain: 'lead', level: 4, after: ['tap-triplet'], title: L('Tapping in a pentatonic solo', 'טאפינג בסולו פנטטוני'), check: { kind: 'play', arp: 'tap-penta' } },
];

export const skillById = (id) => SKILLS.find((s) => s.id === id) ?? TRIAD_SKILLS.find((s) => s.id === id);

// ---------------------------------------------------------------------------
// Lessons
//
// step kinds:
// `skill` on a tune / checklist / quiz step = the skill it passes when done.
//   explain   {title, text, shape?}                 text; `shape` shows a chord on the neck + "Hear"
//   tune      {title, text}                         the tuner, inline
//   checklist {title, text?, items:[…]}             the student ticks each item
//   quiz      {id, title, question, options:[…], answer, why}
//   chord     {chord, title, text}                  mic check of one chord shape
//   changes   {pair:[a,b], title, text}             one-minute changes (opens the tool, waits for a run)
//   arp       {arp: id | [ids], labels, hear?, compare?, title, text}
//                                                    arpeggio notes on the neck (teacher/arpeggios.js) + Hear
//   play      {arp, updown?, skill, title, text}   the mic follows the notes one by one (wait mode)
// homework: [{id, kind:'changes', pair, min, perDay} | {id, kind:'play', arp, updown, skill} | {id, kind:'self', text}]
// ---------------------------------------------------------------------------

const lessonFirstChords = {
  id: 'g1-first-chords',
  level: 1,
  title: L('Your first chords: D and A', `האקורדים הראשונים: ${H('D')} ו־${H('A')}`),
  objective: L(
    'Play D and A so every string rings, and change between them.',
    `לנגן ${H('D')} ו־${H('A')} כך שכל מיתר מצלצל, ולעבור ביניהם.`
  ),
  minutes: 25,
  skills: ['tuning', 'posture', 'strings', 'chord-D', 'chord-A', 'changes-AD'],
  steps: [
    {
      kind: 'explain',
      title: L('Today’s lesson', 'השיעור של היום'),
      text: L(
        'In 25 minutes you will play your first two chords, D and A, and switch between them. Everything else in the first months is built on this: clean chord shapes and moving between them in time. Work slowly — accuracy now saves months later.',
        `ב־25 הדקות הקרובות תנגן את שני האקורדים הראשונים שלך, ${H('D')} ו־${H('A')}, ותעבור ביניהם. כל מה שיבוא בחודשים הראשונים נבנה על זה: צורות אקורד נקיות ומעבר ביניהן בזמן. עבוד לאט — דיוק עכשיו חוסך חודשים אחר כך.`
      ),
    },
    {
      kind: 'tune',
      skill: 'tuning',
      title: L('Tune first', 'קודם מכוונים'),
      text: L(
        'An out-of-tune guitar makes right fingers sound wrong. Press Start, play one open string at a time, and turn its peg until the meter is green. From the thickest string: E A D G B E.',
        `גיטרה לא מכוונת גורמת לאצבעות נכונות להישמע לא נכון. לחץ התחל, נגן מיתר פתוח אחד בכל פעם, וסובב את המפתח שלו עד שהמחוון ירוק. מהמיתר העבה: ${H('E A D G B E')}.`
      ),
    },
    {
      kind: 'checklist',
      skill: 'posture',
      title: L('Sit and hold the guitar', 'ישיבה ואחיזה'),
      text: L('Check each point with the guitar in your hands.', 'בדוק כל נקודה כשהגיטרה בידיים שלך.'),
      items: [
        L('Sit upright, the guitar’s waist on your right leg, the neck slightly raised.', 'שב זקוף, המותן של הגיטרה על הרגל הימנית, הצוואר מורם מעט.'),
        L('Fretting-hand thumb behind the neck, roughly opposite your middle finger.', 'אגודל יד שמאל מאחורי הצוואר, בערך מול האצבע האמצעית.'),
        L('Press with the fingertips, fingers curved like holding a ball.', 'לוחצים עם קצות האצבעות, אצבעות מעוגלות כמו שמחזיקים כדור.'),
        L('Press just behind the fret wire, not on top of it and not in the middle of the gap.', 'לוחצים ממש מאחורי הסריג, לא עליו ולא באמצע המרווח.'),
        L('Fretting-hand nails short, shoulders loose.', 'ציפורני יד שמאל קצרות, כתפיים רפויות.'),
      ],
    },
    {
      kind: 'quiz',
      id: 'strings',
      skill: 'strings',
      title: L('String numbers', 'מספרי המיתרים'),
      question: L('Which string is string 1?', 'איזה מיתר הוא מיתר 1?'),
      options: [
        L('The thinnest string, nearest the floor (high E)', `המיתר הדק ביותר, הקרוב לרצפה (${H('E')} גבוה)`),
        L('The thickest string, nearest your face (low E)', `המיתר העבה ביותר, הקרוב לפנים (${H('E')} נמוך)`),
        L('The middle string (G)', `המיתר האמצעי (${H('G')})`),
      ],
      answer: 0,
      why: L(
        'Strings are numbered from the thinnest: 1 is high E, 6 is low E. Chord diagrams and lessons use these numbers.',
        `המיתרים ממוספרים מהדק: 1 הוא ${H('E')} גבוה, 6 הוא ${H('E')} נמוך. דיאגרמות אקורדים ושיעורים משתמשים במספרים האלה.`
      ),
    },
    {
      kind: 'explain',
      title: L('The D chord', `האקורד ${H('D')}`),
      shape: 'D',
      text: L(
        'Three fingers on the top three strings: index on string 3, fret 2; ring finger on string 2, fret 3; middle finger on string 1, fret 2. Strum only strings 4 to 1 — strings 5 and 6 stay silent. Listen first (Hear), then build the shape one finger at a time.',
        'שלוש אצבעות על שלושת המיתרים העליונים: אצבע 1 על מיתר 3, סריג 2; אצבע 3 על מיתר 2, סריג 3; אצבע 2 על מיתר 1, סריג 2. פורטים רק את מיתרים 4 עד 1 — מיתרים 5 ו־6 לא מנוגנים. קודם הקשב (שמע), ואז בנה את הצורה אצבע אחרי אצבע.'
      ),
    },
    {
      kind: 'chord',
      chord: 'D',
      title: L('Play D', `נגן ${H('D')}`),
      text: L(
        'Play each string of the chord one by one: every one should ring clearly. A dead string usually means a finger is touching it — curve that finger more. Then strum, and let the teacher listen.',
        'נגן כל מיתר של האקורד בנפרד: כל אחד צריך לצלצל נקי. מיתר מת אומר בדרך כלל שאצבע נוגעת בו — עגל אותה יותר. אחר כך פרוט, ותן למורה להקשיב.'
      ),
    },
    {
      kind: 'explain',
      title: L('The A chord', `האקורד ${H('A')}`),
      shape: 'A',
      text: L(
        'Three fingers side by side on fret 2: index on string 4, middle on string 3, ring on string 2. It is tight — angle the fingers so they fit. Strum strings 5 to 1; string 6 stays silent.',
        'שלוש אצבעות זו ליד זו על סריג 2: אצבע 1 על מיתר 4, אצבע 2 על מיתר 3, אצבע 3 על מיתר 2. צפוף — הטה את האצבעות כדי שייכנסו. פורטים את מיתרים 5 עד 1; מיתר 6 לא מנוגן.'
      ),
    },
    {
      kind: 'chord',
      chord: 'A',
      title: L('Play A', `נגן ${H('A')}`),
      text: L(
        'Same check: string by string, then strum. If string 1 is dead, the ring finger is lying on it — lift it onto its tip.',
        'אותה בדיקה: מיתר אחרי מיתר, ואז פריטה. אם מיתר 1 מת, אצבע 3 שוכבת עליו — הרם אותה לקצה.'
      ),
    },
    {
      kind: 'quiz',
      id: 'strum-D',
      title: L('Which strings?', 'אילו מיתרים?'),
      question: L('Which strings do you strum for D?', `אילו מיתרים פורטים ב־${H('D')}?`),
      options: [L('All six', 'כל השישה'), L('Strings 5 to 1', 'מיתרים 5 עד 1'), L('Strings 4 to 1', 'מיתרים 4 עד 1')],
      answer: 2,
      why: L('D starts on the open D string (4); strings 5 and 6 would add the wrong bass.', `${H('D')} מתחיל במיתר ${H('D')} הפתוח (4); מיתרים 5 ו־6 היו מוסיפים בס לא נכון.`),
    },
    {
      kind: 'explain',
      title: L('Changing chords', 'מעבר בין אקורדים'),
      text: L(
        'Move all fingers together, as one shape, not one after the other. Lift them only a little, and “see” the next shape in the air before you land. Slow and clean beats fast and messy — speed comes on its own.',
        'הזז את כל האצבעות יחד, כצורה אחת, ולא אחת אחרי השנייה. הרם אותן רק מעט, ו"ראה" את הצורה הבאה באוויר לפני הנחיתה. לאט ונקי עדיף על מהר ומלוכלך — המהירות מגיעה לבד.'
      ),
    },
    {
      kind: 'changes',
      pair: ['A', 'D'],
      title: L('One-minute changes: A and D', `החלפות בדקה: ${H('A')} ו־${H('D')}`),
      text: L(
        'One strum on A, one on D, and so on for 60 seconds — the microphone counts the clean changes. Any number is a fine start; you will see it grow during the week.',
        `פריטה אחת על ${H('A')}, אחת על ${H('D')}, וכך במשך 60 שניות — המיקרופון סופר את ההחלפות הנקיות. כל מספר הוא התחלה טובה; תראה אותו עולה במהלך השבוע.`
      ),
    },
  ],
  homework: [
    { id: 'ad-changes', kind: 'changes', pair: ['A', 'D'], min: 30, perDay: 1, text: L('One-minute changes A–D, once a day. Goal: 30.', `החלפות בדקה ${H('A–D')}, פעם ביום. יעד: 30.`) },
    { id: 'chords-check', kind: 'self', text: L('Every day: build D and A string by string until all strings ring.', `כל יום: בנה ${H('D')} ו־${H('A')} מיתר אחרי מיתר עד שכל המיתרים מצלצלים.`) },
  ],
};

// Arpeggios (2026-10-25, user's request). Method: hear the chord, name its
// tones by role, play it in one place, then the same chord in several places
// along the neck, then use it over a progression. Built on the published
// outlines of Rick Beato's "Arpeggio Masterclass" (close- and open-position
// triads first, three-string sets, then application; the goal is to hear the
// chord tones, not to memorise patterns) and JustinGuitar's triad arpeggios
// (root-6 and root-5 shapes, the top three strings first, roll a finger when
// two notes share a fret). All text and shapes here are our own.
const lessonArpeggios = {
  id: 'g3-arpeggios',
  level: 3,
  title: L('Arpeggios: the chord one note at a time', 'ארפג׳יו: האקורד צליל אחרי צליל'),
  objective: L(
    'Know the root, 3rd and 5th of a chord, play two movable arpeggio shapes, and find one chord in three places up the neck.',
    'לזהות יסוד, טרצה וקווינטה של אקורד, לנגן שתי צורות ארפג׳יו ניידות, ולמצוא אקורד אחד בשלושה מקומות לאורך הצוואר.'
  ),
  minutes: 30,
  skills: ['arp-tones', 'arp-C-open', 'arp-G-E', 'arp-C-top'],
  steps: [
    {
      kind: 'arp',
      arp: 'C-open',
      labels: 'note',
      compare: true,
      title: L('What is an arpeggio?', 'מה זה ארפג׳יו?'),
      text: L(
        'An arpeggio is a chord played one note at a time instead of all together. Listen: first C strummed, then the same C picked note by note. Same notes, a completely different feel — arpeggios are how chords become melody, in accompaniment and in solos.',
        `ארפג׳יו הוא אקורד שמנוגן צליל אחרי צליל, במקום כל הצלילים יחד. הקשב: קודם ${H('C')} בפריטה, ואחר כך אותו ${H('C')} צליל אחרי צליל. אותם צלילים, תחושה אחרת לגמרי — כך אקורד הופך למנגינה, בליווי ובסולו.`
      ),
    },
    {
      kind: 'arp',
      arp: 'C-open',
      labels: 'degree',
      title: L('Only three notes', 'רק שלושה צלילים'),
      text: L(
        'A major chord has three notes, each with a job: the ROOT (1) names the chord, the 3rd (3) makes it major or minor, the 5th (5) makes it full. C major = C (root), E (3rd), G (5th). The open C chord you know is just these three in different octaves: C E G C E. On the neck below, each dot shows its role.',
        `לאקורד מז׳ור יש שלושה צלילים, ולכל אחד תפקיד: היסוד (1) נותן לאקורד את שמו, הטרצה (3) קובעת אם הוא מז׳ור או מינור, והקווינטה (5) ממלאת אותו. ${H('C')} מז׳ור = ${H('C')} (יסוד), ${H('E')} (טרצה), ${H('G')} (קווינטה). אקורד ${H('C')} הפתוח שאתה מכיר הוא רק שלושת אלה באוקטבות שונות: ${H('C E G C E')}. על הצוואר למטה, כל נקודה מראה את התפקיד שלה.`
      ),
    },
    {
      kind: 'quiz',
      id: 'arp-tones',
      skill: 'arp-tones',
      title: L('Find the 3rd', 'מצא את הטרצה'),
      question: L('G major = G B D. Which note is the 3rd?', `${H('G')} מז׳ור = ${H('G B D')}. איזה צליל הוא הטרצה?`),
      options: [L('G', H('G')), L('B', H('B')), L('D', H('D'))],
      answer: 1,
      why: L(
        'G is the root (1), B the 3rd (3), D the 5th (5). Count letters from the root: G-a-B = 3, G-a-b-c-D = 5.',
        `${H('G')} הוא היסוד (1), ${H('B')} הטרצה (3), ${H('D')} הקווינטה (5). סופרים אותיות מהיסוד: ${H('G-A-B')} = 3, ${H('G-A-B-C-D')} = 5.`
      ),
    },
    {
      kind: 'play',
      arp: 'C-open',
      updown: true,
      skill: 'arp-C-open',
      title: L('Your first arpeggio', 'הארפג׳יו הראשון שלך'),
      text: L(
        'Hold the open C chord and pick its strings one by one: from string 5 down to string 1, then back up to 5. Slowly — one note, let it ring, the next. The teacher listens and lights the next note on the neck when it hears the right one.',
        `החזק את אקורד ${H('C')} הפתוח ופרוט את המיתרים שלו אחד אחד: ממיתר 5 עד מיתר 1, ובחזרה עד 5. לאט — צליל, לתת לו לצלצל, הבא. המורה מקשיב, ומדליק על הצוואר את הצליל הבא כשהוא שומע את הנכון.`
      ),
    },
    {
      kind: 'arp',
      arp: 'G-E',
      labels: 'degree',
      title: L('Shape 1: root on string 6', 'צורה 1: היסוד על מיתר 6'),
      text: L(
        'This shape lives inside the barre chord with its root on string 6 (the “E shape”). Here it is G at fret 3, two octaves: 1 3 5 1 3 5 1 = G B D G B D G. Keep one finger per fret: index on fret 2, middle on 3, ring on 4, pinky on 5. Strings 5 and 4 both use fret 5 — play the first with the pinky tip, then roll the same finger flat onto the next string; strings 2 and 1 at fret 3 work the same with the middle finger. It is movable: start at fret 5 and it is A, at fret 8 it is C.',
        `הצורה הזו נמצאת בתוך אקורד הברה שהיסוד שלו על מיתר 6 ("צורת ${H('E')}"). כאן זה ${H('G')} בסריג 3, שתי אוקטבות: ${H('1 3 5 1 3 5 1')} = ${H('G B D G B D G')}. אצבע אחת לכל סריג: אצבע 1 על סריג 2, אצבע 2 על 3, אצבע 3 על 4, אצבע 4 על 5. מיתרים 5 ו־4 שניהם בסריג 5 — נגן את הראשון בקצה הזרת, ואז גלגל את אותה אצבע אל המיתר הבא; כך גם מיתרים 2 ו־1 בסריג 3, עם אצבע 2. הצורה ניידת: מתחילים בסריג 5 וזה ${H('A')}, בסריג 8 זה ${H('C')}.`
      ),
    },
    {
      kind: 'play',
      arp: 'G-E',
      updown: true,
      skill: 'arp-G-E',
      title: L('Play shape 1', 'נגן את צורה 1'),
      text: L(
        'Up and back down, 13 notes. Lift each finger as soon as the next note sounds, so the notes stay separate. If the teacher waits on a note, check that it is the right string and fret and that it rings clean.',
        'למעלה ובחזרה למטה, 13 צלילים. הרם כל אצבע ברגע שהצליל הבא נשמע, כדי שהצלילים יישארו נפרדים. אם המורה ממתין על צליל, בדוק שזה המיתר והסריג הנכונים ושהוא מצלצל נקי.'
      ),
    },
    {
      kind: 'arp',
      arp: 'C-A',
      labels: 'degree',
      title: L('Shape 2: root on string 5', 'צורה 2: היסוד על מיתר 5'),
      text: L(
        'The second shape comes from the barre chord with its root on string 5 (the “A shape”). C at fret 3: C E G C E G = 1 3 5 1 3 5. Three notes sit on fret 5 (strings 4, 3, 2) — use the ring finger for the first and roll it; many players use the pinky for string 2. With these two shapes you can play an arpeggio for any major chord: find its root on string 6 or 5.',
        `הצורה השנייה באה מאקורד הברה שהיסוד שלו על מיתר 5 ("צורת ${H('A')}"). ${H('C')} בסריג 3: ${H('C E G C E G')} = ${H('1 3 5 1 3 5')}. שלושה צלילים יושבים על סריג 5 (מיתרים 4, 3, 2) — נגן את הראשון באצבע 3 וגלגל אותה; נגנים רבים מנגנים את מיתר 2 בזרת. עם שתי הצורות האלה אפשר לנגן ארפג׳יו לכל אקורד מז׳ור: מוצאים את היסוד שלו על מיתר 6 או 5.`
      ),
    },
    {
      kind: 'checklist',
      metronome: 60,
      title: L('How to pick an arpeggio', 'איך פורטים ארפג׳יו'),
      text: L('The habits that make an arpeggio sound clean:', 'ההרגלים שגורמים לארפג׳יו להישמע נקי:'),
      items: [
        L('Start with alternate picking — down, up, down, up — one note per click at 60 bpm (Start below).', 'התחל בפריטה מתחלפת — למטה, למעלה, למטה, למעלה — צליל אחד בכל קליק ב־60 BPM (הפעל כאן למטה).'),
        L('Only notes that are clean go faster: when it is clean 3 times in a row, add 4–5 bpm.', 'מהירות רק אחרי ניקיון: כשזה נקי 3 פעמים ברצף, הוסף 4–5 BPM.'),
        L('Mute what you are not playing: the side of the picking hand rests lightly on the low strings.', 'השתק את מה שלא מנגנים: צד כף יד ימין נח בעדינות על המיתרים הנמוכים.'),
        L('Later: when two notes in a row go to the next string in the same direction, one stroke can play both (economy / sweep picking).', 'בהמשך: כשני צלילים ברצף עוברים למיתר הבא באותו כיוון, תנועה אחת יכולה לנגן את שניהם (פריטת אקונומי / סוויפ).'),
      ],
    },
    {
      kind: 'arp',
      arp: ['C-top1', 'C-top2', 'C-top3'],
      labels: 'degree',
      title: L('One chord, three places', 'אקורד אחד, שלושה מקומות'),
      text: L(
        'Now the same chord along the neck, on the top three strings only. Shape A (fret 3–5) starts on the root: C E G. Shape B (fret 8–9) starts on the 3rd: E G C. Shape C (fret 12–13) starts on the 5th: G C E. Each shape begins on the next chord tone of the one before, so the neck is just C E G repeating up to fret 12, where it starts again. Small shapes like these are what players use to solo over chords anywhere on the neck.',
        `עכשיו אותו אקורד לאורך הצוואר, רק על שלושת המיתרים העליונים. צורה א (סריג 3–5) מתחילה ביסוד: ${H('C E G')}. צורה ב (סריג 8–9) מתחילה בטרצה: ${H('E G C')}. צורה ג (סריג 12–13) מתחילה בקווינטה: ${H('G C E')}. כל צורה מתחילה בצליל האקורד הבא אחרי זו שלפניה, כך שהצוואר הוא בסך הכול ${H('C E G')} שחוזרים על עצמם עד סריג 12, ושם מתחילים שוב. צורות קטנות כאלה הן מה שנגנים משתמשים בו כדי לאלתר מעל אקורדים בכל מקום על הצוואר.`
      ),
    },
    {
      kind: 'play',
      arp: ['C-top1', 'C-top2', 'C-top3'],
      skill: 'arp-C-top',
      title: L('Climb the neck', 'לטפס על הצוואר'),
      text: L(
        'Play shape A, B, then C — three notes each, low to high, sliding your hand up between them. 9 notes. Say the role in your head as you play: 1 3 5, 3 5 1, 5 1 3.',
        `נגן צורה א, ב ואז ג — שלושה צלילים בכל אחת, מהנמוך לגבוה, ולהחליק את היד למעלה ביניהן. 9 צלילים. אמור בראש את התפקיד בזמן הנגינה: ${H('1 3 5, 3 5 1, 5 1 3')}.`
      ),
    },
    {
      kind: 'quiz',
      id: 'arp-shape-b',
      title: L('Which role?', 'איזה תפקיד?'),
      question: L('Shape B starts on E. In C major, E is the…', `צורה ב מתחילה ב־${H('E')}. ב־${H('C')} מז׳ור, ${H('E')} הוא ה…`),
      options: [L('Root', 'יסוד'), L('3rd', 'טרצה'), L('5th', 'קווינטה')],
      answer: 1,
      why: L('C (1), E (3), G (5). The lowest note of a shape tells you which shape it is.', `${H('C')} (1), ${H('E')} (3), ${H('G')} (5). הצליל הנמוך בצורה אומר לך איזו צורה זו.`),
    },
    {
      kind: 'arp',
      arp: 'Am-open',
      labels: 'degree',
      hear: ['C-open', 'Am-open'],
      title: L('Use it in music', 'שימוש במוזיקה'),
      text: L(
        'Arpeggios turn a chord progression into a picked accompaniment. Hear C, then Am, each picked note by note. Am = A (1), C (♭3), E (5): the minor 3rd is one fret lower than a major 3rd — that is the whole difference between major and minor. Try it on a song you know: hold each chord and pick its notes instead of strumming.',
        `ארפג׳יו הופך מהלך אקורדים לליווי בפריטה. הקשב ל־${H('C')} ואחר כך ל־${H('Am')}, כל אחד צליל אחרי צליל. ${H('Am = A (1), C (♭3), E (5)')}. הטרצה הקטנה נמוכה בסריג אחד מהטרצה הגדולה — זה כל ההבדל בין מז׳ור למינור. נסה את זה על שיר שאתה מכיר: החזק כל אקורד ופרוט את הצלילים שלו במקום פריטה מלאה.`
      ),
    },
  ],
  homework: [
    { id: 'arp-g-e', kind: 'play', arp: 'G-E', updown: true, skill: 'arp-G-E', text: L('Shape 1 (G, root on string 6), up and down — once a day with the teacher listening.', `צורה 1 (${H('G')}, יסוד על מיתר 6), למעלה ולמטה — פעם ביום כשהמורה מקשיב.`) },
    { id: 'arp-c-top', kind: 'play', arp: ['C-top1', 'C-top2', 'C-top3'], skill: 'arp-C-top', text: L('C triads up the neck (shapes A, B, C) — once a day.', `משולשי ${H('C')} לאורך הצוואר (צורות א, ב, ג) — פעם ביום.`) },
    { id: 'arp-tempo', kind: 'self', text: L('5 minutes with the metronome: one note per click at 60 bpm, then two per click.', '5 דקות עם מטרונום: צליל בכל קליק ב־60 BPM, ואז שניים בכל קליק.') },
  ],
};


// ---------------------------------------------------------------------------
// Level 4 — two-hand TAPPING (user's request 2026-10-26; one-finger tapping
// first, multi-finger / two-handed later). Method from published teaching:
// Premier Guitar "Cram Session: Two-Hand Tapping" (tapping = picking-hand
// hammer-ons extending a line; three-note-per-string arpeggios on one string
// with voice leading; pentatonic shapes + "hammer-ons from nowhere"),
// fretjam's beginner method (middle finger taps so the pick stays held; tap
// just behind the fret; pull off with a light downward pluck — too hard sounds
// like a bend; first a pedal exercise; steady rhythm with a metronome),
// GuitarLessons.com (mute the strings above with the picking hand, below with
// the fretting hand) and Rockschool (tapping in the Grade 4 syllabus). The
// Eruption-style triplet (tap - pull-off - hammer-on) is the standard first
// pattern. The chord-tone formula and all examples here are our own.
const lessonTapping = {
  id: 'g4-tapping',
  level: 4,
  title: L('Tapping: the picking hand on the fretboard', 'טאפינג: יד ימין על הצוואר'),
  objective: L(
    'Tap cleanly with the picking hand, play tapped triplets in time, build a tapped arpeggio for any chord on one string, and use a tapped note to extend a pentatonic solo.',
    'להקיש נקי ביד ימין, לנגן טריולות טאפינג בזמן, לבנות ארפג׳יו בטאפינג לכל אקורד על מיתר אחד, ולהשתמש בצליל מוקש כדי להרחיב סולו פנטטוני.'
  ),
  minutes: 35,
  skills: ['tap-basic', 'tap-triplet', 'tap-formula', 'tap-chords', 'tap-melody', 'tap-solo'],
  steps: [
    {
      kind: 'arp',
      arp: 'tap-Am',
      labels: 'finger',
      title: L('What is tapping?', 'מה זה טאפינג?'),
      text: L(
        'Tapping means the PICKING hand plays notes on the fretboard: it hammers a note on (the tap) and pulls off to a note the fretting hand holds. No pick stroke at all — the line flows like a keyboard part and can reach notes the fretting hand never could. Eddie Van Halen made it famous in 1978. Listen to the classic pattern: tap, pull off, hammer on, over and over.',
        'טאפינג הוא נגינה של יד ימין — היד הפורטת — על הצוואר: היא מקישה צליל (ה־tap) ואז עושה pull-off אל צליל שיד שמאל מחזיקה. בלי פריטה בכלל — הקו זורם כמו בקלידים ומגיע לצלילים שיד שמאל לא מגיעה אליהם. ⁦Eddie Van Halen⁩ הפך את זה למפורסם ב־⁦1978⁩. הקשב לתבנית הקלאסית: הקשה, ⁦pull-off⁩, ⁦hammer-on⁩, שוב ושוב.'
      ),
    },
    {
      kind: 'checklist',
      title: L('Set up the tap', 'הכנה להקשה'),
      text: L('How teachers set it up — tick each one as you try it:', 'כך מורים בונים את ההקשה — סמן כל אחד כשאתה מנסה:'),
      items: [
        L('Tap with the MIDDLE finger of the picking hand — keep holding the pick between thumb and index, so you can switch back to picking at once.', 'הקש באצבע האמה של יד ימין — המפרט נשאר בין האגודל לאצבע המורה, כדי שתוכל לחזור לפריטה מיד.'),
        L('Rest the thumb (or the side of the hand) on the top edge of the neck as an anchor.', 'הנח את האגודל (או את צד כף היד) על השפה העליונה של הצוואר, כעוגן.'),
        L('Tap just behind the fret, like a fretting finger — firm and fast, so the note sounds on its own.', 'הקש ממש מאחורי הסריג, כמו אצבע של יד שמאל — חזק ומהיר, כך שהצליל יישמע בעצמו.'),
        L('Pull off with a small DOWNWARD flick (toward the floor), like plucking the string — too hard and it sounds like a bend.', 'עשה ⁦pull-off⁩ בתנועה קטנה כלפי מטה (לכיוון הרצפה), כמו פריטה של המיתר — חזק מדי וזה יישמע כמו כיפוף.'),
        L('Mute: the picking hand’s palm on the strings BELOW (lower strings), the fretting hand’s fingers lightly on the strings ABOVE.', 'השתקה: כף יד ימין על המיתרים הנמוכים, ואצבעות יד שמאל נוגעות בעדינות במיתרים הגבוהים.'),
      ],
    },
    {
      kind: 'play',
      arp: 'tap-pull',
      labels: 'finger',
      skill: 'tap-basic',
      title: L('First taps: tap and pull off', 'הקשות ראשונות: הקשה ו־pull-off'),
      text: L(
        'Index finger holds fret 5 on the B string (E). Tap fret 12 (B) and pull off to the 5: B – E – B – E… 8 notes. Both notes should sound equally loud — the pull-off is what makes the fretted note speak.',
        'אצבע 1 מחזיקה את סריג 5 על מיתר ⁦B⁩ (⁦E⁩). הקש על סריג 12 (⁦B⁩) ועשה ⁦pull-off⁩ אל ה־5: ⁦B – E – B – E⁩… 8 צלילים. שני הצלילים צריכים להישמע באותה עוצמה — ה־⁦pull-off⁩ הוא מה שגורם לצליל של יד שמאל להישמע.'
      ),
    },
    {
      kind: 'play',
      arp: 'tap-Am',
      labels: 'finger',
      skill: 'tap-triplet',
      title: L('The tapping triplet', 'טריולת הטאפינג'),
      text: L(
        'High E string: index on fret 5, pinky on 8. Tap 12 → pull off to 5 → hammer on 8, and again: three even notes per beat (a triplet). Count “1-trip-let, 2-trip-let”: the tap always falls on the number. 12 notes. Start slowly; speed comes only when every note is even.',
        'מיתר ⁦E⁩ הגבוה: אצבע 1 על סריג 5, זרת על 8. הקשה על 12 ← ⁦pull-off⁩ ל־5 ← ⁦hammer-on⁩ ל־8, ושוב: שלושה צלילים שווים בכל פעמה (טריולה). ספור "⁦1⁩־טרי־אולה, ⁦2⁩־טרי־אולה": ההקשה תמיד נופלת על המספר. 12 צלילים. התחל לאט; מהירות רק כשכל הצלילים שווים.'
      ),
    },
    {
      kind: 'arp',
      arp: 'tap-Am',
      labels: 'degree',
      title: L('The formula: three chord tones on one string', 'הנוסחה: שלושה צלילי אקורד על מיתר אחד'),
      text: L(
        'Why does that sound like A minor? Its three notes ARE the A minor chord: fret 5 = A (root, 1), fret 8 = C (minor 3rd, ♭3), fret 12 = E (5th, 5). The formula for any chord: 1) list its chord tones (A minor = A C E); 2) find three of them in a row up ONE string; 3) the fretting hand takes the two lower ones (index + ring or pinky), the tap takes the highest. Play tap – pull – hammer and you are playing that chord.',
        'למה זה נשמע ⁦A⁩ מינור? שלושת הצלילים הם אקורד ⁦A⁩ מינור: סריג 5 = ⁦A⁩ (יסוד, 1), סריג 8 = ⁦C⁩ (טרצה קטנה, ⁦♭3⁩), סריג 12 = ⁦E⁩ (קווינטה, 5). הנוסחה לכל אקורד: 1) רשום את צלילי האקורד (⁦A⁩ מינור = ⁦A C E⁩); 2) מצא שלושה מהם ברצף לאורך מיתר אחד; 3) יד שמאל לוקחת את שני הנמוכים (אצבע 1 + 3 או זרת), וההקשה את הגבוה. נגן הקשה – ⁦pull⁩ – ⁦hammer⁩ ואתה מנגן את האקורד.'
      ),
    },
    {
      kind: 'quiz',
      id: 'tap-formula',
      skill: 'tap-formula',
      title: L('Use the formula', 'השתמש בנוסחה'),
      question: L(
        'C major = C E G. On the high E string the fretting hand holds C (fret 8) and E (fret 12). Which fret do you tap?',
        '⁦C⁩ מז׳ור = ⁦C E G⁩. על מיתר ⁦E⁩ הגבוה יד שמאל מחזיקה ⁦C⁩ (סריג 8) ו־⁦E⁩ (סריג 12). על איזה סריג מקישים?'
      ),
      options: [L('13 (F)', '⁦13 (F)⁩'), L('15 (G)', '⁦15 (G)⁩'), L('17 (A)', '⁦17 (A)⁩')],
      answer: 1,
      why: L(
        'The next chord tone above E is G — the 5th of C — at fret 15. F and A are not in the C chord.',
        'צליל האקורד הבא מעל ⁦E⁩ הוא ⁦G⁩ — הקווינטה של ⁦C⁩ — בסריג 15. ⁦F⁩ ו־⁦A⁩ אינם באקורד ⁦C⁩.'
      ),
    },
    {
      kind: 'arp',
      arp: ['tap-Am2', 'tap-F', 'tap-C', 'tap-G'],
      labels: 'degree',
      title: L('Through a chord progression', 'לאורך מהלך אקורדים'),
      text: L(
        'Am – F – C – G, two triplets each, all on the high E string. Move as LITTLE as possible (voice leading): Am → F keeps A and C under the fretting hand, only the tap moves from 12 (E) to 13 (F). C = C E G (frets 8, 12, tap 15). G = B D G (frets 7, 10, tap 15) — the tap stays, the fretting hand moves down one fret. This is how tapped chord passages are built.',
        '⁦Am – F – C – G⁩, שתי טריולות לכל אקורד, הכול על מיתר ⁦E⁩ הגבוה. זזים כמה שפחות (הובלת קולות): ⁦Am → F⁩ — יד שמאל נשארת על ⁦A⁩ ו־⁦C⁩, ורק ההקשה זזה מ־12 (⁦E⁩) ל־13 (⁦F⁩). ⁦C = C E G⁩ (סריגים 8, 12, הקשה 15). ⁦G = B D G⁩ (סריגים 7, 10, הקשה 15) — ההקשה נשארת, ויד שמאל יורדת סריג אחד. כך בונים קטעי אקורדים בטאפינג.'
      ),
    },
    {
      kind: 'play',
      arp: ['tap-Am2', 'tap-F', 'tap-C', 'tap-G'],
      labels: 'finger',
      skill: 'tap-chords',
      title: L('Play the progression', 'נגן את המהלך'),
      text: L('24 notes: Am, F, C, G — tap, pull, hammer, twice per chord. Change shape without breaking the rhythm.', '24 צלילים: ⁦Am, F, C, G⁩ — הקשה, ⁦pull⁩, ⁦hammer⁩, פעמיים לכל אקורד. החלף צורה בלי לשבור את הקצב.'),
    },
    {
      kind: 'arp',
      arp: 'tap-melody',
      labels: 'degree',
      title: L('The melodic style: a melody over a pedal', 'הסגנון המלודי: מנגינה מעל צליל עוגב'),
      text: L(
        'Tapping is not only speed. Here the index holds one note — E on the B string (fret 5), the “pedal” — and the TAP plays a melody above it: B C D E D C B (frets 12 13 15 17 15 13 12), each tap pulled off back to the E. The melody is the E natural minor scale (5, ♭6, ♭7, 1); the pedal keeps the key in your ear. Players like Joe Satriani use this singing, legato sound.',
        'טאפינג הוא לא רק מהירות. כאן אצבע 1 מחזיקה צליל אחד — ⁦E⁩ על מיתר ⁦B⁩ (סריג 5), "צליל העוגב" — וההקשה מנגנת מעליו מנגינה: ⁦B C D E D C B⁩ (סריגים ⁦12 13 15 17 15 13 12⁩), וכל הקשה חוזרת ב־⁦pull-off⁩ אל ה־⁦E⁩. המנגינה היא סולם ⁦E⁩ מינור טבעי (⁦5, ♭6, ♭7, 1⁩); צליל העוגב שומר את הטונליות באוזן. נגנים כמו ⁦Joe Satriani⁩ משתמשים בצליל השר והרציף הזה.'
      ),
    },
    {
      kind: 'play',
      arp: 'tap-melody',
      labels: 'finger',
      skill: 'tap-melody',
      title: L('Play the melody', 'נגן את המנגינה'),
      text: L('14 notes. Let each tapped note sing a little before the pull-off; aim for the same volume on the melody and the pedal.', '14 צלילים. תן לכל צליל מוקש "לשיר" רגע לפני ה־⁦pull-off⁩; כוון לאותה עוצמה במנגינה ובצליל העוגב.'),
    },
    {
      kind: 'arp',
      arp: 'tap-penta',
      labels: 'degree',
      title: L('Tapping in a solo', 'טאפינג בסולו'),
      text: L(
        'In a solo, tapping extends the box you already know. A minor pentatonic, box 1 (frets 5–8). The rule: on the string you are on, tap a note of the SAME scale above the box — ideally a chord tone, so it lands strongly. High E: the box has A (5) and C (8); tap E (12), the 5th. B string: E (5) and G (8); tap A (10), the root. Play tap – pull – pull (12-8-5) as falling triplets, then the same on the B string (10-8-5), and land on A. Any scale, any box: tap the scale continuing up the string.',
        'בסולו, הטאפינג מרחיב את הקופסה שאתה כבר מכיר. ⁦A⁩ מינור פנטטוני, קופסה 1 (סריגים ⁦5–8⁩). הכלל: על המיתר שאתה נמצא בו, הקש צליל מאותו סולם מעל הקופסה — רצוי צליל אקורד, כדי שינחת חזק. מיתר ⁦E⁩ הגבוה: בקופסה יש ⁦A⁩ (5) ו־⁦C⁩ (8); מקישים ⁦E⁩ (12), הקווינטה. מיתר ⁦B⁩: ⁦E⁩ (5) ו־⁦G⁩ (8); מקישים ⁦A⁩ (10), היסוד. נגן הקשה – ⁦pull⁩ – ⁦pull⁩ (⁦12-8-5⁩) בטריולות יורדות, ואז אותו דבר על מיתר ⁦B⁩ (⁦10-8-5⁩), ונחת על ⁦A⁩. כל סולם, כל קופסה: מקישים את המשך הסולם במעלה המיתר.'
      ),
    },
    {
      kind: 'play',
      arp: 'tap-penta',
      labels: 'finger',
      skill: 'tap-solo',
      title: L('Play the solo lick', 'נגן את הליק'),
      text: L('13 notes, ending on A. Then try it in your own solos: one tapped phrase at the top of a pentatonic run.', '13 צלילים, עם סיום על ⁦A⁩. אחר כך נסה בסולואים שלך: משפט אחד בטאפינג בראש ריצה פנטטונית.'),
    },
    {
      kind: 'checklist',
      metronome: 60,
      title: L('How to practise tapping', 'איך מתרגלים טאפינג'),
      text: L('The habits that make tapping clean:', 'ההרגלים שהופכים טאפינג לנקי:'),
      items: [
        L('Metronome at 60: one triplet per click. Up 4–5 bpm only after 3 clean, even repetitions.', 'מטרונום ב־⁦60⁩: טריולה בכל קליק. מעלים ⁦4–5 BPM⁩ רק אחרי 3 חזרות נקיות ושוות.'),
        L('Listen for the weak note — usually the hammer-on: all three notes of the triplet as loud as each other.', 'הקשב לצליל החלש — בדרך כלל ה־⁦hammer-on⁩: שלושת הצלילים בטריולה באותה עוצמה.'),
        L('Silence between strings: if other strings ring, fix the muting before going faster.', 'שקט בין המיתרים: אם מיתרים אחרים מצלצלים, תקן את ההשתקה לפני שמאיצים.'),
        L('More licks: Practice → Lick Trainer → Tapping (classic rock and melodic) — the trainer judges timing too.', 'עוד ליקים: תרגול ← מאמן ליקים ← טאפינג (רוק קלאסי ומלודי) — המאמן בודק גם את התזמון.'),
      ],
    },
  ],
  homework: [
    { id: 'tap-triplet-hw', kind: 'play', arp: 'tap-Am', labels: 'finger', skill: 'tap-triplet', text: L('The A minor tapping triplet (12-5-8) — once a day with the teacher listening.', 'טריולת הטאפינג של ⁦A⁩ מינור (⁦12-5-8⁩) — פעם ביום כשהמורה מקשיב.') },
    { id: 'tap-prog-hw', kind: 'play', arp: ['tap-Am2', 'tap-F', 'tap-C', 'tap-G'], labels: 'finger', skill: 'tap-chords', text: L('Am – F – C – G tapped — once a day.', '⁦Am – F – C – G⁩ בטאפינג — פעם ביום.') },
    { id: 'tap-solo-hw', kind: 'play', arp: 'tap-penta', labels: 'finger', skill: 'tap-solo', text: L('The pentatonic tapping lick — once a day.', 'ליק הטאפינג הפנטטוני — פעם ביום.') },
    { id: 'tap-metro', kind: 'self', text: L('5 minutes: triplets with the metronome at 60, then 64, 68 — only when even.', '5 דקות: טריולות עם מטרונום ב־⁦60⁩, ואז ⁦64, 68⁩ — רק כשהן שוות.') },
  ],
};


// ---------------------------------------------------------------------------
// Level 0 — first steps (2026-10-31, onboarding plan phase 2). For someone
// who has never held a guitar: a clean sound before any chord. Order follows
// common method books (Hal Leonard Guitar Method Book 1 starts on E F G on
// the high E string; JustinGuitar's beginner course on posture, tuning and a
// two-finger first chord); text and exercises are our own. "Ode to Joy" is
// Beethoven (public domain).
// ---------------------------------------------------------------------------

// The very first lesson (2026-11-06, user-approved mockups on the Design
// canvas "יסודות הגיטרה — הדמיות"): the words and pictures every later lesson
// uses — parts of the guitar, string numbers, finger numbers, where to press,
// how the app draws the neck, how to read a chord diagram, strumming down and
// up. Each step is an animated picture (`kind: 'visual'`, BasicsVisual.jsx);
// nothing is measured. Skipped by anyone who already started another lesson.
const lessonBasics = {
  id: 'g0-basics',
  level: 0,
  onlyFirst: true,
  title: L('Meet the guitar', 'הכירו את הגיטרה'),
  objective: L(
    'Know the words and pictures every lesson uses: parts, strings, fingers, frets, the neck on screen, chord diagrams and strumming.',
    'להכיר את המילים והציורים שבכל שיעור: חלקי הגיטרה, המיתרים, האצבעות, הסריגים, הצוואר במסך, שרטוט אקורד ופריטה.'
  ),
  minutes: 5,
  skills: [],
  steps: [
    {
      kind: 'visual',
      visual: 'parts',
      title: L('Meet the guitar', 'הכירו את הגיטרה'),
      text: L('The six parts of the guitar that every lesson refers to. Each one lights up in turn, with what it does.', 'ששת חלקי הגיטרה שכל שיעור מזכיר. כל חלק נדלק בתורו, עם התפקיד שלו.'),
    },
    {
      kind: 'visual',
      visual: 'strings',
      title: L('Six strings, six names', 'שישה מיתרים, שישה שמות'),
      text: L(
        'Strings are numbered from the thinnest: string 1 is the thinnest and highest in pitch, string 6 the thickest and lowest. In playing position string 6 is on top, nearest your face.',
        'המיתרים ממוספרים מהדק אל העבה: מיתר 1 הוא הדק והגבוה ביותר בצליל, מיתר 6 העבה והנמוך ביותר. בתנוחת נגינה מיתר 6 נמצא למעלה, הקרוב ביותר לפנים.'
      ),
    },
    {
      kind: 'visual',
      visual: 'fingers',
      title: L('Every finger has a number', 'לכל אצבע מספר'),
      text: L(
        'On the fretting hand (the left hand for a right-handed player) the fingers are numbered 1 to 4: index 1, middle 2, ring 3, little finger 4. The thumb has no number — it stays behind the neck. “Finger 2 at fret 2” means the middle finger.',
        `ביד הלוחצת על המיתרים (יד שמאל אצל נגן ימני) האצבעות ממוספרות ${H('1')} עד ${H('4')}: מורה ${H('1')}, אמה ${H('2')}, קמיצה ${H('3')}, זרת ${H('4')}. לאגודל אין מספר — הוא נשאר מאחורי הצוואר. „אצבע ${H('2')} בסריג ${H('2')}” פירושו האמה.`
      ),
    },
    {
      kind: 'visual',
      visual: 'fret',
      title: L('Where exactly to press', 'איפה בדיוק לוחצים'),
      text: L(
        '“Fret 2” means: press with the fingertip just behind the second fret wire, on the side toward the head. On the wire itself the note is muted; too far back it buzzes.',
        `„סריג ${H('2')}” פירושו: לוחצים בקצה האצבע ממש לפני פס המתכת השני, בצד הפונה אל הראש. על הפס עצמו הצליל נחנק; רחוק ממנו הצליל מזמזם.`
      ),
    },
    {
      kind: 'visual',
      visual: 'neck',
      stage: 'Em',
      title: L('The neck on screen = the guitar in your lap', 'הצוואר במסך = הגיטרה שבחיקך'),
      text: L(
        'The app draws the neck as you see it when you look down at it while playing: the head on the left, string 1 (thin) at the top, string 6 (thick) at the bottom, and the fret numbers along the neck.',
        `הצוואר באפליקציה מצויר כפי שרואים אותו כשמביטים עליו מלמעלה תוך כדי נגינה: הראש משמאל, מיתר ${H('1')} (הדק) למעלה, מיתר ${H('6')} (העבה) למטה, ומספרי הסריגים לאורך הצוואר.`
      ),
    },
    {
      kind: 'visual',
      visual: 'diagram',
      stage: 'Em',
      title: L('A chord diagram = the neck standing up', 'שרטוט אקורד = הצוואר בעמידה'),
      text: L(
        'A chord diagram shows the neck standing upright, facing you: the nut is the thick line at the top, the vertical lines are the strings — string 6 on the left — and the horizontal lines are the fret wires. A dot marks where a finger presses (its number inside), O an open string, X a string not played.',
        `שרטוט אקורד מציג את הצוואר עומד, פונה אליכם: האוכף הוא הקו העבה למעלה, הקווים האנכיים הם המיתרים — מיתר ${H('6')} משמאל — והקווים האופקיים הם פסי המתכת. עיגול מסמן היכן לוחצת אצבע (המספר שלה בתוכו), ${H('O')} — מיתר פתוח, ${H('X')} — מיתר שלא מנגנים.`
      ),
    },
    {
      kind: 'visual',
      visual: 'strum',
      title: L('Strumming down and up', 'פריטה למטה ולמעלה'),
      text: L(
        '↓ Downstroke: the pick moves from string 6 toward string 1, toward the floor. ↑ Upstroke: back, from string 1 toward string 6. The motion comes from the wrist and forearm and never stops, like a pendulum — that is what keeps the rhythm steady.',
        `↓ פריטה למטה: המפרט נע ממיתר ${H('6')} לכיוון מיתר ${H('1')}, אל הרצפה. ↑ פריטה למעלה: חזרה, ממיתר ${H('1')} לכיוון מיתר ${H('6')}. התנועה באה מפרק היד והאמה ואינה נעצרת, כמו מטוטלת — זה מה ששומר על קצב יציב.`
      ),
    },
  ],
};

const lessonFirstNote = {
  id: 'g0-first-note',
  level: 0,
  title: L('The guitar and your first sound', 'הגיטרה והצליל הראשון'),
  objective: L(
    'Hold the guitar and the pick, tune, and play the six open strings by name.',
    'להחזיק את הגיטרה והמפרט, לכוון, ולנגן את ששת המיתרים הפתוחים בשמם.'
  ),
  minutes: 10,
  skills: ['posture', 'tuning', 'strings', 'open-strings'],
  steps: [
    {
      kind: 'explain',
      title: L('Today’s lesson', 'השיעור של היום'),
      text: L(
        'Ten minutes, no chords yet: holding the guitar, tuning it, and playing its six open strings one by one while the teacher listens. Each string is wound on a tuning peg on the head. Tightening the string raises its pitch; loosening it lowers it.',
        'עשר דקות, עוד בלי אקורדים: אחיזת הגיטרה, כיוונה, ונגינת ששת המיתרים הפתוחים אחד אחד כשהמורה מקשיב. כל מיתר מלופף על מפתח כיוון בראש הגיטרה. מתיחת המיתר מגביהה את הצליל; שחרורו מנמיך אותו.'
      ),
    },
    {
      kind: 'checklist',
      skill: 'posture',
      title: L('Sit and hold the guitar', 'ישיבה ואחיזה'),
      text: L('Check each point with the guitar in your hands.', 'בדוק כל נקודה כשהגיטרה בידיים שלך.'),
      items: [
        L('Sit upright, the guitar’s waist on your right thigh, the neck slightly raised (a left-handed player mirrors all of this).', 'שב זקוף, המותן של הגיטרה על הירך הימנית, הצוואר מורם מעט (נגן שמאלי — הכול בתמונת ראי).'),
        L('The picking forearm rests on the edge of the body; the hand hangs over the strings above the sound hole.', 'אמת היד הפורטת נחה על קצה הגוף; כף היד מעל המיתרים, מעל פתח התהודה.'),
        L('The pick lies between the pad of the thumb and the side of the index finger, 2–3 mm of its tip showing.', 'המפרט מונח בין כרית האגודל לצד האצבע המורה, ורק 2–3 מ״מ מקצהו בולטים.'),
        L('Fretting-hand thumb behind the neck, about opposite the middle finger; shoulders and wrist relaxed.', 'אגודל היד הלוחצת מאחורי הצוואר, בערך מול האמה; כתפיים ופרק יד רפויים.'),
      ],
    },
    {
      kind: 'tune',
      skill: 'tuning',
      title: L('Tune the guitar', 'כיוון הגיטרה'),
      text: L(
        'Press Start and play one open string at a time, beginning with string 6. Turn its tuning peg slowly until the meter is centred and green. The tuner names the note it hears; if a string is far out of tune it may show a different note — keep turning toward the string’s target note (E A D G B E, from 6 to 1).',
        `לחץ התחל ונגן מיתר פתוח אחד בכל פעם, החל ממיתר ${H('6')}. סובב את מפתח הכיוון שלו לאט עד שהמחוג במרכז והמד ירוק. הטיונר מציג את שם הצליל שהוא שומע; מיתר שרחוק מאוד מכיוונו עשוי להופיע בשם של צליל אחר — המשך לסובב לכיוון צליל היעד של המיתר (${H('E A D G B E')}, מ־${H('6')} עד ${H('1')}).`
      ),
    },
    {
      kind: 'arp',
      arp: 'open-strings',
      labels: 'note',
      title: L('The six strings', 'ששת המיתרים'),
      text: L(
        'In standard tuning the open strings are, from string 6 to string 1: E A D G B E (Mi La Re Sol Si Mi). The two E strings are the same note two octaves apart. Listen, then find them on the neck below.',
        `בכיוון הסטנדרטי המיתרים הפתוחים הם, ממיתר ${H('6')} עד מיתר ${H('1')}: ${H('E A D G B E')} (מי לה רה סול סי מי). שני מיתרי ה־${H('E')} הם אותו צליל בהפרש של שתי אוקטבות. הקשב, ואז מצא אותם על הצוואר למטה.`
      ),
    },
    {
      kind: 'quiz',
      id: 'strings',
      skill: 'strings',
      title: L('String numbers', 'מספרי המיתרים'),
      question: L('Which string is string 1?', 'איזה מיתר הוא מיתר 1?'),
      options: [
        L('The thinnest string, nearest the floor (high E)', `המיתר הדק ביותר, הקרוב לרצפה (${H('E')} גבוה)`),
        L('The thickest string, nearest your face (low E)', `המיתר העבה ביותר, הקרוב לפנים (${H('E')} נמוך)`),
        L('The middle string (G)', `המיתר האמצעי (${H('G')})`),
      ],
      answer: 0,
      why: L(
        'Strings are numbered from the thinnest: 1 is high E, 6 is low E.',
        `המיתרים ממוספרים מהדק: 1 הוא ${H('E')} גבוה, 6 הוא ${H('E')} נמוך.`
      ),
    },
    {
      kind: 'play',
      arp: 'open-strings',
      updown: true,
      skill: 'open-strings',
      title: L('Play them', 'נגן אותם'),
      text: L(
        'Press Listen, then play each open string once with a small downstroke: from string 6 to string 1 and back to 6. Let each note ring before the next. The teacher moves on when it hears the right string — say the note’s name as you play it.',
        `לחץ הקשב, ואז נגן כל מיתר פתוח פעם אחת בפריטה קטנה למטה: ממיתר ${H('6')} עד מיתר ${H('1')} ובחזרה עד ${H('6')}. תן לכל צליל לצלצל לפני הבא. המורה מתקדם כשהוא שומע את המיתר הנכון — אמור את שם הצליל בזמן שאתה מנגן.`
      ),
    },
  ],
  homework: [
    { id: 'open-strings-hw', kind: 'play', arp: 'open-strings', updown: true, skill: 'open-strings', text: L('Every day: tune, then the six strings down and up with the teacher listening.', 'כל יום: כיוון, ואז ששת המיתרים למטה ולמעלה כשהמורה מקשיב.') },
  ],
};

const lessonCleanNotes = {
  id: 'g0-clean-notes',
  level: 0,
  title: L('Notes on the neck: tone and semitone', 'הצלילים על הצוואר: טון וחצי טון'),
  objective: L(
    'Know the note names, find a semitone and a tone on the neck, and play clean notes and a first melody.',
    'להכיר את שמות הצלילים, למצוא חצי טון וטון על הצוואר, ולנגן צלילים נקיים ומנגינה ראשונה.'
  ),
  minutes: 15,
  skills: ['tone-semitone', 'clean-notes', 'finger-1234'],
  steps: [
    {
      kind: 'explain',
      title: L('Note names', 'שמות הצלילים'),
      diagram: 'note-steps',
      text: L(
        'Notes are named with seven letters: A\u00a0B\u00a0C\u00a0D\u00a0E\u00a0F\u00a0G. In Israel and much of Europe the same notes are also called by syllables — La, Si, Do, Re, Mi, Fa, Sol — as the picture below shows. After G the sequence starts again on A, one octave higher — the same note name at twice the frequency. The smallest step in Western music is the semitone (½); two semitones make a whole tone (1). The picture shows the step between each pair of neighbours: most are a tone, but E–F and B–C are only a semitone. Inside every tone lies one more note, named with an accidental: a sharp ♯ raises a note by a semitone, a flat ♭ lowers it by a semitone — so the note between F and G is F♯, also called G♭: two names for the same pitch. An octave therefore holds twelve different notes, each a semitone from the next.',
        `${H('A\u00a0B\u00a0C\u00a0D\u00a0E\u00a0F\u00a0G')} — אלה שבעת שמות הצלילים באותיות. בישראל ובחלק גדול מאירופה קוראים לאותם צלילים גם בשמות הברות — לה, סי, דו, רה, מי, פה, סול — כפי שמופיע בשרטוט למטה. אחרי ${H('G')} הרצף חוזר ל־${H('A')}, אוקטבה אחת גבוה יותר — אותו שם צליל, בתדר כפול. המרווח הקטן ביותר במוזיקה המערבית הוא חצי טון (½), ושני חצאי טון הם טון שלם (1). השרטוט מראה את המרווח בין כל שני צלילים סמוכים: רובם טון, אבל ${H('E–F')} ו־${H('B–C')} הם חצי טון בלבד. בתוך כל טון יש צליל נוסף, ושמו נקבע בעזרת סימן היתק: דיאז ${H('♯')} מגביה צליל בחצי טון, ובמול ${H('♭')} מנמיך צליל בחצי טון — לכן הצליל שבין ${H('F')} ל־${H('G')} הוא ${H('F♯')}, שנקרא גם ${H('G♭')}: שני שמות לאותו צליל. באוקטבה יש אפוא שנים־עשר צלילים שונים, וכל אחד מהם רחוק חצי טון מהבא אחריו.`
      ),
    },
    {
      kind: 'arp',
      arp: 'string1-chrom',
      labels: 'note',
      title: L('Semitone and tone', 'חצי טון וטון'),
      text: L(
        'On the guitar each fret raises a string’s pitch by one semitone; two frets make a whole tone. On string 1: from E (the open string) to F at fret 1 is a semitone; from F to G at fret 3 is a tone. The small number under each note is its fret. Press Hear: six notes rising by semitones — a chromatic scale.',
        `בגיטרה כל סריג מגביה את צליל המיתר בחצי טון, ושני סריגים הם טון שלם. במיתר 1: מ־${H('E')} של המיתר הפתוח ל־${H('F')} בסריג 1 — חצי טון; מ־${H('F')} ל־${H('G')} בסריג 3 — טון. המספר הקטן מתחת לכל צליל הוא מספר הסריג. לחץ שמע: שישה צלילים שעולים בחצאי טונים — סולם כרומטי.`
      ),
    },
    {
      kind: 'quiz',
      id: 'tone-semitone',
      skill: 'tone-semitone',
      title: L('Find G', `מצא את ${H('G')}`),
      question: L('F is at fret 1 on string 1. G is a tone above F — at which fret?', `${H('F')} נמצא בסריג 1 על מיתר 1. ${H('G')} נמצא טון מעל ${H('F')} — באיזה סריג?`),
      options: [L('Fret 2', 'סריג 2'), L('Fret 3', 'סריג 3'), L('Fret 4', 'סריג 4')],
      answer: 1,
      why: L(
        'A tone = two frets: 1 + 2 = fret 3. Fret 2 is F♯, a semitone above F.',
        `טון = שני סריגים: 1 + 2 = סריג 3. בסריג 2 נמצא ${H('F♯')}, חצי טון מעל ${H('F')}.`
      ),
    },
    {
      kind: 'quiz',
      id: 'b-c',
      title: L('B to C', `מ־${H('B')} ל־${H('C')}`),
      question: L('String 2 is B. How far is C?', `מיתר 2 הוא ${H('B')}. כמה רחוק ${H('C')}?`),
      options: [L('A semitone — fret 1', 'חצי טון — סריג 1'), L('A tone — fret 2', 'טון — סריג 2')],
      answer: 0,
      why: L(
        'B–C, like E–F, is a semitone with no note between, so C is at fret 1.',
        `${H('B–C')}, בדומה ל־${H('E–F')}, הוא חצי טון שאין בו צליל ביניים, ולכן ${H('C')} נמצא בסריג 1.`
      ),
    },
    {
      kind: 'checklist',
      title: L('A clean note', 'צליל נקי'),
      text: L('Press fret 1 on string 1 with your index finger and pick it. Check:', 'לחץ על סריג 1 במיתר 1 עם האצבע המורה ופרוט. בדוק:'),
      items: [
        L('The very tip of the finger presses, the finger curved.', 'קצה האצבע לוחץ, והאצבע מעוגלת.'),
        L('Just behind the fret wire, on the head’s side — not on the wire, not in the middle of the space.', 'ממש לפני פס המתכת של הסריג, בצד של הראש — לא על הפס ולא באמצע המרווח.'),
        L('If it buzzes, move closer to the fret wire before pressing harder.', 'אם יש זמזום, קרב את האצבע לפס המתכת לפני שאתה לוחץ חזק יותר.'),
        L('One finger per fret: index on fret 1, middle on 2, ring on 3, pinky on 4.', 'אצבע לכל סריג: מורה על סריג 1, אמה על 2, קמיצה על 3, זרת על 4.'),
      ],
    },
    {
      kind: 'play',
      arp: 'notes-E',
      labels: 'finger',
      title: L('Play E F G F E', `נגן ${H('E F G F E')}`),
      text: L(
        'E is the open string; F is at fret 1 with finger 1, a semitone above E; G is at fret 3 with finger 3, a tone above F. Keep finger 1 down on F while you add finger 3, then lift finger 3 to return to F.',
        `${H('E')} — המיתר הפתוח; ${H('F')} — סריג 1, אצבע 1, חצי טון מעל ${H('E')}; ${H('G')} — סריג 3, אצבע 3, טון מעל ${H('F')}. השאר את אצבע 1 על ${H('F')} כשאתה מוסיף את אצבע 3, ואז הרם את אצבע 3 כדי לחזור ל־${H('F')}.`
      ),
    },
    {
      kind: 'play',
      arp: 'notes-B',
      labels: 'finger',
      title: L('Same on string 2: B C D C B', `אותו דבר על מיתר 2: ${H('B C D C B')}`),
      text: L(
        'B is the open string; C is at fret 1, a semitone above B; D is at fret 3, a tone above C. Same fingers as on string 1.',
        `${H('B')} — המיתר הפתוח; ${H('C')} — סריג 1, חצי טון מעל ${H('B')}; ${H('D')} — סריג 3, טון מעל ${H('C')}. אותן אצבעות כמו במיתר 1.`
      ),
    },
    {
      kind: 'play',
      arp: 'ode',
      labels: 'finger',
      skill: 'clean-notes',
      title: L('Your first melody', 'המנגינה הראשונה שלך'),
      text: L(
        'The notes on these two strings are enough for the opening phrase of Beethoven’s “Ode to Joy”. Press Hear first, then play it while the teacher listens. A repeated note is picked again.',
        'הצלילים בשני המיתרים האלה מספיקים למשפט הפתיחה של "המנון לשמחה" של בטהובן. לחץ שמע, ואז נגן כשהמורה מקשיב. צליל שחוזר על עצמו נפרט מחדש.'
      ),
    },
    {
      kind: 'arp',
      arp: 'spider-1',
      labels: 'finger',
      title: L('Four semitones, four fingers', 'ארבעה חצאי טון, ארבע אצבעות'),
      text: L(
        'A chromatic warm-up for finger independence: frets 1-2-3-4 on string 1 with fingers 1-2-3-4, and back — F, F♯, G, G♯, a semitone apart. The fingers not playing stay close above the string.',
        `חימום כרומטי לעצמאות האצבעות: סריגים ${H('1-2-3-4')} במיתר 1 באצבעות ${H('1-2-3-4')}, ובחזרה — ${H('F, F♯, G, G♯')}, חצי טון זה מזה. האצבעות שאינן מנגנות נשארות קרוב מעל המיתר.`
      ),
    },
    {
      kind: 'play',
      arp: 'spider-1',
      labels: 'finger',
      skill: 'finger-1234',
      title: L('Play 1-2-3-4-3-2-1', `נגן ${H('1-2-3-4-3-2-1')}`),
      text: L('Slow and even. The pinky is the weak one — that is exactly why it is here.', 'לאט ובאופן אחיד. הזרת היא החלשה — ובדיוק בשביל זה היא כאן.'),
    },
  ],
  homework: [
    { id: 'ode-hw', kind: 'play', arp: 'ode', skill: 'clean-notes', text: L('“Ode to Joy” once a day with the teacher listening.', '"המנון לשמחה" פעם ביום כשהמורה מקשיב.') },
    { id: 'spider-hw', kind: 'play', arp: 'spider-1', skill: 'finger-1234', text: L('Fingers 1-2-3-4 and back, once a day.', `אצבעות ${H('1-2-3-4')} ובחזרה, פעם ביום.`) },
  ],
};

const lessonFirstChord = {
  id: 'g0-first-chord',
  level: 0,
  title: L('Your first chord: Em', `האקורד הראשון שלך: ${H('Em')}`),
  objective: L(
    'Play E minor with all six strings ringing and strum it in time.',
    `לנגן ${H('E')} מינור כשכל ששת המיתרים מצלצלים, ולפרוט אותו בזמן.`
  ),
  minutes: 12,
  skills: ['chord-Em', 'strum-down'],
  steps: [
    {
      kind: 'explain',
      title: L('A chord = notes together', 'אקורד = צלילים יחד'),
      shape: 'Em',
      text: L(
        'A chord is three or more notes sounding together. E minor is a triad of three notes: E, the root, which gives the chord its name; G, the minor 3rd, three semitones above E, which gives the chord its minor quality; and B, the perfect 5th, seven semitones above E. On the guitar it takes two fingers, both at fret 2: the middle finger (2) on string 5 and the ring finger (3) on string 4. All six strings are played; from low to high they sound E B E G B E.',
        `אקורד הוא שלושה צלילים או יותר שנשמעים יחד. ${H('E')} מינור הוא משולש של שלושה צלילים: ${H('E')} — היסוד, שנותן לאקורד את שמו; ${H('G')} — הטרצה הקטנה, שלושה חצאי טון מעל ${H('E')}, שמקנה לאקורד את אופי המינור; ו־${H('B')} — הקווינטה הזכה, שבעה חצאי טון מעל ${H('E')}. בגיטרה הוא דורש שתי אצבעות, שתיהן בסריג 2: האמה (אצבע 2) במיתר 5 והקמיצה (אצבע 3) במיתר 4. מנגנים את כל ששת המיתרים; מהנמוך לגבוה הם נשמעים ${H('E B E G B E')}.`
      ),
    },
    {
      kind: 'chord',
      chord: 'Em',
      title: L('Play Em', `נגן ${H('Em')}`),
      text: L(
        'First pick string by string, 6 to 1: every string should ring. A dead string usually means a finger is lying on it — stand the finger up on its tip. Then strum all six with one slow down stroke and press Listen.',
        'קודם פרוט מיתר אחרי מיתר, מ־6 עד 1: כל מיתר צריך לצלצל. מיתר מת אומר בדרך כלל שאצבע שוכבת עליו — העמד את האצבע על הקצה. אז פרוט את כל השישה בתנועה איטית אחת למטה ולחץ הקשב.'
      ),
    },
    {
      kind: 'quiz',
      id: 'em-strings',
      title: L('Which strings?', 'אילו מיתרים?'),
      question: L('Which strings do you strum for Em?', `אילו מיתרים פורטים ב־${H('Em')}?`),
      options: [L('All six', 'כל השישה'), L('Strings 5 to 1', 'מיתרים 5 עד 1'), L('Strings 4 to 1', 'מיתרים 4 עד 1')],
      answer: 0,
      why: L('Em starts on the open low E (string 6), its root — so all six ring.', `${H('Em')} מתחיל ב־${H('E')} הנמוך הפתוח (מיתר 6), היסוד שלו — לכן כל השישה מצלצלים.`),
    },
    {
      kind: 'explain',
      title: L('Strumming down', 'פריטה למטה'),
      text: L(
        'Strum from string 6 to string 1 in one even motion, mostly from the wrist, the pick loose enough to glide over the strings. Count out loud “1 2 3 4” and strum on every number.',
        'פורטים ממיתר 6 עד מיתר 1 בתנועה אחידה אחת, בעיקר מפרק היד, והמפרט רפוי מספיק כדי להחליק על המיתרים. ספור בקול "1 2 3 4" ופרוט על כל מספר.'
      ),
    },
    {
      kind: 'checklist',
      skill: 'strum-down',
      metronome: 60,
      title: L('With the metronome', 'עם המטרונום'),
      text: L(
        'Press Start below: the metronome clicks at 60. Strum Em on every click.',
        'לחץ הפעל כאן למטה: המטרונום מקיש ב־' + H('60') + '. פרוט ' + H('Em') + ' על כל נקישה.'
      ),
      items: [
        L('Four strums in a row land on the clicks.', 'ארבע פריטות ברצף נופלות על הנקישות.'),
        L('All strums sound equally loud.', 'כל הפריטות נשמעות באותה עוצמה.'),
        L('The shape stays pressed — no string dies along the way.', 'הצורה נשארת לחוצה — אף מיתר לא מת בדרך.'),
      ],
    },
    {
      kind: 'checklist',
      title: L('Lift and land', 'הרם והנח'),
      text: L(
        'Changing chords starts here: take both fingers off, then put them back as one shape and strum. Ten times, slowly.',
        'מעבר בין אקורדים מתחיל כאן: הרם את שתי האצבעות, החזר אותן כצורה אחת ופרוט. עשר פעמים, לאט.'
      ),
      items: [
        L('Both fingers land at the same moment.', 'שתי האצבעות נוחתות באותו רגע.'),
        L('Every string rings on the strum after landing.', 'כל המיתרים מצלצלים בפריטה אחרי הנחיתה.'),
      ],
    },
    {
      kind: 'explain',
      title: L('Next: D and A', `הבא: ${H('D')} ו־${H('A')}`),
      text: L(
        'You can hold a guitar, play clean notes and a full chord in time. The next lesson adds two chords, D and A, and switching between them — after that, the first songs.',
        `אתה כבר יודע להחזיק גיטרה, לנגן צלילים נקיים ואקורד מלא בזמן. השיעור הבא מוסיף שני אקורדים, ${H('D')} ו־${H('A')}, ומעבר ביניהם — ואחריו, השירים הראשונים.`
      ),
    },
  ],
  homework: [
    { id: 'em-hw', kind: 'self', text: L('Every day: build Em string by string until all six ring, then lift and land 10 times.', `כל יום: בנה ${H('Em')} מיתר אחרי מיתר עד שכל השישה מצלצלים, ואז הרם והנח 10 פעמים.`) },
    { id: 'strum-hw', kind: 'self', text: L('2 minutes: Em down strums on the click at 60.', `2 דקות: פריטות ${H('Em')} למטה על הנקישה ב־60.`) },
  ],
};

// ---------------------------------------------------------------------------
// LEVEL 1 (RSL Debut), written 2026-11-07. Method: JustinGuitar's beginner
// course order — D, A, then E; one-minute changes for each new pair; then
// strumming built on a hand that never stops (down on the numbers, up on
// "and"), quarter notes -> eighths -> the common pop pattern; then a first
// song from a chord chart and the 12-bar blues (I–IV–V in A) — the Debut
// grade's rhythm work in 4/4 with quarter and eighth strums. Text is our own.
// ---------------------------------------------------------------------------

const lessonChordE = {
  id: 'g1-chord-E',
  level: 1,
  title: L('E chord and three-chord changes', `האקורד ${H('E')} ומעבר בין שלושה`),
  objective: L(
    'Play E with all six strings ringing and change between A, D and E.',
    `לנגן ${H('E')} כשכל ששת המיתרים מצלצלים, ולעבור בין ${H('A')}, ${H('D')} ו־${H('E')}.`
  ),
  minutes: 20,
  skills: ['chord-E', 'changes-AE', 'changes-DE'],
  steps: [
    {
      kind: 'explain',
      title: L('Today’s lesson', 'השיעור של היום'),
      text: L(
        'One new chord, E — and with it you have A, D and E: the three main chords of the key of A. Hundreds of songs use only these three.',
        `אקורד חדש אחד, ${H('E')} — ואיתו יש לך ${H('A')}, ${H('D')} ו־${H('E')}: שלושת האקורדים העיקריים של סולם ${H('A')}. מאות שירים משתמשים רק בשלושה האלה.`
      ),
    },
    {
      kind: 'explain',
      title: L('E = Em plus one finger', `${H('E')} = ${H('Em')} ועוד אצבע אחת`),
      shape: 'E',
      text: L(
        'You already know Em: middle finger (2) on string 5, ring finger (3) on string 4, both at fret 2. Keep them and add the index finger (1) on string 3, fret 1. That finger turns G into G♯ — the minor 3rd becomes the major 3rd. E major = E (the root), G♯ (the major 3rd) and B (the 5th). All six strings are played.',
        `את ${H('Em')} אתה כבר מכיר: אמה (2) על מיתר 5, קמיצה (3) על מיתר 4, שתיהן בסריג 2. השאר אותן והוסף את האצבע המורה (1) על מיתר 3, סריג 1. האצבע הזו הופכת את ${H('G')} ל־${H('G♯')} — הטרצה הקטנה הופכת לטרצה גדולה. ${H('E')} מז׳ור = ${H('E')} (היסוד), ${H('G♯')} (הטרצה הגדולה) ו־${H('B')} (הקווינטה). מנגנים את כל ששת המיתרים.`
      ),
    },
    {
      kind: 'chord',
      chord: 'E',
      title: L('Play E', `נגן ${H('E')}`),
      text: L(
        'Pick string by string from 6 to 1 — every string rings. If string 2 or 1 is dead, the index finger is leaning on it: arch it and press with its very tip. Then strum and let the teacher listen.',
        'פרוט מיתר אחרי מיתר מ־6 עד 1 — כל מיתר מצלצל. אם מיתר 2 או 1 מת, האצבע המורה נשענת עליו: קשת אותה ולחץ עם הקצה ממש. אחר כך פרוט ותן למורה להקשיב.'
      ),
    },
    {
      kind: 'quiz',
      id: 'em-to-e',
      title: L('Minor to major', 'ממינור למז׳ור'),
      question: L('What makes E different from Em?', `מה מבדיל בין ${H('E')} ל־${H('Em')}?`),
      options: [
        L('The index finger on string 3, fret 1 — it raises the 3rd by a semitone', 'האצבע המורה על מיתר 3, סריג 1 — היא מעלה את הטרצה בחצי טון'),
        L('E is played on five strings only', `את ${H('E')} מנגנים רק על חמישה מיתרים`),
        L('The whole shape moves up one fret', 'כל הצורה זזה סריג אחד למעלה'),
      ],
      answer: 0,
      why: L(
        'Em has G, the minor 3rd. Pressing string 3 at fret 1 makes it G♯, the major 3rd — root and 5th stay the same. One semitone changes the whole colour of the chord.',
        `ב־${H('Em')} יש ${H('G')}, הטרצה הקטנה. לחיצה על מיתר 3 בסריג 1 הופכת אותו ל־${H('G♯')}, הטרצה הגדולה — היסוד והקווינטה נשארים. חצי טון אחד משנה את כל הצבע של האקורד.`
      ),
    },
    {
      kind: 'explain',
      title: L('Changing to E', `המעבר ל־${H('E')}`),
      text: L(
        'D to E: the index finger stays on string 3 — it just slides back from fret 2 to fret 1 while the other two fingers jump to strings 5 and 4. Keep it lightly touching the string: it is your guide finger. A to E: no finger stays, so move the shape as one — look at it in the air before you land, then press all three together.',
        `מ־${H('D')} ל־${H('E')}: האצבע המורה נשארת על מיתר 3 — היא רק מחליקה אחורה מסריג 2 לסריג 1, ושתי האצבעות האחרות קופצות למיתרים 5 ו־4. השאר אותה נוגעת קלות במיתר: היא אצבע המנחה שלך. מ־${H('A')} ל־${H('E')}: אף אצבע לא נשארת, אז הזז את הצורה כיחידה אחת — ראה אותה באוויר לפני הנחיתה, ולחץ את שלוש האצבעות יחד.`
      ),
    },
    {
      kind: 'changes',
      pair: ['A', 'E'],
      title: L('One-minute changes: A and E', `החלפות בדקה: ${H('A')} ו־${H('E')}`),
      text: L(
        'One strum on A, one on E, for 60 seconds. Clean first, fast later.',
        `פריטה אחת על ${H('A')}, אחת על ${H('E')}, במשך 60 שניות. קודם נקי, מהר אחר כך.`
      ),
    },
    {
      kind: 'changes',
      pair: ['D', 'E'],
      title: L('One-minute changes: D and E', `החלפות בדקה: ${H('D')} ו־${H('E')}`),
      text: L(
        'Now D and E. Remember the guide finger on string 3.',
        `עכשיו ${H('D')} ו־${H('E')}. זכור את אצבע המנחה על מיתר 3.`
      ),
    },
    {
      kind: 'explain',
      title: L('Why these three?', 'למה דווקא שלושה אלה?'),
      text: L(
        'In the key of A, A is the I chord — the tonic, home. D is the IV — the subdominant, a step away. E is the V — the dominant: it leans back towards home, so a song often ends E → A. Next lesson: strumming, so these chords become music.',
        `בסולם ${H('A')}, ${H('A')} הוא האקורד ${H('I')} — הטוניקה, הבית. ${H('D')} הוא ${H('IV')} — הסובדומיננטה, צעד החוצה. ${H('E')} הוא ${H('V')} — הדומיננטה: הוא נמשך בחזרה הביתה, ולכן שיר נגמר הרבה פעמים ב־${H('E → A')}. בשיעור הבא: פריטה, כדי שהאקורדים יהפכו למוזיקה.`
      ),
    },
  ],
  homework: [
    { id: 'ae-changes', kind: 'changes', pair: ['A', 'E'], min: 30, perDay: 1, text: L('One-minute changes A–E, once a day. Goal: 30.', `החלפות בדקה ${H('A–E')}, פעם ביום. יעד: 30.`) },
    { id: 'de-changes', kind: 'changes', pair: ['D', 'E'], min: 30, perDay: 1, text: L('One-minute changes D–E, once a day. Goal: 30.', `החלפות בדקה ${H('D–E')}, פעם ביום. יעד: 30.`) },
    { id: 'e-check', kind: 'self', text: L('Every day: build E string by string until all six ring.', `כל יום: בנה ${H('E')} מיתר אחרי מיתר עד שכל השישה מצלצלים.`) },
  ],
};

const lessonStrumming = {
  id: 'g1-strumming',
  level: 1,
  title: L('Strumming in time', 'פריטה בזמן'),
  objective: L(
    'Keep the strumming hand moving down and up in time, play the common strum pattern and change chords without stopping.',
    'להחזיק את יד הפריטה בתנועה למטה ולמעלה בזמן, לנגן את דפוס הפריטה הנפוץ ולהחליף אקורד בלי לעצור.'
  ),
  minutes: 20,
  skills: ['strum-down', 'strum-eighths', 'strum-pattern', 'strum-change'],
  steps: [
    {
      kind: 'explain',
      title: L('The hand that never stops', 'היד שלא עוצרת'),
      text: L(
        'Good rhythm comes from one habit: the strumming hand swings like a pendulum — down on every number (1 2 3 4), up on every “and” between them — all the time, whether it hits the strings or not. The hand keeps the time; the pattern only decides which swings touch the strings.',
        'קצב טוב בא מהרגל אחד: יד הפריטה מתנדנדת כמו מטוטלת — למטה על כל מספר (1 2 3 4), למעלה על כל "ו" ביניהם — כל הזמן, בין אם היא פוגעת במיתרים ובין אם לא. היד מחזיקה את הזמן; הדפוס רק קובע אילו תנועות נוגעות במיתרים.'
      ),
    },
    {
      kind: 'checklist',
      skill: 'strum-down',
      metronome: 70,
      title: L('Quarter notes: down on the beat', 'רבעים: למטה על הפעמה'),
      text: L('Hold A. Strum down on every click; let the hand come back up between clicks without touching the strings.', `החזק ${H('A')}. פרוט למטה על כל נקישה; תן ליד לחזור למעלה בין הנקישות בלי לגעת במיתרים.`),
      strum: { pattern: 'D-D-D-D-', chord: 'A' },
      items: [
        L('Every down strum lands on a click.', 'כל פריטה למטה נוחתת על נקישה.'),
        L('The hand moves the whole time — it doesn’t freeze between strums.', 'היד זזה כל הזמן — היא לא קופאת בין הפריטות.'),
      ],
    },
    {
      kind: 'checklist',
      skill: 'strum-eighths',
      metronome: 60,
      title: L('Eighth notes: down and up', 'שמיניות: למטה ולמעלה'),
      text: L(
        'Same swing, now the up stroke touches the strings too: down on the number, up on “and”. Count out loud “1 and 2 and 3 and 4 and”. The up stroke catches only the thinner strings — that is right.',
        'אותה תנועה, עכשיו גם התנועה למעלה נוגעת במיתרים: למטה על המספר, למעלה על "ו". ספור בקול "1 ו 2 ו 3 ו 4 ו". התנועה למעלה תופסת רק את המיתרים הדקים — זה נכון.'
      ),
      strum: { pattern: 'DUDUDUDU', chord: 'A' },
      items: [
        L('Eight even strums per bar, two per click.', 'שמונה פריטות שוות בתיבה, שתיים בכל נקישה.'),
        L('The down strums on the numbers sound a little stronger.', 'הפריטות למטה על המספרים חזקות מעט יותר.'),
      ],
    },
    {
      kind: 'checklist',
      skill: 'strum-pattern',
      metronome: 60,
      groove: 'rock',
      title: L('The common strum pattern', 'דפוס הפריטה הנפוץ'),
      text: L(
        'Down, down-up, up-down-up: 1, 2 &, & 4 &. The hand still swings eight times a bar — it just misses the strings on the “and” after 1 and on 3. Hear it first, then play along. This one pattern fits a huge number of pop and rock songs.',
        'למטה, למטה־למעלה, למעלה־למטה־למעלה: 1, 2 ו, ו 4 ו. היד עדיין מתנדנדת שמונה פעמים בתיבה — היא רק מחטיאה את המיתרים על ה"ו" שאחרי 1 ועל 3. קודם שמע, אחר כך נגן יחד. הדפוס האחד הזה מתאים למספר עצום של שירי פופ ורוק.'
      ),
      strum: { pattern: 'D-DU-UDU', chord: 'A' },
      items: [
        L('Four bars in a row without stopping.', 'ארבע תיבות ברצף בלי לעצור.'),
        L('On beat 3 the hand passes down over the strings without touching them.', 'בפעמה 3 היד עוברת למטה מעל המיתרים בלי לגעת בהם.'),
        L('It still feels like the click is in the right place.', 'עדיין מרגיש שהנקישה במקום הנכון.'),
      ],
    },
    {
      kind: 'explain',
      title: L('Changing without stopping', 'להחליף בלי לעצור'),
      text: L(
        'The secret of changing in time: the very last up strum of the bar (the “and” of 4) is played on open strings while the fingers are already moving to the next chord. Nobody hears it — but the time never breaks. Land the new chord on the next “1”.',
        'הסוד של החלפה בזמן: הפריטה האחרונה למעלה בתיבה (ה"ו" של 4) מנוגנת על מיתרים פתוחים בזמן שהאצבעות כבר זזות לאקורד הבא. אף אחד לא שומע את זה — אבל הזמן לא נשבר. נחת על האקורד החדש ב"1" הבא.'
      ),
    },
    {
      kind: 'checklist',
      skill: 'strum-change',
      metronome: 60,
      title: L('A, D, A, E — one bar each', `${H('A, D, A, E')} — תיבה לכל אחד`),
      text: L('The common pattern, one bar per chord, round and round. Hear it first.', 'הדפוס הנפוץ, תיבה לכל אקורד, שוב ושוב. קודם שמע.'),
      chart: { bars: ['A', 'D', 'A', 'E'], pattern: 'D-DU-UDU' },
      items: [
        L('The strumming hand never stops, even during the change.', 'יד הפריטה לא עוצרת אף פעם, גם בזמן ההחלפה.'),
        L('Each new chord rings on the “1”.', 'כל אקורד חדש מצלצל ב"1".'),
        L('Three times round without a break.', 'שלושה סיבובים בלי הפסקה.'),
      ],
    },
  ],
  homework: [
    { id: 'strum-hw', kind: 'self', text: L('3 minutes a day: the common pattern on A at 60, then on the A–D–A–E loop.', `3 דקות ביום: הדפוס הנפוץ על ${H('A')} ב־60, ואז על הלולאה ${H('A–D–A–E')}.`) },
    { id: 'strum-speed', kind: 'self', text: L('When it is easy at 60, move the metronome up by 5 — never more.', 'כשזה קל ב־60, העלה את המטרונום ב־5 — לא יותר.') },
  ],
};

const lessonFirstSong = {
  id: 'g1-first-song',
  level: 1,
  title: L('Your first song', 'השיר הראשון שלך'),
  objective: L(
    'Read a chord chart and play two songs with A, D and E: an 8-bar song and the 12-bar blues.',
    `לקרוא טבלת אקורדים ולנגן שני שירים עם ${H('A')}, ${H('D')} ו־${H('E')}: שיר של 8 תיבות והבלוז של 12 תיבות.`
  ),
  minutes: 25,
  skills: ['song-chart', 'song-12bar'],
  steps: [
    {
      kind: 'explain',
      title: L('Reading a chord chart', 'לקרוא טבלת אקורדים'),
      text: L(
        'A chord chart shows a song as boxes: each box is one bar — four beats — and the chord written in it is held for the whole bar. Read left to right, row by row, like text in English. This song is ours, written for this lesson: two lines of four bars.',
        'טבלת אקורדים מציגה שיר כקופסאות: כל קופסה היא תיבה אחת — ארבע פעמות — והאקורד שכתוב בה מוחזק לאורך כל התיבה. קוראים משמאל לימין, שורה אחרי שורה, כמו טקסט באנגלית. השיר הזה שלנו, נכתב לשיעור הזה: שתי שורות של ארבע תיבות.'
      ),
      chart: { bars: ['A', 'A', 'D', 'A', 'A', 'E', 'D', 'A'], bpm: 70 },
    },
    {
      kind: 'checklist',
      skill: 'song-chart',
      metronome: 70,
      title: L('Play the 8-bar song', 'נגן את השיר של 8 התיבות'),
      text: L('Down strums on every beat first. When it flows, use the common pattern at 60.', 'קודם פריטה למטה על כל פעמה. כשזה זורם, השתמש בדפוס הנפוץ ב־60.'),
      chart: { bars: ['A', 'A', 'D', 'A', 'A', 'E', 'D', 'A'] },
      items: [
        L('All eight bars without stopping.', 'כל שמונה התיבות בלי לעצור.'),
        L('Every change lands on the “1” of its bar.', 'כל החלפה נוחתת ב"1" של התיבה שלה.'),
        L('Twice through in a row.', 'פעמיים ברצף.'),
      ],
    },
    {
      kind: 'explain',
      title: L('The 12-bar blues', 'הבלוז של 12 תיבות'),
      text: L(
        'The most played song form there is — blues, rock ’n’ roll, a thousand hits. Twelve bars, three chords: four bars of A (I, home), two of D (IV), two of A, then E (V) – D (IV) – A (I), and the last bar is E: the dominant that pulls you back to the top. Hear it.',
        `תבנית השיר הכי מנוגנת שיש — בלוז, רוקנרול, אלף להיטים. שתים־עשרה תיבות, שלושה אקורדים: ארבע תיבות של ${H('A')} (${H('I')}, הבית), שתיים של ${H('D')} (${H('IV')}), שתיים של ${H('A')}, ואז ${H('E')} (${H('V')}) – ${H('D')} (${H('IV')}) – ${H('A')} (${H('I')}), והתיבה האחרונה היא ${H('E')}: הדומיננטה שמושכת אותך חזרה להתחלה. שמע.`
      ),
      chart: { bars: ['A', 'A', 'A', 'A', 'D', 'D', 'A', 'A', 'E', 'D', 'A', 'E'], bpm: 80 },
    },
    {
      kind: 'quiz',
      id: 'blues-bar9',
      title: L('Know the form', 'להכיר את התבנית'),
      question: L('In the 12-bar blues in A, which chord is in bar 9?', `בבלוז של 12 תיבות ב־${H('A')}, איזה אקורד בתיבה 9?`),
      options: [L('E — the V', `${H('E')} — ה־${H('V')}`), L('D — the IV', `${H('D')} — ה־${H('IV')}`), L('A — the I', `${H('A')} — ה־${H('I')}`)],
      answer: 0,
      why: L(
        'Bars 9–12 are V – IV – I – V: the tension (E), a step back (D), home (A), and E again to start the next round.',
        `תיבות 9–12 הן ${H('V – IV – I – V')}: המתח (${H('E')}), צעד אחורה (${H('D')}), הבית (${H('A')}), ושוב ${H('E')} כדי להתחיל סיבוב חדש.`
      ),
    },
    {
      kind: 'checklist',
      skill: 'song-12bar',
      metronome: 80,
      groove: 'blues',
      title: L('Play the blues with the drums', 'נגן את הבלוז עם התופים'),
      text: L(
        'Down strums on every beat, with the drums (or the click). Say the bar numbers in your head — after a few rounds the form plays itself.',
        'פריטה למטה על כל פעמה, עם התופים (או הנקישה). ספור את מספרי התיבות בראש — אחרי כמה סיבובים התבנית מתנגנת לבד.'
      ),
      chart: { bars: ['A', 'A', 'A', 'A', 'D', 'D', 'A', 'A', 'E', 'D', 'A', 'E'] },
      items: [
        L('Twelve bars without getting lost.', 'שתים־עשרה תיבות בלי ללכת לאיבוד.'),
        L('Two rounds in a row.', 'שני סיבובים ברצף.'),
        L('The changes to E and back are on time.', `ההחלפות ל־${H('E')} ובחזרה בזמן.`),
      ],
    },
    {
      kind: 'explain',
      title: L('Level 1 done', 'רמה 1 הושלמה'),
      text: L(
        'Three chords, strumming in time, a song from a chart and the blues — that is the Debut grade. Next level: the minor chords Am, Em and Dm, then G and C, and with them most of the songs you know.',
        `שלושה אקורדים, פריטה בזמן, שיר מטבלה והבלוז — זו רמת הפתיחה. ברמה הבאה: אקורדי המינור ${H('Am')}, ${H('Em')} ו־${H('Dm')}, אחר כך ${H('G')} ו־${H('C')}, ואיתם רוב השירים שאתה מכיר.`
      ),
    },
  ],
  homework: [
    { id: 'blues-hw', kind: 'self', text: L('Once a day: the 12-bar blues twice through with the drums.', 'פעם ביום: הבלוז של 12 תיבות פעמיים ברצף עם התופים.') },
    { id: 'song-hw', kind: 'self', text: L('Once a day: the 8-bar song with the common pattern.', 'פעם ביום: השיר של 8 התיבות עם הדפוס הנפוץ.') },
  ],
};

// ---------------------------------------------------------------------------
// LEVEL 2 (RSL Grade 1), written 2026-11-07. Method: JustinGuitar's next
// stage — the minor chords Am, Em, Dm (each the major's "sister": one finger
// moves the 3rd down a semitone), then G and C with the anchor-finger change
// C–Am, songs in G (I–V–vi–IV), then the first scale: A minor pentatonic
// position 1, one finger per fret, played up and down to the click, roots
// named, and a first improvisation over the 12-bar blues — the Grade 1
// syllabus's open chords + one scale. Text is our own.
// ---------------------------------------------------------------------------

const lessonMinorChords = {
  id: 'g2-minor-chords',
  level: 2,
  title: L('Am, Em and Dm', `${H('Am')}, ${H('Em')} ו־${H('Dm')}`),
  objective: L(
    'Play the three open minor chords and hear the difference between major and minor.',
    'לנגן את שלושת אקורדי המינור הפתוחים ולשמוע את ההבדל בין מז׳ור למינור.'
  ),
  minutes: 25,
  skills: ['chord-Am', 'chord-Em', 'chord-Dm', 'changes-EAm', 'changes-AmDm'],
  steps: [
    {
      kind: 'explain',
      title: L('Major and minor', 'מז׳ור ומינור'),
      text: L(
        'A major chord and its minor share the root and the 5th — only the 3rd changes, one semitone lower in minor. That single note turns bright into dark. You met it already: E → Em lifts one finger. Today: Am, a new look at Em, and Dm.',
        `אקורד מז׳ור והמינור שלו חולקים את היסוד ואת הקווינטה — רק הטרצה משתנה, חצי טון נמוכה יותר במינור. הצליל האחד הזה הופך בהיר לכהה. כבר פגשת את זה: ${H('E → Em')} מרים אצבע אחת. היום: ${H('Am')}, מבט חדש על ${H('Em')}, ו־${H('Dm')}.`
      ),
    },
    {
      kind: 'explain',
      title: L('Am = the E shape, one string over', `${H('Am')} = הצורה של ${H('E')}, מיתר אחד הלאה`),
      shape: 'Am',
      text: L(
        'Make an E, then move all three fingers one string towards the floor: middle (2) on string 4 fret 2, ring (3) on string 3 fret 2, index (1) on string 2 fret 1. Strum from string 5 — string 6 stays silent. A minor = A (the root), C (the minor 3rd), E (the 5th).',
        `עשה ${H('E')}, והזז את שלוש האצבעות מיתר אחד לכיוון הרצפה: אמה (2) על מיתר 4 סריג 2, קמיצה (3) על מיתר 3 סריג 2, מורה (1) על מיתר 2 סריג 1. פורטים ממיתר 5 — מיתר 6 שקט. ${H('A')} מינור = ${H('A')} (היסוד), ${H('C')} (הטרצה הקטנה), ${H('E')} (הקווינטה).`
      ),
    },
    {
      kind: 'chord',
      chord: 'Am',
      title: L('Play Am', `נגן ${H('Am')}`),
      text: L('String by string from 5 to 1, then strum. If string 1 is dead, the index finger is touching it — arch it.', 'מיתר אחרי מיתר מ־5 עד 1, ואז פריטה. אם מיתר 1 מת, האצבע המורה נוגעת בו — קשת אותה.'),
    },
    {
      kind: 'chord',
      chord: 'Em',
      title: L('Em again', `שוב ${H('Em')}`),
      text: L(
        'E minor = E (root), G (minor 3rd), B (5th) — the E chord without the index finger. Play it, all six strings.',
        `${H('E')} מינור = ${H('E')} (יסוד), ${H('G')} (טרצה קטנה), ${H('B')} (קווינטה) — אקורד ${H('E')} בלי האצבע המורה. נגן אותו, כל ששת המיתרים.`
      ),
    },
    {
      kind: 'explain',
      title: L('Dm = D with one finger lower', `${H('Dm')} = ${H('D')} עם אצבע אחת נמוכה יותר`),
      shape: 'Dm',
      text: L(
        'In D the middle finger holds F♯ on string 1, fret 2 — the major 3rd. Lower it one fret to F and you have D minor = D (root), F (minor 3rd), A (5th). Because the 1st fret is now on string 1, the fingering changes: middle (2) on string 3 fret 2, ring (3) on string 2 fret 3, index (1) on string 1 fret 1. Strum strings 4 to 1.',
        `ב־${H('D')} האמה מחזיקה ${H('F♯')} על מיתר 1, סריג 2 — הטרצה הגדולה. הורד אותה סריג אחד ל־${H('F')} וקיבלת ${H('D')} מינור = ${H('D')} (יסוד), ${H('F')} (טרצה קטנה), ${H('A')} (קווינטה). כיוון שסריג 1 נמצא עכשיו על מיתר 1, האצבוע משתנה: אמה (2) על מיתר 3 סריג 2, קמיצה (3) על מיתר 2 סריג 3, מורה (1) על מיתר 1 סריג 1. פורטים מיתרים 4 עד 1.`
      ),
    },
    {
      kind: 'chord',
      chord: 'Dm',
      title: L('Play Dm', `נגן ${H('Dm')}`),
      text: L('Four strings only: 4 to 1. Check each one rings.', 'ארבעה מיתרים בלבד: 4 עד 1. בדוק שכל אחד מצלצל.'),
    },
    {
      kind: 'quiz',
      id: 'major-minor',
      title: L('Hear the difference', 'לשמוע את ההבדל'),
      question: L('What is the only difference between D and Dm?', `מה ההבדל היחיד בין ${H('D')} ל־${H('Dm')}?`),
      options: [
        L('The 3rd: F♯ in D, F in Dm — one semitone', `הטרצה: ${H('F♯')} ב־${H('D')}, ${H('F')} ב־${H('Dm')} — חצי טון`),
        L('The root moves up a tone', 'היסוד עולה בטון'),
        L('Dm has one string more', `ל־${H('Dm')} יש מיתר אחד יותר`),
      ],
      answer: 0,
      why: L('Root (D) and 5th (A) stay; the 3rd drops a semitone. That is what “minor” means.', `היסוד (${H('D')}) והקווינטה (${H('A')}) נשארים; הטרצה יורדת בחצי טון. זה מה ש"מינור" אומר.`),
    },
    {
      kind: 'changes',
      pair: ['E', 'Am'],
      title: L('One-minute changes: E and Am', `החלפות בדקה: ${H('E')} ו־${H('Am')}`),
      text: L('The same shape on two string sets — keep the fingers together and move the whole hand one string.', 'אותה צורה על שתי קבוצות מיתרים — שמור את האצבעות יחד והזז את כל היד מיתר אחד.'),
    },
    {
      kind: 'changes',
      pair: ['Am', 'Dm'],
      title: L('One-minute changes: Am and Dm', `החלפות בדקה: ${H('Am')} ו־${H('Dm')}`),
      text: L('Look at both shapes in the air before you land.', 'ראה את שתי הצורות באוויר לפני הנחיתה.'),
    },
    {
      kind: 'checklist',
      metronome: 70,
      title: L('A minor progression', 'מהלך במינור'),
      text: L('Am, Dm, Am, E — one bar each, down strums, then the common pattern. E here is the V of A minor: it pulls back to Am.', `${H('Am, Dm, Am, E')} — תיבה לכל אחד, פריטות למטה, ואז הדפוס הנפוץ. ${H('E')} כאן הוא ה־${H('V')} של ${H('A')} מינור: הוא מושך חזרה ל־${H('Am')}.`),
      chart: { bars: ['Am', 'Dm', 'Am', 'E'] },
      items: [L('Three rounds without stopping.', 'שלושה סיבובים בלי לעצור.'), L('Each chord rings on its “1”.', 'כל אקורד מצלצל ב"1" שלו.')],
    },
  ],
  homework: [
    { id: 'eam-hw', kind: 'changes', pair: ['E', 'Am'], min: 30, perDay: 1, text: L('One-minute changes E–Am, once a day. Goal: 30.', `החלפות בדקה ${H('E–Am')}, פעם ביום. יעד: 30.`) },
    { id: 'amdm-hw', kind: 'changes', pair: ['Am', 'Dm'], min: 30, perDay: 1, text: L('One-minute changes Am–Dm, once a day. Goal: 30.', `החלפות בדקה ${H('Am–Dm')}, פעם ביום. יעד: 30.`) },
  ],
};

const lessonGC = {
  id: 'g2-G-C',
  level: 2,
  title: L('G and C', `${H('G')} ו־${H('C')}`),
  objective: L(
    'Play G and C, change C–Am with anchor fingers, and play a song in G.',
    `לנגן ${H('G')} ו־${H('C')}, להחליף ${H('C–Am')} עם אצבעות עוגן, ולנגן שיר ב־${H('G')}.`
  ),
  minutes: 25,
  skills: ['chord-G', 'chord-C', 'changes-GC', 'changes-CAm', 'song-G'],
  steps: [
    {
      kind: 'explain',
      title: L('The G chord', `האקורד ${H('G')}`),
      shape: 'G',
      text: L(
        'Middle finger (2) on string 6 fret 3, index (1) on string 5 fret 2, ring (3) on string 1 fret 3; strings 4, 3 and 2 open. All six strings. G major = G (root), B (major 3rd), D (5th) — the open strings give you D, G and B for free.',
        `אמה (2) על מיתר 6 סריג 3, מורה (1) על מיתר 5 סריג 2, קמיצה (3) על מיתר 1 סריג 3; מיתרים 4, 3 ו־2 פתוחים. כל ששת המיתרים. ${H('G')} מז׳ור = ${H('G')} (יסוד), ${H('B')} (טרצה גדולה), ${H('D')} (קווינטה) — המיתרים הפתוחים נותנים לך ${H('D')}, ${H('G')} ו־${H('B')} בחינם.`
      ),
    },
    {
      kind: 'chord',
      chord: 'G',
      title: L('Play G', `נגן ${H('G')}`),
      text: L('The open strings 4–2 must ring: keep the index and middle fingers on their tips, away from string 4.', 'המיתרים הפתוחים 4–2 חייבים לצלצל: החזק את המורה והאמה על הקצות, הרחק ממיתר 4.'),
    },
    {
      kind: 'explain',
      title: L('The C chord', `האקורד ${H('C')}`),
      shape: 'C',
      text: L(
        'A diagonal: ring (3) on string 5 fret 3, middle (2) on string 4 fret 2, index (1) on string 2 fret 1; strings 3 and 1 open. Strum from string 5. C major = C (root), E (major 3rd), G (5th).',
        `אלכסון: קמיצה (3) על מיתר 5 סריג 3, אמה (2) על מיתר 4 סריג 2, מורה (1) על מיתר 2 סריג 1; מיתרים 3 ו־1 פתוחים. פורטים ממיתר 5. ${H('C')} מז׳ור = ${H('C')} (יסוד), ${H('E')} (טרצה גדולה), ${H('G')} (קווינטה).`
      ),
    },
    {
      kind: 'chord',
      chord: 'C',
      title: L('Play C', `נגן ${H('C')}`),
      text: L('The open G string (3) is the one that dies most — arch the middle finger over it.', `מיתר ${H('G')} הפתוח (3) הוא זה שמת הכי הרבה — קשת את האמה מעליו.`),
    },
    {
      kind: 'explain',
      title: L('Anchor fingers: C to Am', `אצבעות עוגן: מ־${H('C')} ל־${H('Am')}`),
      text: L(
        'Look at C and Am: index on string 2 fret 1, middle on string 4 fret 2 — the same in both! Leave them pressed and move only the ring finger, from string 5 fret 3 to string 3 fret 2. Fingers that stay are “anchors”: the fastest change is the one where fewer fingers move.',
        `הסתכל על ${H('C')} ועל ${H('Am')}: מורה על מיתר 2 סריג 1, אמה על מיתר 4 סריג 2 — אותו דבר בשניהם! השאר אותן לחוצות והזז רק את הקמיצה, ממיתר 5 סריג 3 למיתר 3 סריג 2. אצבעות שנשארות הן "עוגנים": ההחלפה המהירה ביותר היא זו שבה פחות אצבעות זזות.`
      ),
    },
    {
      kind: 'changes',
      pair: ['C', 'Am'],
      title: L('One-minute changes: C and Am', `החלפות בדקה: ${H('C')} ו־${H('Am')}`),
      text: L('Only the ring finger moves. Goal for this pair: 40.', 'רק הקמיצה זזה. היעד לזוג הזה: 40.'),
    },
    {
      kind: 'changes',
      pair: ['G', 'C'],
      title: L('One-minute changes: G and C', `החלפות בדקה: ${H('G')} ו־${H('C')}`),
      text: L('No anchors here — move the shape as one, ring finger first.', 'כאן אין עוגנים — הזז את הצורה כיחידה, הקמיצה ראשונה.'),
    },
    {
      kind: 'checklist',
      skill: 'song-G',
      metronome: 70,
      groove: 'rock',
      title: L('A song in G', `שיר ב־${H('G')}`),
      text: L(
        'G – D – Em – C: in the key of G these are I (tonic), V (dominant), vi (the relative minor) and IV (subdominant) — the four chords behind countless pop songs. One bar each, the common pattern. Hear it first.',
        `${H('G – D – Em – C')}: בסולם ${H('G')} אלה ${H('I')} (טוניקה), ${H('V')} (דומיננטה), ${H('vi')} (המינור המקביל) ו־${H('IV')} (סובדומיננטה) — ארבעת האקורדים שמאחורי אינספור שירי פופ. תיבה לכל אחד, הדפוס הנפוץ. קודם שמע.`
      ),
      chart: { bars: ['G', 'D', 'Em', 'C'], pattern: 'D-DU-UDU' },
      items: [L('Four rounds without stopping.', 'ארבעה סיבובים בלי לעצור.'), L('The strumming hand keeps moving through every change.', 'יד הפריטה ממשיכה לזוז בכל החלפה.')],
    },
  ],
  homework: [
    { id: 'cam-hw', kind: 'changes', pair: ['C', 'Am'], min: 40, perDay: 1, text: L('One-minute changes C–Am, once a day. Goal: 40.', `החלפות בדקה ${H('C–Am')}, פעם ביום. יעד: 40.`) },
    { id: 'gc-hw', kind: 'changes', pair: ['G', 'C'], min: 30, perDay: 1, text: L('One-minute changes G–C, once a day. Goal: 30.', `החלפות בדקה ${H('G–C')}, פעם ביום. יעד: 30.`) },
    { id: 'songg-hw', kind: 'self', text: L('Once a day: G – D – Em – C, four rounds with the drums.', `פעם ביום: ${H('G – D – Em – C')}, ארבעה סיבובים עם התופים.`) },
  ],
};

const lessonMinorPent = {
  id: 'g2-minor-pent',
  level: 2,
  title: L('Your first scale: A minor pentatonic', `הסולם הראשון שלך: פנטטוני ${H('A')} מינור`),
  objective: L(
    'Play the A minor pentatonic box up and down, know where its roots are, and improvise over the blues.',
    `לנגן את התיבה של פנטטוני ${H('A')} מינור למעלה ולמטה, לדעת איפה היסודות שלה, ולאלתר על הבלוז.`
  ),
  minutes: 25,
  skills: ['penta-shape', 'penta-roots', 'penta-improv'],
  steps: [
    {
      kind: 'explain',
      title: L('Five notes for solos', 'חמישה צלילים לסולו'),
      text: L(
        'A scale is a set of notes that sound good together. The minor pentatonic has five: in A they are A (the root, 1), C (minor 3rd, ♭3), D (4th), E (5th) and G (minor 7th, ♭7). It is the scale behind most rock and blues solos — and it has no “wrong” note over a blues in A.',
        `סולם הוא קבוצת צלילים שנשמעים טוב יחד. לפנטטוני המינורי יש חמישה: ב־${H('A')} הם ${H('A')} (היסוד, ${H('1')}), ${H('C')} (טרצה קטנה, ${H('♭3')}), ${H('D')} (קוורטה, ${H('4')}), ${H('E')} (קווינטה, ${H('5')}) ו־${H('G')} (ספטימה קטנה, ${H('♭7')}). זה הסולם שמאחורי רוב סולואי הרוק והבלוז — ואין בו צליל "שגוי" על בלוז ב־${H('A')}.`
      ),
    },
    {
      kind: 'arp',
      arp: 'am-penta-1',
      labels: 'degree',
      title: L('The box at fret 5', 'התיבה בסריג 5'),
      text: L(
        'Two notes on each string, at frets 5 and 7 or 5 and 8. One finger per fret: index (1) plays fret 5, ring (3) fret 7, pinky (4) fret 8. Hear it, then look at the numbers on the neck: each note’s role in the scale.',
        'שני צלילים על כל מיתר, בסריגים 5 ו־7 או 5 ו־8. אצבע לכל סריג: מורה (1) מנגנת סריג 5, קמיצה (3) סריג 7, זרת (4) סריג 8. שמע, ואז הסתכל על המספרים על הצוואר: התפקיד של כל צליל בסולם.'
      ),
    },
    {
      kind: 'play',
      arp: 'am-penta-1',
      skill: 'penta-shape',
      title: L('Play it up', 'נגן אותו למעלה'),
      text: L(
        'From string 6 fret 5 to string 1 fret 8, one note at a time. The teacher lights the next note when it hears the right one — go slowly, let each note ring.',
        'ממיתר 6 סריג 5 עד מיתר 1 סריג 8, צליל אחד בכל פעם. המורה מדליק את הצליל הבא כשהוא שומע את הנכון — לאט, תן לכל צליל לצלצל.'
      ),
    },
    {
      kind: 'play',
      arp: 'am-penta-1',
      updown: true,
      title: L('Up and back down', 'למעלה ובחזרה למטה'),
      text: L('All the way up and back down to string 6 fret 5 — the root.', 'כל הדרך למעלה ובחזרה למטה עד מיתר 6 סריג 5 — היסוד.'),
    },
    {
      kind: 'quiz',
      id: 'penta-roots',
      skill: 'penta-roots',
      title: L('Where is home?', 'איפה הבית?'),
      question: L('Where are the A roots in this box?', `איפה היסודות ${H('A')} בתיבה הזו?`),
      options: [
        L('String 6 fret 5, string 4 fret 7, string 1 fret 5', 'מיתר 6 סריג 5, מיתר 4 סריג 7, מיתר 1 סריג 5'),
        L('Every note at fret 5', 'כל צליל בסריג 5'),
        L('Only string 6 fret 5', 'רק מיתר 6 סריג 5'),
      ],
      answer: 0,
      why: L(
        'Three A’s in the box, an octave apart: string 6 fret 5, string 4 fret 7, string 1 fret 5. A solo sounds finished when it lands on one of them.',
        `שלושה ${H('A')} בתיבה, אוקטבה זה מזה: מיתר 6 סריג 5, מיתר 4 סריג 7, מיתר 1 סריג 5. סולו נשמע גמור כשהוא נוחת על אחד מהם.`
      ),
    },
    {
      kind: 'checklist',
      metronome: 60,
      title: L('With the click', 'עם הנקישה'),
      text: L('Up and down, one note on every click, alternate picking (down, up, down, up). When it is clean, two notes per click.', 'למעלה ולמטה, צליל אחד על כל נקישה, פריטה מתחלפת (למטה, למעלה, למטה, למעלה). כשזה נקי, שני צלילים לכל נקישה.'),
      items: [L('Every note lands on a click.', 'כל צליל נוחת על נקישה.'), L('Alternate picking all the way.', 'פריטה מתחלפת לאורך כל הדרך.'), L('Up and down twice without a mistake.', 'למעלה ולמטה פעמיים בלי טעות.')],
    },
    {
      kind: 'checklist',
      skill: 'penta-improv',
      metronome: 80,
      groove: 'blues',
      title: L('Your first improvisation', 'האלתור הראשון שלך'),
      text: L(
        'Start the drums and play any notes of the box, in any order, over the 12-bar blues in A in your head. Short phrases, leave space between them, end phrases on an A. There are no wrong notes here — only choices.',
        `הפעל את התופים ונגן כל צלילים מהתיבה, בכל סדר, על הבלוז של 12 תיבות ב־${H('A')} שבראש שלך. משפטים קצרים, השאר רווח ביניהם, סיים משפטים על ${H('A')}. אין כאן צלילים שגויים — רק בחירות.`
      ),
      chart: { bars: ['A', 'A', 'A', 'A', 'D', 'D', 'A', 'A', 'E', 'D', 'A', 'E'] },
      items: [L('Two minutes without stopping.', 'שתי דקות בלי לעצור.'), L('Phrases with silence between them.', 'משפטים עם שקט ביניהם.'), L('Most phrases end on an A.', `רוב המשפטים נגמרים על ${H('A')}.`)],
    },
  ],
  homework: [
    { id: 'penta-hw', kind: 'play', arp: 'am-penta-1', updown: true, skill: 'penta-shape', text: L('The box up and down once a day with the teacher listening.', 'התיבה למעלה ולמטה פעם ביום כשהמורה מקשיב.') },
    { id: 'improv-hw', kind: 'self', text: L('3 minutes a day: free improvisation over the blues drums.', '3 דקות ביום: אלתור חופשי על תופי הבלוז.') },
  ],
};

// Level 3 begins with F (JustinGuitar's order: Fmaj7 first, then the small
// F with a two-string mini barre, the full barre comes later). The small F
// = Fmaj7 with the index laid flat over strings 1 and 2.
const lessonSmallF = {
  id: 'g3-small-F',
  level: 3,
  title: L('On the way to F', `בדרך ל־${H('F')}`),
  objective: L(
    'Play Fmaj7 and the small F (your first barre), change C–F at 30 a minute, and play C – Am – F – G.',
    `לנגן ${H('Fmaj7')} ואת ${H('F')} הקטן (הברה הראשון שלך), להחליף ${H('C–F')} ב־30 בדקה, ולנגן ${H('C – Am – F – G')}.`
  ),
  minutes: 25,
  skills: ['chord-Fmaj7', 'fmaj7-tones', 'chord-F', 'changes-CF', 'song-CAmFG'],
  steps: [
    {
      kind: 'explain',
      title: L('Why F is different', `למה ${H('F')} שונה`),
      shape: 'Fmaj7',
      text: L(
        'F is the first chord where one finger presses two strings at once — a barre. We get there in two steps: first Fmaj7 (no barre), then the small F (a barre over two strings). Fmaj7: ring (3) on string 4 fret 3, middle (2) on string 3 fret 2, index (1) on string 2 fret 1, string 1 open. Strum strings 4 to 1 only.',
        `${H('F')} הוא האקורד הראשון שבו אצבע אחת לוחצת שני מיתרים בבת אחת — ברה. נגיע לשם בשני צעדים: קודם ${H('Fmaj7')} (בלי ברה), ואז ${H('F')} הקטן (ברה על שני מיתרים). ${H('Fmaj7')}: קמיצה (3) על מיתר 4 סריג 3, אמה (2) על מיתר 3 סריג 2, מורה (1) על מיתר 2 סריג 1, מיתר 1 פתוח. פורטים רק את מיתרים 4 עד 1.`
      ),
    },
    {
      kind: 'chord',
      chord: 'Fmaj7',
      title: L('Play Fmaj7', `נגן ${H('Fmaj7')}`),
      text: L('Four strings only — start the strum on string 4. The open string 1 must ring.', 'ארבעה מיתרים בלבד — התחל את הפריטה ממיתר 4. מיתר 1 הפתוח חייב לצלצל.'),
    },
    {
      kind: 'explain',
      title: L('From C to Fmaj7', `מ־${H('C')} ל־${H('Fmaj7')}`),
      shape: 'C',
      text: L(
        'Play C, then look: the index stays on string 2 fret 1 (an anchor). The ring and middle fingers keep their shape and both move one string thinner — ring from string 5 to 4 (fret 3), middle from string 4 to 3 (fret 2). The same hand shape, one string lower.',
        `נגן ${H('C')} והסתכל: המורה נשארת על מיתר 2 סריג 1 (עוגן). הקמיצה והאמה שומרות על הצורה ושתיהן זזות מיתר אחד דק יותר — הקמיצה ממיתר 5 ל־4 (סריג 3), האמה ממיתר 4 ל־3 (סריג 2). אותה צורת יד, מיתר אחד למטה.`
      ),
    },
    {
      kind: 'checklist',
      metronome: 60,
      title: L('C and Fmaj7 with the click', `${H('C')} ו־${H('Fmaj7')} עם הנקישה`),
      text: L('Four down strums on C, four on Fmaj7, round and round. The index never leaves its string.', `ארבע פריטות למטה על ${H('C')}, ארבע על ${H('Fmaj7')}, שוב ושוב. המורה לא עוזבת את המיתר שלה.`),
      items: [L('Eight rounds without stopping.', 'שמונה סיבובים בלי לעצור.'), L('Fmaj7 strummed from string 4, not 6.', `${H('Fmaj7')} נפרט ממיתר 4, לא ממיתר 6.`)],
    },
    {
      kind: 'quiz',
      id: 'fmaj7-tones',
      skill: 'fmaj7-tones',
      title: L('What the open string adds', 'מה המיתר הפתוח מוסיף'),
      question: L('Fmaj7 = F, A, C and the open E on string 1. What is that E in the chord?', `${H('Fmaj7')} = ${H('F')}, ${H('A')}, ${H('C')} וה־${H('E')} הפתוח במיתר 1. מה ה־${H('E')} הזה באקורד?`),
      options: [L('The major 7th', 'הספטימה הגדולה'), L('The root', 'היסוד'), L('The 5th', 'הקווינטה')],
      answer: 0,
      why: L(
        'F (root), A (major 3rd), C (5th) make F major; E, a semitone under the next F, is the major 7th — the soft, dreamy colour of “maj7”. Press string 1 at fret 1 and the E becomes F: the 7th is gone and you have plain F major.',
        `${H('F')} (יסוד), ${H('A')} (טרצה גדולה), ${H('C')} (קווינטה) יוצרים ${H('F')} מז׳ור; ${H('E')}, חצי טון מתחת ל־${H('F')} הבא, הוא הספטימה הגדולה — הצבע הרך והחולמני של ${H('maj7')}. לחץ את מיתר 1 בסריג 1 וה־${H('E')} הופך ל־${H('F')}: הספטימה נעלמת ויש לך ${H('F')} מז׳ור פשוט.`
      ),
    },
    {
      kind: 'explain',
      title: L('The small F: your first barre', `${H('F')} הקטן: הברה הראשון שלך`),
      shape: 'F',
      text: L(
        'Keep Fmaj7 and lay the index flat so it presses strings 2 AND 1 at fret 1. That is a barre. Now the chord is F (root), A (3rd), C (5th) and F again an octave up. Use the side of the index nearer the thumb, close to the fret wire; the thumb goes lower behind the neck. Squeeze lightly — position beats force.',
        `השאר את ${H('Fmaj7')} והשכב את המורה כך שתלחץ את מיתר 2 וגם את מיתר 1 בסריג 1. זה ברה. עכשיו האקורד הוא ${H('F')} (יסוד), ${H('A')} (טרצה), ${H('C')} (קווינטה) ושוב ${H('F')} אוקטבה מעל. השתמש בצד של המורה הקרוב לאגודל, צמוד לסריג; האגודל יורד נמוך יותר מאחורי הצוואר. לחץ קלות — מיקום חשוב יותר מכוח.`
      ),
    },
    {
      kind: 'checklist',
      title: L('Make every string ring', 'כל מיתר מצלצל'),
      text: L('Pick the four strings one at a time, 4 to 1. A string that buzzes or dies tells you what to fix.', 'פרוט את ארבעת המיתרים אחד אחד, מ־4 עד 1. מיתר שמזמזם או מת אומר לך מה לתקן.'),
      items: [
        L('Strings 1 and 2 both ring under the index (roll it slightly toward the thumb if one dies).', 'מיתרים 1 ו־2 מצלצלים שניהם מתחת למורה (גלגל אותה מעט לכיוון האגודל אם אחד מת).'),
        L('String 3 rings: the middle finger stands on its tip.', 'מיתר 3 מצלצל: האמה עומדת על הקצה.'),
        L('No pain: if it hurts, press less and move closer to the fret.', 'בלי כאב: אם כואב, לחץ פחות והתקרב לסריג.'),
      ],
    },
    {
      kind: 'chord',
      chord: 'F',
      title: L('Play the small F', `נגן את ${H('F')} הקטן`),
      text: L('Strings 4 to 1. If the teacher hears Fmaj7, string 1 is not pressed yet.', `מיתרים 4 עד 1. אם המורה שומע ${H('Fmaj7')}, מיתר 1 עוד לא לחוץ.`),
    },
    {
      kind: 'changes',
      pair: ['C', 'F'],
      title: L('One-minute changes: C and F', `החלפות בדקה: ${H('C')} ו־${H('F')}`),
      text: L('The index stays on string 2; it only flattens for F. Goal: 30.', `המורה נשארת על מיתר 2; ב־${H('F')} היא רק משתטחת. היעד: 30.`),
    },
    {
      kind: 'checklist',
      skill: 'song-CAmFG',
      metronome: 70,
      groove: 'rock',
      title: L('A song in C', `שיר ב־${H('C')}`),
      text: L(
        'C – Am – F – G: in the key of C these are I (tonic), vi (the relative minor), IV (subdominant) and V (dominant) — the “50s progression”. One bar each, the common pattern. Hear it first. Notice C, Am and F all keep the index on string 2 fret 1.',
        `${H('C – Am – F – G')}: בסולם ${H('C')} אלה ${H('I')} (טוניקה), ${H('vi')} (המינור המקביל), ${H('IV')} (סובדומיננטה) ו־${H('V')} (דומיננטה) — "מהלך שנות ה־50". תיבה לכל אחד, הדפוס הנפוץ. קודם שמע. שים לב: ב־${H('C')}, ${H('Am')} ו־${H('F')} המורה נשארת על מיתר 2 סריג 1.`
      ),
      chart: { bars: ['C', 'Am', 'F', 'G'], pattern: 'D-DU-UDU' },
      items: [L('Four rounds without stopping.', 'ארבעה סיבובים בלי לעצור.'), L('F rings on all four strings inside the song.', `${H('F')} מצלצל בכל ארבעת המיתרים גם בתוך השיר.`)],
    },
  ],
  homework: [
    { id: 'cf-hw', kind: 'changes', pair: ['C', 'F'], min: 30, perDay: 1, text: L('One-minute changes C–F, once a day. Goal: 30.', `החלפות בדקה ${H('C–F')}, פעם ביום. יעד: 30.`) },
    { id: 'camfg-hw', kind: 'self', text: L('Once a day: C – Am – F – G, four rounds with the drums.', `פעם ביום: ${H('C – Am – F – G')}, ארבעה סיבובים עם התופים.`) },
  ],
};

// ---------------------------------------------------------------------------
// LEVEL 3 continued (RSL Grade 2), written 2026-11-20. Method: JustinGuitar's
// order from the small F to the full barre — the open dominant 7th chords
// (A7, D7, E7) and the 12-bar blues in 7ths; power chords (root + 5th) with
// the natural notes on strings 6 and 5 (the map every movable shape needs),
// palm muting and the blues shuffle (root–5th / root–6th); then the E-shape
// barre (learned at fret 5 first, where the strings are softer, then down to
// F), its minor form, and the A-shape barre with its minor (Bm) in the
// I–V–vi–IV song. Text is our own.
// ---------------------------------------------------------------------------

const lessonSevenths = {
  id: 'g3-sevenths',
  level: 3,
  title: L('Seventh chords and the blues', 'אקורדי ספטימה והבלוז'),
  objective: L(
    'Play A7, D7 and E7, know what the ♭7 adds, change A7–D7 at 30 a minute and play the 12-bar blues in 7ths.',
    `לנגן ${H('A7')}, ${H('D7')} ו־${H('E7')}, לדעת מה ה־${H('♭7')} מוסיף, להחליף ${H('A7–D7')} ב־30 בדקה ולנגן את הבלוז של 12 תיבות בספטימות.`
  ),
  minutes: 25,
  skills: ['chord-A7', 'chord-D7', 'chord-E7', 'dom7-tones', 'changes-A7D7', 'song-blues7'],
  steps: [
    {
      kind: 'explain',
      title: L('One note more', 'צליל אחד נוסף'),
      shape: 'A7',
      text: L(
        'A dominant 7th chord is a major chord plus one note: the minor 7th (♭7), a whole tone below the next root. A7 = A (root), C♯ (3rd), E (5th) and G (♭7). That G makes the chord restless — it wants to move on. It is the sound of the blues. The shape: index on string 4 fret 2, middle on string 2 fret 2; strings 5, 3 and 1 open, string 6 not played. The open G string is the ♭7.',
        `אקורד ספטימה דומיננטי הוא אקורד מז׳ור ועוד צליל אחד: הספטימה הקטנה (${H('♭7')}), טון שלם מתחת ליסוד הבא. ${H('A7')} = ${H('A')} (יסוד), ${H('C♯')} (טרצה), ${H('E')} (קווינטה) ו־${H('G')} (${H('♭7')}). ה־${H('G')} הזה הופך את האקורד לחסר מנוחה — הוא רוצה להמשיך. זה הצליל של הבלוז. הצורה: מורה על מיתר 4 סריג 2, אמה על מיתר 2 סריג 2; מיתרים 5, 3 ו־1 פתוחים, מיתר 6 לא מנוגן. מיתר ${H('G')} הפתוח הוא ה־${H('♭7')}.`
      ),
    },
    {
      kind: 'chord',
      chord: 'A7',
      title: L('Play A7', `נגן ${H('A7')}`),
      text: L('Strum from string 5. The open G and E strings must ring between your fingers.', `פרוט ממיתר 5. מיתרי ${H('G')} ו־${H('E')} הפתוחים חייבים לצלצל בין האצבעות.`),
    },
    {
      kind: 'explain',
      title: L('D7', `${H('D7')}`),
      shape: 'D7',
      text: L(
        'D7 = D (root), F♯ (3rd), A (5th) and C (♭7). Compare with D: the triangle turns over. Middle on string 3 fret 2 (A), index on string 2 fret 1 (C — the ♭7), ring on string 1 fret 2 (F♯). Strum strings 4 to 1.',
        `${H('D7')} = ${H('D')} (יסוד), ${H('F♯')} (טרצה), ${H('A')} (קווינטה) ו־${H('C')} (${H('♭7')}). השווה ל־${H('D')}: המשולש מתהפך. אמה על מיתר 3 סריג 2 (${H('A')}), מורה על מיתר 2 סריג 1 (${H('C')} — ה־${H('♭7')}), קמיצה על מיתר 1 סריג 2 (${H('F♯')}). פורטים מיתרים 4 עד 1.`
      ),
    },
    {
      kind: 'chord',
      chord: 'D7',
      title: L('Play D7', `נגן ${H('D7')}`),
      text: L('Four strings only. The index on fret 1 must not touch string 1.', 'ארבעה מיתרים בלבד. המורה בסריג 1 לא נוגעת במיתר 1.'),
    },
    {
      kind: 'explain',
      title: L('E7: lift one finger', `${H('E7')}: מרימים אצבע אחת`),
      shape: 'E7',
      text: L(
        'Play E, then lift the ring finger off string 4: the open D that rings now is the ♭7. E7 = E (root), G♯ (3rd), B (5th) and D (♭7). Middle on string 5 fret 2, index on string 3 fret 1, the rest open.',
        `נגן ${H('E')} והרם את הקמיצה ממיתר 4: ה־${H('D')} הפתוח שמצלצל עכשיו הוא ה־${H('♭7')}. ${H('E7')} = ${H('E')} (יסוד), ${H('G♯')} (טרצה), ${H('B')} (קווינטה) ו־${H('D')} (${H('♭7')}). אמה על מיתר 5 סריג 2, מורה על מיתר 3 סריג 1, השאר פתוחים.`
      ),
    },
    {
      kind: 'chord',
      chord: 'E7',
      title: L('Play E7', `נגן ${H('E7')}`),
      text: L('All six strings. If the teacher hears E, string 4 is still pressed.', `כל ששת המיתרים. אם המורה שומע ${H('E')}, מיתר 4 עדיין לחוץ.`),
    },
    {
      kind: 'quiz',
      id: 'dom7-tones',
      skill: 'dom7-tones',
      title: L('Which 7th?', 'איזו ספטימה?'),
      question: L('In E7, the open D string is the chord’s…', `ב־${H('E7')}, מיתר ${H('D')} הפתוח הוא באקורד…`),
      options: [L('♭7 — the minor 7th', `${H('♭7')} — הספטימה הקטנה`), L('Major 7th', 'הספטימה הגדולה'), L('Root', 'היסוד')],
      answer: 0,
      why: L(
        'D is a whole tone below the next E — the minor 7th. In Fmaj7 (the last lesson) the 7th was a semitone below the root — the major 7th, soft and dreamy. The ♭7 is the restless, bluesy one.',
        `${H('D')} נמצא טון שלם מתחת ל־${H('E')} הבא — הספטימה הקטנה. ב־${H('Fmaj7')} (השיעור הקודם) הספטימה הייתה חצי טון מתחת ליסוד — הספטימה הגדולה, רכה וחולמנית. ה־${H('♭7')} היא חסרת המנוחה, הבלוזית.`
      ),
    },
    {
      kind: 'changes',
      pair: ['A7', 'D7'],
      title: L('One-minute changes: A7 and D7', `החלפות בדקה: ${H('A7')} ו־${H('D7')}`),
      text: L('The blues’ first change, I7 to IV7. Goal: 30.', `ההחלפה הראשונה של הבלוז, ${H('I7')} ל־${H('IV7')}. היעד: 30.`),
    },
    {
      kind: 'explain',
      title: L('The blues in 7ths', 'הבלוז בספטימות'),
      text: L(
        'In the blues every chord is a dominant 7th: A7 (I7), D7 (IV7), E7 (V7) — the same 12 bars you know, a much bluesier sound. And E7 → A7 is the strongest pull there is: E7’s G♯ (its 3rd) rises a semitone to A, its D (the ♭7) falls a semitone to C♯ (A’s 3rd). Hear it.',
        `בבלוז כל אקורד הוא ספטימה דומיננטית: ${H('A7')} (${H('I7')}), ${H('D7')} (${H('IV7')}), ${H('E7')} (${H('V7')}) — אותן 12 תיבות שאתה מכיר, בצליל הרבה יותר בלוזי. ו־${H('E7')} ← ${H('A7')} הוא המשיכה החזקה ביותר שיש: ה־${H('G♯')} של ${H('E7')} (הטרצה שלו) עולה חצי טון ל־${H('A')}, וה־${H('D')} שלו (ה־${H('♭7')}) יורד חצי טון ל־${H('C♯')} (הטרצה של ${H('A')}). שמע.`
      ),
      chart: { bars: ['A7', 'A7', 'A7', 'A7', 'D7', 'D7', 'A7', 'A7', 'E7', 'D7', 'A7', 'E7'], bpm: 80 },
    },
    {
      kind: 'checklist',
      skill: 'song-blues7',
      metronome: 80,
      groove: 'blues',
      title: L('Play the blues in 7ths', 'נגן את הבלוז בספטימות'),
      text: L('The common pattern, with the drums. Count the bars in your head.', 'הדפוס הנפוץ, עם התופים. ספור את התיבות בראש.'),
      chart: { bars: ['A7', 'A7', 'A7', 'A7', 'D7', 'D7', 'A7', 'A7', 'E7', 'D7', 'A7', 'E7'], pattern: 'D-DU-UDU' },
      items: [
        L('Twelve bars without getting lost.', 'שתים־עשרה תיבות בלי ללכת לאיבוד.'),
        L('Two rounds in a row.', 'שני סיבובים ברצף.'),
        L('Every 7th rings: the open G in A7, the open D in E7.', `כל ספטימה מצלצלת: ה־${H('G')} הפתוח ב־${H('A7')}, ה־${H('D')} הפתוח ב־${H('E7')}.`),
      ],
    },
  ],
  homework: [
    { id: 'a7d7-hw', kind: 'changes', pair: ['A7', 'D7'], min: 30, perDay: 1, text: L('One-minute changes A7–D7, once a day. Goal: 30.', `החלפות בדקה ${H('A7–D7')}, פעם ביום. יעד: 30.`) },
    { id: 'blues7-hw', kind: 'self', text: L('Once a day: the blues in 7ths, twice through with the drums.', 'פעם ביום: הבלוז בספטימות, פעמיים ברצף עם התופים.') },
  ],
};

const lessonPower = {
  id: 'g3-power-chords',
  level: 3,
  title: L('Power chords and the shuffle', 'אקורדי פאוור והשאפל'),
  objective: L(
    'Play movable power chords, name them from the notes on strings 6 and 5, palm-mute a rock riff and play the blues shuffle.',
    `לנגן אקורדי פאוור נעים, לתת להם שם לפי הצלילים במיתרים 6 ו־5, לנגן ריף רוק בהשתקת כף יד ולנגן את שאפל הבלוז.`
  ),
  minutes: 30,
  skills: ['chord-G5', 'notes-string6', 'notes-string5', 'power-names', 'palm-mute', 'blues-shuffle'],
  steps: [
    {
      kind: 'explain',
      title: L('Root and 5th, nothing else', 'יסוד וקווינטה, ותו לא'),
      shape: 'E5',
      text: L(
        'A power chord is just the root and the 5th, often with the root again an octave up. There is no 3rd, so it is neither major nor minor — it fits both, and stays clear under distortion. It is written with a 5: E5 = E (root), B (5th), E (octave). Open E5: string 6 open, index on string 5 fret 2, middle on string 4 fret 2. Strum only those three strings.',
        `אקורד פאוור הוא רק היסוד והקווינטה, ולעיתים שוב היסוד אוקטבה מעל. אין בו טרצה, ולכן הוא לא מז׳ור ולא מינור — מתאים לשניהם, ונשאר צלול גם עם דיסטורשן. כותבים אותו עם 5: ${H('E5')} = ${H('E')} (יסוד), ${H('B')} (קווינטה), ${H('E')} (אוקטבה). ${H('E5')} פתוח: מיתר 6 פתוח, מורה על מיתר 5 סריג 2, אמה על מיתר 4 סריג 2. פורטים רק את שלושת המיתרים האלה.`
      ),
    },
    {
      kind: 'explain',
      title: L('A shape you can move', 'צורה שאפשר להזיז'),
      shape: 'G5',
      text: L(
        'Now with no open string: index on string 6 fret 3 (G, the root), ring on string 5 fret 5 (D, the 5th), pinky on string 4 fret 5 (G, the octave). The undersides of the fingers lightly touch strings 3–1 so they stay silent. That is G5 — and the same hand shape works on every fret.',
        `עכשיו בלי מיתר פתוח: מורה על מיתר 6 סריג 3 (${H('G')}, היסוד), קמיצה על מיתר 5 סריג 5 (${H('D')}, הקווינטה), זרת על מיתר 4 סריג 5 (${H('G')}, האוקטבה). צד האצבעות נוגע קלות במיתרים 3–1 כדי שישתקו. זה ${H('G5')} — ואותה צורת יד עובדת בכל סריג.`
      ),
    },
    {
      kind: 'chord',
      chord: 'G5',
      title: L('Play G5', `נגן ${H('G5')}`),
      text: L('Three strings, a short firm strum. Only these three should sound.', 'שלושה מיתרים, פריטה קצרה ונחושה. רק השלושה האלה צריכים להישמע.'),
    },
    {
      kind: 'arp',
      arp: 'notes-6',
      labels: 'note',
      title: L('The notes on string 6', 'הצלילים על מיתר 6'),
      text: L(
        'A movable shape takes its name from the note under the index on string 6, so learn the natural notes there: E (open), F 1, G 3, A 5, B 7, C 8, D 10, E 12. Two frets between each — except E–F and B–C, one fret apart (the semitones from the first lessons).',
        `צורה נעה מקבלת את שמה מהצליל שמתחת למורה על מיתר 6, אז לומדים את הצלילים הטבעיים שם: ${H('E')} (פתוח), ${H('F')} 1, ${H('G')} 3, ${H('A')} 5, ${H('B')} 7, ${H('C')} 8, ${H('D')} 10, ${H('E')} 12. בין כל שניים שני סריגים — חוץ מ־${H('E–F')} ו־${H('B–C')}, סריג אחד בלבד (חצאי הטון מהשיעורים הראשונים).`
      ),
    },
    {
      kind: 'play',
      arp: 'notes-6',
      skill: 'notes-string6',
      title: L('Play them, saying the names', 'נגן אותם ואמור את השמות'),
      text: L('From E open to E at fret 12. The teacher listens and moves on with each right note.', `מ־${H('E')} פתוח עד ${H('E')} בסריג 12. המורה מקשיב ומתקדם עם כל צליל נכון.`),
    },
    {
      kind: 'arp',
      arp: 'notes-5',
      labels: 'note',
      title: L('String 5: the second map', 'מיתר 5: המפה השנייה'),
      text: L(
        'The same shape one string higher has its root on string 5: index on string 5, ring and pinky on strings 4 and 3, two frets up. At fret 3 that is C5. The natural notes on string 5: A (open), B 2, C 3, D 5, E 7, F 8, G 10, A 12.',
        `אותה צורה מיתר אחד גבוה יותר — היסוד על מיתר 5: מורה על מיתר 5, קמיצה וזרת על מיתרים 4 ו־3, שני סריגים מעל. בסריג 3 זה ${H('C5')}. הצלילים הטבעיים על מיתר 5: ${H('A')} (פתוח), ${H('B')} 2, ${H('C')} 3, ${H('D')} 5, ${H('E')} 7, ${H('F')} 8, ${H('G')} 10, ${H('A')} 12.`
      ),
    },
    {
      kind: 'play',
      arp: 'notes-5',
      skill: 'notes-string5',
      title: L('Play string 5', 'נגן את מיתר 5'),
      text: L('From A open to A at fret 12.', `מ־${H('A')} פתוח עד ${H('A')} בסריג 12.`),
    },
    {
      kind: 'quiz',
      id: 'power-names',
      skill: 'power-names',
      title: L('Name the chord', 'מה שם האקורד'),
      question: L('A power chord with the index on string 5, fret 7, is…', 'אקורד פאוור עם המורה על מיתר 5, סריג 7, הוא…'),
      options: [L('E5', `${H('E5')}`), L('D5', `${H('D5')}`), L('B5', `${H('B5')}`)],
      answer: 0,
      why: L('String 5, fret 7 is E — the root names the chord. (On string 6, fret 7 would be B5.)', `מיתר 5, סריג 7 הוא ${H('E')} — היסוד נותן את השם. (על מיתר 6, סריג 7 היה ${H('B5')}.)`),
    },
    {
      kind: 'explain',
      title: L('Palm muting', 'השתקה בכף היד'),
      shape: 'E5',
      text: L(
        'Rest the edge of the picking hand on the strings right where they leave the bridge. Too far in and the notes die; right at the saddles they “chug” — tight, dark and rhythmic, the sound of rock rhythm guitar. Lift the hand a little and the chord rings open again. Down strokes only for now.',
        'הנח את צד כף היד הפורטת על המיתרים בדיוק במקום שבו הם יוצאים מהגשר. רחוק מדי פנימה — הצלילים מתים; בדיוק על הגשר הם "צ׳אגים" — הדוקים, כהים וקצביים, הצליל של גיטרת קצב ברוק. מרים מעט את היד — והאקורד מצלצל פתוח שוב. בינתיים רק פריטות למטה.'
      ),
    },
    {
      kind: 'checklist',
      skill: 'palm-mute',
      metronome: 100,
      groove: 'rock',
      title: L('A rock riff', 'ריף רוק'),
      text: L(
        'Our riff: two bars of E5 in eighths, palm-muted; then G5 and A5 (root on string 6, frets 3 and 5), one bar each, ringing open.',
        `הריף שלנו: שתי תיבות של ${H('E5')} בשמיניות, בהשתקת כף יד; ואז ${H('G5')} ו־${H('A5')} (יסוד על מיתר 6, סריגים 3 ו־5), תיבה לכל אחד, מצלצלים פתוח.`
      ),
      chart: { bars: ['E5', 'E5', 'G5', 'A5'], pattern: 'DDDDDDDD' },
      items: [
        L('The muted bars chug, not thud: the notes are still there.', 'התיבות המושתקות עושות "צ׳אג", לא חבטה: הצלילים עדיין נשמעים.'),
        L('G5 and A5 land on the “1” of their bars.', `${H('G5')} ו־${H('A5')} נוחתים ב"1" של התיבה שלהם.`),
        L('Four rounds without stopping.', 'ארבעה סיבובים בלי לעצור.'),
      ],
    },
    {
      kind: 'explain',
      title: L('The blues shuffle', 'שאפל הבלוז'),
      shape: 'A5o',
      text: L(
        'The rhythm behind a thousand blues and rock ’n’ roll songs: open string 5 (A) with the index on string 4 fret 2 (E, the 5th) — twice — then the ring finger reaches fret 4 (F♯, the 6th) — twice. Root–5th, root–6th, in a swung “long–short” feel. For D move it to strings 4 and 3, for E to strings 6 and 5 — same frets.',
        `הקצב שמאחורי אלף שירי בלוז ורוקנרול: מיתר 5 פתוח (${H('A')}) עם המורה על מיתר 4 סריג 2 (${H('E')}, הקווינטה) — פעמיים — ואז הקמיצה מגיעה לסריג 4 (${H('F♯')}, הסקסטה) — פעמיים. יסוד–קווינטה, יסוד–סקסטה, בתחושה מסווינגת "ארוך–קצר". ל־${H('D')} מעבירים למיתרים 4 ו־3, ל־${H('E')} למיתרים 6 ו־5 — אותם סריגים.`
      ),
    },
    {
      kind: 'checklist',
      skill: 'blues-shuffle',
      metronome: 90,
      groove: 'blues',
      title: L('The 12-bar shuffle', 'השאפל של 12 תיבות'),
      text: L('The shuffle on A, D and E through the 12-bar blues, with the drums.', `השאפל על ${H('A')}, ${H('D')} ו־${H('E')} לאורך הבלוז של 12 תיבות, עם התופים.`),
      chart: { bars: ['A5o', 'A5o', 'A5o', 'A5o', 'D5o', 'D5o', 'A5o', 'A5o', 'E5', 'D5o', 'A5o', 'E5'], pattern: 'DDDDDDDD' },
      items: [
        L('Swung eighths: long–short, long–short.', 'שמיניות מסווינגות: ארוך–קצר, ארוך–קצר.'),
        L('The 5th–6th movement on every chord.', 'תנועת הקווינטה–סקסטה בכל אקורד.'),
        L('Two rounds without getting lost.', 'שני סיבובים בלי ללכת לאיבוד.'),
      ],
    },
  ],
  homework: [
    { id: 'notes6-hw', kind: 'play', arp: 'notes-6', skill: 'notes-string6', text: L('The notes on string 6, once a day, saying the names.', 'הצלילים על מיתר 6, פעם ביום, עם השמות.') },
    { id: 'riff-hw', kind: 'self', text: L('Once a day: the riff palm-muted, and the 12-bar shuffle twice through.', 'פעם ביום: הריף בהשתקת כף יד, והשאפל של 12 תיבות פעמיים ברצף.') },
  ],
};

const lessonBarreE = {
  id: 'g3-barre-E',
  level: 3,
  title: L('The E-shape barre chord', 'אקורד ברה בצורת E'),
  objective: L(
    'Play the full E-shape barre, major and minor, name it on any fret and use it in a song.',
    `לנגן ברה מלא בצורת ${H('E')}, מז׳ור ומינור, לתת לו שם בכל סריג ולנגן אותו בשיר.`
  ),
  minutes: 30,
  skills: ['chord-A-barre', 'chord-F-barre', 'barre-names', 'chord-Am-barre', 'changes-AmF', 'song-barre'],
  steps: [
    {
      kind: 'explain',
      title: L('E with other fingers', `${H('E')} באצבעות אחרות`),
      shape: 'E234',
      text: L(
        'Play E with a new fingering: middle on string 3 fret 1, ring on string 5 fret 2, pinky on string 4 fret 2. It sounds the same — but the index is free. In the next step it becomes the nut.',
        `נגן ${H('E')} באצבעות חדשות: אמה על מיתר 3 סריג 1, קמיצה על מיתר 5 סריג 2, זרת על מיתר 4 סריג 2. זה נשמע אותו דבר — אבל המורה פנויה. בצעד הבא היא תהפוך לאוכף.`
      ),
    },
    {
      kind: 'explain',
      title: L('Slide it up: A at fret 5', `מזיזים למעלה: ${H('A')} בסריג 5`),
      shape: 'barA5',
      text: L(
        'Move that shape up four frets and lay the index flat across all six strings at fret 5. The index does the nut’s job: this is E moved up five frets — A. A (root) on string 6, E (5th), A, C♯ (3rd), E, A. Its name is the note under the index on string 6 — you learned them last lesson. We start at fret 5 on purpose: the frets are narrower and the strings softer than near the nut.',
        `הזז את הצורה ארבעה סריגים למעלה והשכב את המורה על כל ששת המיתרים בסריג 5. המורה עושה את העבודה של האוכף: זה ${H('E')} שזז חמישה סריגים למעלה — ${H('A')}. ${H('A')} (יסוד) על מיתר 6, ${H('E')} (קווינטה), ${H('A')}, ${H('C♯')} (טרצה), ${H('E')}, ${H('A')}. השם שלו הוא הצליל שמתחת למורה על מיתר 6 — למדת אותם בשיעור הקודם. מתחילים בסריג 5 בכוונה: הסריגים צרים יותר והמיתרים רכים יותר מאשר ליד האוכף.`
      ),
    },
    {
      kind: 'checklist',
      title: L('Barre technique', 'טכניקת ברה'),
      text: L('Pick the six strings one at a time. A dead or buzzing string tells you what to fix.', 'פרוט את ששת המיתרים אחד אחד. מיתר מת או מזמזם אומר לך מה לתקן.'),
      items: [
        L('Index straight and close to the fret, rolled slightly onto its bony side.', 'המורה ישרה וצמודה לסריג, מגולגלת מעט על הצד הגרמי שלה.'),
        L('Thumb behind the neck, opposite the index; let the arm’s weight pull back, don’t squeeze with the thumb.', 'האגודל מאחורי הצוואר, מול המורה; תן למשקל היד למשוך אחורה, אל תלחץ עם האגודל.'),
        L('Only strings 6, 2 and 1 need the index — the others are under your fingers.', 'רק מיתרים 6, 2 ו־1 צריכים את המורה — את השאר לוחצות האצבעות האחרות.'),
        L('No pain: press less, move closer to the fret, rest after a minute.', 'בלי כאב: לחץ פחות, התקרב לסריג, נוח אחרי דקה.'),
      ],
    },
    {
      kind: 'chord',
      chord: 'barA5',
      title: L('Play the A barre', `נגן את ברה ${H('A')}`),
      text: L('All six strings at fret 5.', 'כל ששת המיתרים בסריג 5.'),
    },
    {
      kind: 'explain',
      title: L('Same shape, any fret', 'אותה צורה, בכל סריג'),
      shape: 'barF1',
      text: L(
        'Fret 3 is G, fret 1 is F — the hardest, because the strings are tightest near the nut. If F won’t ring yet, play G and A for a week and come back down. The small F you know still works meanwhile.',
        `סריג 3 הוא ${H('G')}, סריג 1 הוא ${H('F')} — הקשה ביותר, כי המיתרים הכי מתוחים ליד האוכף. אם ${H('F')} עוד לא מצלצל, נגן ${H('G')} ו־${H('A')} שבוע וחזור למטה. ה־${H('F')} הקטן שאתה מכיר עדיין עובד בינתיים.`
      ),
    },
    {
      kind: 'chord',
      chord: 'barF1',
      title: L('Play F as a full barre', `נגן ${H('F')} בברה מלא`),
      text: L('Aim for all six strings. If it doesn’t pass yet, play G at fret 3 and try again tomorrow.', `כוון לכל ששת המיתרים. אם זה עוד לא עובר, נגן ${H('G')} בסריג 3 ונסה שוב מחר.`),
    },
    {
      kind: 'quiz',
      id: 'barre-names',
      skill: 'barre-names',
      title: L('Name the barre', 'מה שם הברה'),
      question: L('An E-shape barre with the index at fret 7 is…', `ברה בצורת ${H('E')} עם המורה בסריג 7 הוא…`),
      options: [L('B', `${H('B')}`), L('A', `${H('A')}`), L('C', `${H('C')}`)],
      answer: 0,
      why: L('String 6, fret 7 is B — the note under the index names the chord.', `מיתר 6, סריג 7 הוא ${H('B')} — הצליל שמתחת למורה נותן לאקורד את שמו.`),
    },
    {
      kind: 'explain',
      title: L('The minor barre', 'הברה המינורי'),
      shape: 'barAm5',
      text: L(
        'E becomes Em when you lift the finger on the 3rd. Same here: lift the middle finger and the barre itself presses the minor 3rd on string 3. Am at fret 5 = A (root), E (5th), A, C (minor 3rd), E, A. Ring and pinky stay.',
        `${H('E')} הופך ל־${H('Em')} כשמרימים את האצבע מהטרצה. כך גם כאן: הרם את האמה, והברה עצמו לוחץ את הטרצה הקטנה על מיתר 3. ${H('Am')} בסריג 5 = ${H('A')} (יסוד), ${H('E')} (קווינטה), ${H('A')}, ${H('C')} (טרצה קטנה), ${H('E')}, ${H('A')}. הקמיצה והזרת נשארות.`
      ),
    },
    {
      kind: 'chord',
      chord: 'barAm5',
      title: L('Play the Am barre', `נגן את ברה ${H('Am')}`),
      text: L('String 3 is now under the index — check that it rings.', 'מיתר 3 נמצא עכשיו מתחת למורה — ודא שהוא מצלצל.'),
    },
    {
      kind: 'changes',
      pair: ['Am', 'F'],
      title: L('One-minute changes: Am and the F barre', `החלפות בדקה: ${H('Am')} וברה ${H('F')}`),
      text: L('Open Am to the barre F at fret 1. Goal: 20 for now — barre changes take weeks.', `${H('Am')} פתוח לברה ${H('F')} בסריג 1. היעד: 20 בינתיים — החלפות ברה לוקחות שבועות.`),
    },
    {
      kind: 'checklist',
      skill: 'song-barre',
      metronome: 70,
      groove: 'rock',
      title: L('One shape, a whole song', 'צורה אחת, שיר שלם'),
      text: L(
        'Am – F – G – Am with one shape only: minor at fret 5, major at frets 1 and 3. In A minor these are i – ♭VI – ♭VII – i, the sound of the rock ballad.',
        `${H('Am – F – G – Am')} בצורה אחת בלבד: מינור בסריג 5, מז׳ור בסריגים 1 ו־3. בלה מינור אלה ${H('i – ♭VI – ♭VII – i')}, הצליל של בלדת הרוק.`
      ),
      chart: { bars: ['barAm5', 'barF1', 'barG3', 'barAm5'], pattern: 'D-DU-UDU' },
      items: [
        L('The hand slides without lifting the barre off the neck.', 'היד מחליקה בלי להרים את הברה מהצוואר.'),
        L('Each chord lands on the “1”.', 'כל אקורד נוחת ב"1".'),
        L('Four rounds without stopping.', 'ארבעה סיבובים בלי לעצור.'),
      ],
    },
  ],
  homework: [
    { id: 'amf-hw', kind: 'changes', pair: ['Am', 'F'], min: 20, perDay: 1, text: L('One-minute changes Am–F (barre), once a day. Goal: 20.', `החלפות בדקה ${H('Am–F')} (ברה), פעם ביום. יעד: 20.`) },
    { id: 'barre-hw', kind: 'self', text: L('Once a day: the barre at frets 5, 3 and 1, each string ringing; then Am – F – G – Am.', `פעם ביום: הברה בסריגים 5, 3 ו־1, כל מיתר מצלצל; ואז ${H('Am – F – G – Am')}.`) },
  ],
};

const lessonBarreA = {
  id: 'g3-barre-A',
  level: 3,
  title: L('The A-shape barre chord', 'אקורד ברה בצורת A'),
  objective: L(
    'Play the A-shape barre, major and minor, name it from string 5 and play D – A – Bm – G.',
    `לנגן ברה בצורת ${H('A')}, מז׳ור ומינור, לתת לו שם לפי מיתר 5 ולנגן ${H('D – A – Bm – G')}.`
  ),
  minutes: 30,
  skills: ['chord-B', 'barreA-names', 'chord-Bm', 'changes-DBm', 'song-DABmG', 'two-shapes'],
  steps: [
    {
      kind: 'explain',
      title: L('The second movable shape', 'הצורה הנעה השנייה'),
      shape: 'barB2',
      text: L(
        'This one comes from open A. Index across strings 5 to 1 at fret 2; then the A shape two frets higher — the ring finger flat over strings 4, 3 and 2 at fret 4 (a small barre), string 1 ringing under the index. That is B: B (root), F♯ (5th), B, D♯ (3rd), F♯. The index tip touches string 6 to keep it silent. If string 1 won’t ring under the ring finger, let it be muted — many players do — or use fingers 2, 3 and 4 instead.',
        `הצורה הזו באה מ־${H('A')} הפתוח. מורה על מיתרים 5 עד 1 בסריג 2; ואז צורת ${H('A')} שני סריגים מעל — הקמיצה שטוחה על מיתרים 4, 3 ו־2 בסריג 4 (ברה קטן), ומיתר 1 מצלצל מתחת למורה. זה ${H('B')}: ${H('B')} (יסוד), ${H('F♯')} (קווינטה), ${H('B')}, ${H('D♯')} (טרצה), ${H('F♯')}. קצה המורה נוגע במיתר 6 כדי שישתוק. אם מיתר 1 לא מצלצל מתחת לקמיצה, תן לו להיות מושתק — נגנים רבים עושים כך — או השתמש באצבעות 2, 3 ו־4 במקום.`
      ),
    },
    {
      kind: 'chord',
      chord: 'barB2',
      title: L('Play B', `נגן ${H('B')}`),
      text: L('Strum from string 5.', 'פרוט ממיתר 5.'),
    },
    {
      kind: 'explain',
      title: L('Named by string 5', 'השם לפי מיתר 5'),
      shape: 'barC3',
      text: L(
        'The name is the note under the index on string 5: fret 1 B♭, fret 2 B, fret 3 C, fret 5 D, fret 7 E. Here is C at fret 3.',
        `השם הוא הצליל שמתחת למורה על מיתר 5: סריג 1 ${H('B♭')}, סריג 2 ${H('B')}, סריג 3 ${H('C')}, סריג 5 ${H('D')}, סריג 7 ${H('E')}. הנה ${H('C')} בסריג 3.`
      ),
    },
    {
      kind: 'quiz',
      id: 'barreA-names',
      skill: 'barreA-names',
      title: L('Name the barre', 'מה שם הברה'),
      question: L('An A-shape barre with the index at fret 5 is…', `ברה בצורת ${H('A')} עם המורה בסריג 5 הוא…`),
      options: [L('D', `${H('D')}`), L('E', `${H('E')}`), L('C', `${H('C')}`)],
      answer: 0,
      why: L('String 5, fret 5 is D.', `מיתר 5, סריג 5 הוא ${H('D')}.`),
    },
    {
      kind: 'explain',
      title: L('The minor A shape', `צורת ${H('A')} המינורית`),
      shape: 'barBm2',
      text: L(
        'From open Am: index across strings 5 to 1 at fret 2, middle on string 2 fret 3, ring on string 4 fret 4, pinky on string 3 fret 4. Bm = B (root), F♯ (5th), B, D (minor 3rd), F♯. The 3rd sits on string 2 — one fret lower than in B.',
        `מ־${H('Am')} הפתוח: מורה על מיתרים 5 עד 1 בסריג 2, אמה על מיתר 2 סריג 3, קמיצה על מיתר 4 סריג 4, זרת על מיתר 3 סריג 4. ${H('Bm')} = ${H('B')} (יסוד), ${H('F♯')} (קווינטה), ${H('B')}, ${H('D')} (טרצה קטנה), ${H('F♯')}. הטרצה יושבת על מיתר 2 — סריג אחד נמוך יותר מאשר ב־${H('B')}.`
      ),
    },
    {
      kind: 'chord',
      chord: 'barBm2',
      title: L('Play Bm', `נגן ${H('Bm')}`),
      text: L('Strum from string 5; string 1 rings under the index.', 'פרוט ממיתר 5; מיתר 1 מצלצל מתחת למורה.'),
    },
    {
      kind: 'changes',
      pair: ['D', 'Bm'],
      title: L('One-minute changes: D and Bm', `החלפות בדקה: ${H('D')} ו־${H('Bm')}`),
      text: L('Goal: 20 for now.', 'היעד: 20 בינתיים.'),
    },
    {
      kind: 'checklist',
      skill: 'song-DABmG',
      metronome: 70,
      groove: 'rock',
      title: L('A song in D', `שיר ב־${H('D')}`),
      text: L(
        'D – A – Bm – G: in D these are I (tonic), V (dominant), vi (the relative minor) and IV (subdominant) — the same four-chord loop as G – D – Em – C from level 2, now in D, with Bm as your barre.',
        `${H('D – A – Bm – G')}: ב־${H('D')} אלה ${H('I')} (טוניקה), ${H('V')} (דומיננטה), ${H('vi')} (המינור המקביל) ו־${H('IV')} (סובדומיננטה) — אותה לולאת ארבעה אקורדים כמו ${H('G – D – Em – C')} מרמה 2, עכשיו ב־${H('D')}, עם ${H('Bm')} כברה שלך.`
      ),
      chart: { bars: ['D', 'A', 'barBm2', 'G'], pattern: 'D-DU-UDU' },
      items: [L('Four rounds without stopping.', 'ארבעה סיבובים בלי לעצור.'), L('Bm rings on five strings inside the song.', `${H('Bm')} מצלצל בחמישה מיתרים גם בתוך השיר.`)],
    },
    {
      kind: 'quiz',
      id: 'two-shapes',
      skill: 'two-shapes',
      title: L('Two places for every chord', 'שני מקומות לכל אקורד'),
      question: L('With the two barre shapes, where can you play C major?', `עם שתי צורות הברה, איפה אפשר לנגן ${H('C')} מז׳ור?`),
      options: [
        L('E shape at fret 8, A shape at fret 3', `צורת ${H('E')} בסריג 8, צורת ${H('A')} בסריג 3`),
        L('E shape at fret 3, A shape at fret 8', `צורת ${H('E')} בסריג 3, צורת ${H('A')} בסריג 8`),
        L('E shape at fret 1, A shape at fret 5', `צורת ${H('E')} בסריג 1, צורת ${H('A')} בסריג 5`),
      ],
      answer: 0,
      why: L(
        'String 6, fret 8 is C; string 5, fret 3 is C. With the two shapes and the two string maps you can now play every major and minor chord in two places on the neck. Next: arpeggios, which connect those places.',
        `מיתר 6, סריג 8 הוא ${H('C')}; מיתר 5, סריג 3 הוא ${H('C')}. עם שתי הצורות ושתי מפות המיתרים אפשר עכשיו לנגן כל אקורד מז׳ור ומינור בשני מקומות על הצוואר. הבא: ארפג׳יו, שמחברים בין המקומות האלה.`
      ),
    },
  ],
  homework: [
    { id: 'dbm-hw', kind: 'changes', pair: ['D', 'Bm'], min: 20, perDay: 1, text: L('One-minute changes D–Bm, once a day. Goal: 20.', `החלפות בדקה ${H('D–Bm')}, פעם ביום. יעד: 20.`) },
    { id: 'dabmg-hw', kind: 'self', text: L('Once a day: D – A – Bm – G, four rounds with the drums.', `פעם ביום: ${H('D – A – Bm – G')}, ארבעה סיבובים עם התופים.`) },
  ],
};

export const LESSONS = [
  lessonBasics,
  lessonFirstNote,
  lessonCleanNotes,
  lessonFirstChord,
  lessonFirstChords,
  lessonChordE,
  lessonStrumming,
  lessonFirstSong,
  lessonMinorChords,
  lessonGC,
  lessonMinorPent,
  lessonSmallF,
  lessonSevenths,
  lessonPower,
  lessonBarreE,
  lessonBarreA,
  lessonArpeggios,
  lessonTapping,
];

export const lessonById = (id) => LESSONS.find((l) => l.id === id);
