// The natural notes A–G on a semitone ruler: each note sits at its distance
// from A in semitones, so a tone (1) looks twice as wide as a semitone (½).
// The letter names (A B C …) with their Hebrew / fixed-do names (לה סי דו …),
// the step between every pair above, and a dot where a sharp / flat lies.
// Always LTR: pitch rises left to right, like the neck. Hear plays A3 → A4.
import { useEffect, useRef, useState } from 'react';
import { useLanguage } from '../../i18n/LanguageContext';
import { playNote } from '../../audio/chordPlayer';
import './NoteSteps.css';

const NOTES = [
  { n: 'A', he: 'לה', en: 'La', s: 0 },
  { n: 'B', he: 'סי', en: 'Si', s: 2 },
  { n: 'C', he: 'דו', en: 'Do', s: 3 },
  { n: 'D', he: 'רה', en: 'Re', s: 5 },
  { n: 'E', he: 'מי', en: 'Mi', s: 7 },
  { n: 'F', he: 'פה', en: 'Fa', s: 8 },
  { n: 'G', he: 'סול', en: 'Sol', s: 10 },
  { n: 'A', he: 'לה', en: 'La', s: 12, octave: true },
];
const BASE = 57; // A3
const BETWEEN = [1, 4, 6, 9, 11]; // A♯/B♭, C♯/D♭, D♯/E♭, F♯/G♭, G♯/A♭

export function NoteSteps() {
  const { lang, t } = useLanguage();
  const he = lang === 'he';
  const [at, setAt] = useState(-1);
  const timers = useRef([]);
  const stop = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
    setAt(-1);
  };
  useEffect(() => stop, []);
  const hear = () => {
    stop();
    NOTES.forEach((note, i) => {
      timers.current.push(
        setTimeout(() => {
          playNote(BASE + note.s);
          setAt(i);
        }, i * 520)
      );
    });
    timers.current.push(setTimeout(() => setAt(-1), NOTES.length * 520 + 300));
  };

  return (
    <figure className="ns">
      <div className="ns-grid" dir="ltr">
        {NOTES.slice(1).map((note, i) => {
          const from = NOTES[i].s;
          const span = note.s - from + 1;
          const half = note.s - from === 1;
          return (
            <div
              key={'i' + i}
              className={'ns-step' + (half ? ' is-half' : '')}
              style={{ gridColumn: `${from + 1} / span ${span}`, '--span': span }}
            >
              <span className="ns-step-num">{half ? '½' : '1'}</span>
              {half ? (
                <svg className="ns-step-caret" viewBox="0 0 20 10" preserveAspectRatio="none" aria-hidden="true">
                  <polyline points="1,9.5 10,1 19,9.5" />
                </svg>
              ) : (
                <span className="ns-step-bracket" aria-hidden="true" />
              )}
            </div>
          );
        })}
        {BETWEEN.map((s) => (
          <span key={'b' + s} className="ns-between" style={{ gridColumn: s + 1 }} aria-hidden="true" />
        ))}
        {NOTES.map((note, i) => (
          <span
            key={'n' + i}
            className={'ns-note' + (note.octave ? ' is-octave' : '') + (at === i ? ' is-on' : '')}
            style={{ gridColumn: note.s + 1 }}
          >
            {note.n}
          </span>
        ))}
        {NOTES.map((note, i) => (
          <span key={'s' + i} className={'ns-name' + (note.octave ? ' is-octave' : '')} style={{ gridColumn: note.s + 1 }}>
            {he ? note.he : note.en}
          </span>
        ))}
      </div>
      <figcaption className="ns-legend">
        <span>
          <b>1</b> {he ? 'טון' : 'tone'}
        </span>
        <span>
          <svg className="ns-legend-caret" viewBox="0 0 20 10" aria-hidden="true"><polyline points="1,9.5 10,1 19,9.5" /></svg> <b className="is-half">½</b> {he ? 'חצי טון' : 'semitone'}
        </span>
        <span>
          <i className="ns-between is-key" aria-hidden="true" /> {he ? 'צליל ביניים: ♯ / ♭' : 'a note between: ♯ / ♭'}
        </span>
      </figcaption>
      <button type="button" className="tc-btn ns-hear" onClick={hear}>
        {t('teacher.step.hear')}
      </button>
    </figure>
  );
}
