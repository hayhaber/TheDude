import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import { useLanguage } from '../../i18n/LanguageContext';
import { loadPdfDocument } from '../../music/pdfTextExtractor';
import { getSheet, setSheetPrefs, sheetPrefs } from '../../music/sheets/sheetStore';
import { chordsOnPage, keyOf, transposeChord, flatsFor } from '../../music/sheets/chartChords';
import { fmtDur } from '../../music/sheets/setlists';
import { Page, pageFrame, useWakeLock } from '../GuitarPro/PdfSheetView';
import { getAudioContext } from '../../audio/audioContext';
import { openBandLink } from '../../music/sheets/bandLink';
import { chordsOf, parseLyrics } from '../../music/sheets/lyricsText';
import { playPianoNote, preparePiano } from '../../audio/pianoPlayer';
import { Segmented } from '../ui/controls';
import { Select } from '../ui/Select';
import { LyricsSheet } from './LyricsSheet';
import { setSheetLyrics } from '../../music/sheets/sheetStore';
import { embedOf } from '../../music/sheets/songLink';
import { closeListen, hasListenHost, listenNow, onYt, openListen, reportYt, subscribeListen, ytCommand, ytInfo, ytTime } from '../../music/sheets/listenStore';
import { PerformerRecKey } from './SongExtras';
import { fillTimes, lineKey, makeSync, posAt, timesFor, timesFromLrc } from '../../music/sheets/lyricSync';
import { fetchLrc } from '../../music/sheets/songSearch';
import { splitName } from '../../music/sheets/songArt';
import { rehearsalState, stopRehearsal, switchRehearsal } from '../../audio/rehearsal';
import { notesOf, useNotesVersion } from '../../music/sheets/songNotes';
import { getChartCloud, subscribeChartCloud } from '../../music/sheets/chartCloud';
import { getLink } from '../../cloud/cloudState';
import { ChordPop, chordInstFor } from './ChordPop';
import { findKey, keyName as keyNameOf, outsideChords, scalesFor, sectionKeys, shiftKey, usesFlats } from '../../music/sheets/keyAnalysis';
import { useInstrument } from '../../instruments/useInstrument';

// The Stage's performance screen (v1.0.176): one chart of a setlist at a
// time, full screen on black, the pages at the screen's width. Auto-scroll
// runs the chart from top to bottom in the SONG'S LENGTH (remembered per
// chart), the key can move up / down when the PDF holds its chords as text
// (the new chords are drawn over the old ones), Night inverts the pages.
// Songs: ‹ › keys, a sideways swipe, or a page-turn pedal past the last
// page. A tap on the sheet hides / shows the controls.

const GAP = 12;
const DEFAULT_DUR = 210; // 3:30
const NIGHT_KEY = 'dudestar-stage-night'; // device
const MINI_KEY = 'dudestar-stage-bar-mini'; // device: the control bubble folded
const CLICK_KEY = 'dudestar-stage-click'; // device: a click under the count-in
const COUNT_BEATS = 4;
const ZOOM_MIN = 1;
const ZOOM_MAX = 3;
// the words (v1.0.206) zoom their letters, not a page: a smaller floor
const WZOOM_MIN = 0.6;
const WZOOM_MAX = 2.2;
let wordsMode = false;
const clampZoom = (z) => Math.round(Math.max(wordsMode ? WZOOM_MIN : ZOOM_MIN, Math.min(wordsMode ? WZOOM_MAX : ZOOM_MAX, z)) * 20) / 20;
const VIEW_KEY = 'dudestar-stage-view'; // device: chart | words | wordsChords
const WZOOM_KEY = 'dudestar-stage-words-zoom'; // device: the letters' size
const NOTE_NAMES = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];
const SHARP_NAMES = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'];
const FLAT_NAMES = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'G♭', 'G', 'A♭', 'A', 'B♭', 'B'];
/** "G♯4"; `flats` = true / false by the song's key, undefined = the usual names */
export const noteLabel = (m, flats) => (flats === true ? FLAT_NAMES : flats === false ? SHARP_NAMES : NOTE_NAMES)[((m % 12) + 12) % 12] + (Math.floor(m / 12) - 1);
// A singer gets the singer's view (v1.0.277): the words, big, no chords —
// remembered apart from the players' choice (a part changed in the band
// changes the view by itself).
const SINGER_VIEW_KEY = 'dudestar-stage-view-singer'; // device: chart | words | wordsChords
const PLAYS_CHORDS = ['guitar', 'bass', 'keys', 'lead', 'acoustic', 'ukulele', 'mandolin', 'accordion'];
const SINGS = ['vocals', 'backing'];
/** My part in the song's band (any band for my own songs) -> a singer only? */
function myRoles(cloud, band) {
  const uid = getLink()?.userId;
  if (!uid) return [];
  const bands = band ? cloud.bands.filter((b) => b.id === band) : cloud.bands;
  return bands.flatMap((b) => b.members?.find((m) => m.id === uid)?.roles ?? []);
}
function singerFor(cloud, band) {
  const roles = myRoles(cloud, band);
  if (!roles.length) return false;
  return roles.some((r) => SINGS.includes(r)) && !roles.some((r) => PLAYS_CHORDS.includes(r));
}
function readView(singer) {
  try {
    const v = localStorage.getItem(singer ? SINGER_VIEW_KEY : VIEW_KEY);
    return ['chart', 'words', 'wordsChords'].includes(v) ? v : singer ? 'words' : 'chart';
  } catch {
    return singer ? 'words' : 'chart';
  }
}
function readWordsZoom() {
  try {
    const z = Number(localStorage.getItem(WZOOM_KEY));
    return z >= WZOOM_MIN && z <= WZOOM_MAX ? z : 1;
  } catch {
    return 1;
  }
}

/** The song's words, big, a line per row (chords over the words when shown). */
const HEB = /[\u0590-\u05FF]/; // a line with Hebrew reads right to left even when it starts with a Latin word
const isSung = (l) => l.kind === 'words' && l.words.some((w) => (w.text || '').trim());
/** The sung lines' texts, in order (what the timings are matched to). */
const sungKeys = (sections) => sections.flatMap((s) => s.lines.filter(isSung).map((l) => lineKey(l.words.map((w) => w.text).join(' '))));

function Words({ sections, chords, tr, flats, dir: appDir, t }) {
  // a Hebrew song reads right to left whatever the app's language: its
  // section labels, notes and chord rows sit on the right, as in the editor
  // …and a song in English reads left to right, labels too, in a Hebrew app
  const all = sections.map((s) => (s.label || '') + ' ' + s.lines.map((l) => (l.kind === 'words' ? l.words.map((w) => w.text || '').join(' ') : l.text || '')).join(' ')).join(' ');
  const dir = HEB.test(all) ? 'rtl' : /[A-Za-z]/.test(all) ? 'ltr' : appDir;
  let li = 0; // the sung line's number (data-li), for the lyrics timing
  return (
    <div className="stage-words" dir={dir}>
      {sections.map((sec, i) => (
        <section key={i} className="stage-w-sec">
          {sec.label && <span className="stage-w-label" dir="auto">{/[:：]\s*$/.test(sec.label) ? sec.label : `${sec.label}:`}</span>}
          {sec.lines.map((l, k) => {
            if (l.kind === 'note')
              return (
                <p key={k} className="stage-w-line stage-w-note" dir="auto">
                  {l.text}
                </p>
              );
            if (l.kind === 'chords')
              return chords ? (
                <p key={k} className="stage-w-line stage-w-chordrow" dir={dir}>
                  {/* the row sits on the reading side (as in the editor), the chords read left to right */}
                  <span dir="ltr" className="stage-w-chordline">
                    {l.chords.map((c, ci) => {
                      const name = transposeChord(c, tr, flats);
                      return (
                        <b key={ci} className="stage-w-chord is-row" data-chord={name} role="button" tabIndex={0}>
                          {name}
                        </b>
                      );
                    })}
                  </span>
                </p>
              ) : null;
            const withChords = chords && l.words.some((w) => w.chord);
            return (
              <p key={k} className={'stage-w-line' + (withChords ? ' has-chords' : '')} dir={HEB.test(l.words.map((w) => w.text || '').join(' ')) ? 'rtl' : 'auto'} data-li={isSung(l) ? li++ : undefined}>
                {l.words.map((w, j) =>
                  withChords ? (
                    <span key={j} className="stage-w-word">
                      {w.chord ? (
                        <b className="stage-w-chord" dir="ltr" data-chord={transposeChord(w.chord, tr, flats)} role="button" tabIndex={0}>
                          {transposeChord(w.chord, tr, flats)}
                        </b>
                      ) : (
                        <b className="stage-w-chord" dir="ltr">
                          {'\u00a0'}
                        </b>
                      )}
                      <span>{w.text || '\u00a0'}</span>
                    </span>
                  ) : (
                    w.text && <span key={j} className="stage-w-word">{w.text}</span>
                  )
                )}
              </p>
            );
          })}
        </section>
      ))}
      {!sections.length && <p className="stage-perf-msg">{t('stage.ly.empty')}</p>}
    </div>
  );
}

function readFlag(key) {
  try {
    return localStorage.getItem(key) === '1';
  } catch {
    return false;
  }
}
function writeFlag(key, on) {
  try {
    localStorage.setItem(key, on ? '1' : '0');
  } catch {
    /* private mode */
  }
}

function readNight() {
  try {
    return localStorage.getItem(NIGHT_KEY) === '1';
  } catch {
    return false;
  }
}

let measureCtx = null;
function measure(str, size) {
  if (!measureCtx) measureCtx = document.createElement('canvas').getContext('2d');
  measureCtx.font = `${size}px Helvetica, Arial, sans-serif`;
  return measureCtx.measureText(str).width;
}

/** The chords of every page as fractions of the page (for the overlay). */
async function findChords(doc) {
  const pages = [];
  for (let i = 1; i <= doc.numPages; i += 1) {
    try {
      const page = await doc.getPage(i);
      const vp = page.getViewport({ scale: 1 });
      const content = await page.getTextContent();
      const found = chordsOnPage(content.items, measure).map((c) => {
        const [vx, vy] = vp.convertToViewportPoint(c.x, c.y);
        return {
          text: c.text,
          left: vx / vp.width,
          top: (vy - c.size * 0.86) / vp.height,
          w: c.w / vp.width,
          h: (c.size * 1.12) / vp.height,
          font: c.size / vp.width,
        };
      });
      pages.push(found);
    } catch {
      pages.push([]);
    }
  }
  return pages;
}

function Icon({ d, size = 20, fill = false }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true">
      <path d={d} fill={fill ? 'currentColor' : 'none'} stroke={fill ? 'none' : 'currentColor'} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function Performer({ songs: initialSongs, startAt = 0, onClose, onReorder, band = null, initialRole = 'off', setId = null }) {
  // songs = [{id, name}]; the order can change on stage (drag in the list,
  // or the band's leader) — `onReorder(ids)` saves it to the setlist
  const { t, lang } = useLanguage();
  const [songs, setSongs] = useState(initialSongs);
  const [idx, setIdx] = useState(Math.min(startAt, Math.max(0, initialSongs.length - 1)));
  const song = songs[idx];
  const songsRef = useRef(songs);
  songsRef.current = songs;
  const idxRef = useRef(idx);
  idxRef.current = idx;
  useNotesVersion();
  // recording the rehearsal (v1.0.244): a new song = a new take on it; leaving
  // the stage ends the recording (the last take is saved)
  useEffect(() => {
    if (song && rehearsalState().on) switchRehearsal({ id: song.id, name: song.name });
  }, [song?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => void stopRehearsal(), []);
  const [doc, setDoc] = useState(null);
  const [sizes, setSizes] = useState([]);
  const [chords, setChords] = useState(null); // per page, null = still looking
  const [error, setError] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [atEnd, setAtEnd] = useState(false);
  // playing along with the song's recording (v1.0.257, see below)
  const [along, setAlong] = useState(false);
  const [syncPref, setSyncPref] = useState(null); // the song's lyrics timing (v1.0.260)
  const [waking, setWaking] = useState(false); // the wake layer outlives its touch (v1.0.328)
  const wakeTimer = useRef(null);
  const [keyFix, setKeyFix] = useState(null); // the key set by hand, "tonic:mode" of the ORIGINAL chords (v1.0.327)
  const [tap, setTap] = useState(null); // tap-to-sync: {marks, next, base}
  const tapRef = useRef(null);
  tapRef.current = tap;
  const [flash, setFlash] = useState(null); // a short message over the stage
  const alongRef = useRef(false);
  alongRef.current = along;
  const [chrome, setChrome] = useState(true);
  const [night, setNight] = useState(readNight);
  const [mini, setMini] = useState(() => readFlag(MINI_KEY));
  const [zoom, setZoom] = useState(1); // the pages only, per chart
  const [zoomShown, setZoomShown] = useState(false); // the % badge
  const zoomRef = useRef(1);
  zoomRef.current = zoom;
  const pagesRef = useRef(null);
  const anchorRef = useRef(null); // keep this spot under the fingers after a zoom
  const pinchedRef = useRef(false);
  const [dur, setDur] = useState(DEFAULT_DUR);
  const durRef = useRef(dur);
  durRef.current = dur;
  const [tr, setTr] = useState(0);
  const [bpm, setBpm] = useState(null); // the song's tempo (count-in), null = none
  const [note, setNote] = useState(''); // stage notes: capo, who counts in…
  const [details, setDetails] = useState(false); // the song's details sheet
  const [click, setClick] = useState(() => readFlag(CLICK_KEY));
  const [width, setWidth] = useState(0);
  const [scroller, setScroller] = useState(null);
  // the song's words (v1.0.206) and how THIS device shows the song
  const [rec, setRec] = useState(null); // {pdf, lyrics} once read
  const openNotes = song ? notesOf(song.id, rec?.band ?? null).filter((n) => !n.done && n.kind === 'note') : [];
  const cloud = useSyncExternalStore(subscribeChartCloud, getChartCloud, getChartCloud);
  const singer = singerFor(cloud, rec?.band ?? null);
  // a tapped chord -> its picture for my instrument (v1.0.281)
  const { instrument: appInstrument } = useInstrument();
  const [chordPop, setChordPop] = useState(null);
  const openChord = (e) => {
    const el = e.target.closest?.('[data-chord]');
    if (!el) return;
    e.stopPropagation();
    const r = el.getBoundingClientRect();
    setChordPop((cur) => (cur && cur.el === el ? null : { chord: el.dataset.chord, anchor: { left: r.left, top: r.top, width: r.width, height: r.height, bottom: r.bottom }, el }));
  };
  const chordKey = (e) => {
    if ((e.key === 'Enter' || e.key === ' ') && e.target.closest?.('[data-chord]')) {
      e.preventDefault();
      openChord(e);
    }
  };
  const [viewTick, setViewTick] = useState(0);
  const viewPref = useMemo(() => readView(singer), [singer, viewTick]); // eslint-disable-line react-hooks/exhaustive-deps
  const [startNote, setStartNote] = useState(null);
  const [editWords, setEditWords] = useState(false);
  const hasPdf = !!rec?.pdf;
  const lyrics = rec?.lyrics ?? '';
  const mode = !rec ? null : hasPdf && (viewPref === 'chart' || !lyrics.trim()) ? 'chart' : viewPref === 'words' ? 'words' : 'wordsChords';
  useEffect(() => setChordPop(null), [song?.id, mode, tr]);
  const isWords = mode === 'words' || mode === 'wordsChords';
  wordsMode = isWords;
  const sectionsW = useMemo(() => (isWords ? parseLyrics(lyrics) : []), [isWords, lyrics]);
  const keysW = useMemo(() => sungKeys(sectionsW), [sectionsW]);
  // the song's sung lines whatever the view — the timing is found for them
  // in the chart view too, so it is ready when the words are shown (v1.0.304)
  const keysAll = useMemo(() => (isWords ? keysW : lyrics.trim() ? sungKeys(parseLyrics(lyrics)) : []), [isWords, keysW, lyrics]);
  const syncTimes = useMemo(() => (isWords ? timesFor(syncPref, keysW, dur) : null), [isWords, syncPref, keysW, dur]);
  const syncTimesRef = useRef(null);
  syncTimesRef.current = syncTimes;
  const ready = mode === 'chart' ? !!doc : isWords;
  useWakeLock(true);

  // Open the song.
  useEffect(() => {
    if (!song) return undefined;
    let alive = true;
    const prefs = sheetPrefs(song.id);
    setDur(prefs.dur ?? DEFAULT_DUR);
    setTr(prefs.tr ?? 0);
    setBpm(prefs.bpm ?? null);
    setNote(prefs.note ?? '');
    setStartNote(prefs.start ?? null);
    setSyncPref(prefs.sync ?? null);
    setKeyFix(prefs.keyFix ?? null);
    setTap(null);
    setDoc(null);
    setSizes([]);
    setChords(null);
    setError(false);
    setPlaying(false);
    setAtEnd(false);
    setRec(null);
    (async () => {
      try {
        const r = await getSheet(song.id);
        if (!r) throw new Error('missing');
        if (!alive) return;
        setRec({ pdf: !!r.blob, lyrics: r.lyrics ?? '', band: r.band ?? null });
      } catch {
        if (alive) setError(true);
      }
    })();
    return () => {
      alive = false;
    };
  }, [song]);

  // The chart's pages, when this device shows the chart.
  useEffect(() => {
    if (!song || mode !== 'chart') return undefined;
    let alive = true;
    let loaded = null;
    setZoom(clampZoom(sheetPrefs(song.id).zoom ?? 1));
    (async () => {
      try {
        const rec = await getSheet(song.id);
        if (!rec?.blob) throw new Error('missing');
        const d = await loadPdfDocument(rec.blob);
        loaded = d;
        const out = [];
        for (let i = 1; i <= d.numPages; i += 1) {
          out.push(await pageFrame(await d.getPage(i)));
        }
        if (!alive) return;
        setSizes(out);
        setDoc(d);
        const found = await findChords(d);
        if (alive) setChords(found);
      } catch {
        if (alive) setError(true);
      }
    })();
    return () => {
      alive = false;
      loaded?.destroy?.();
      setDoc(null);
      setSizes([]);
      setChords(null);
    };
  }, [song, mode]);

  // The words: their letters' size is one for every song (this device).
  useEffect(() => {
    if (isWords) setZoom(readWordsZoom());
  }, [isWords, song]);

  // Back to the top for every song.
  useLayoutEffect(() => {
    if (!scroller || !ready) return;
    scroller.scrollTop = 0;
    // a zoomed chart opens where it was placed sideways last time
    const panX = song ? sheetPrefs(song.id).panX : null;
    const room = Math.max(0, scroller.scrollWidth - scroller.clientWidth);
    scroller.scrollLeft = panX != null && room > 2 ? panX * room : 0;
    const pend = pendingPRef.current; // a followed leader's place in this song
    if (pend) {
      pendingPRef.current = null;
      scroller.scrollTop = pend.p * Math.max(0, scroller.scrollHeight - scroller.clientHeight);
      if (pend.playing) setPlaying(true);
    }
  }, [scroller, ready, song, mode]);

  // Remember the sideways place of a zoomed chart (this device only).
  useEffect(() => {
    if (!scroller || !doc || !song || mode !== 'chart') return undefined;
    const id = song.id;
    let t = 0;
    const save = () => {
      clearTimeout(t);
      t = setTimeout(() => {
        if (anchorRef.current) return;
        const room = scroller.scrollWidth - scroller.clientWidth;
        if (room <= 2) return;
        const panX = Math.round((scroller.scrollLeft / room) * 1000) / 1000;
        if (sheetPrefs(id).panX !== panX) setSheetPrefs(id, { panX });
      }, 300);
    };
    scroller.addEventListener('scroll', save, { passive: true });
    return () => {
      clearTimeout(t);
      scroller.removeEventListener('scroll', save);
    };
  }, [scroller, doc, song, mode]);

  const [baseWidth, setBaseWidth] = useState(0);
  useLayoutEffect(() => {
    if (!scroller) return undefined;
    const fit = () => setBaseWidth(Math.max(240, Math.min(scroller.clientWidth - 16, 1200)));
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(scroller);
    return () => ro.disconnect();
  }, [scroller]);
  // the pages grow with the zoom; the controls never do
  useLayoutEffect(() => {
    setWidth(Math.round(baseWidth * zoom));
  }, [baseWidth, zoom]);

  // After a zoom: the spot that was under the fingers / the screen's centre
  // stays there.
  useLayoutEffect(() => {
    const a = anchorRef.current;
    const box = pagesRef.current;
    if (!a || !scroller || !box || !width) return;
    anchorRef.current = null;
    const r = a.to / a.from;
    scroller.scrollLeft = box.offsetLeft + a.x * r - a.cx;
    scroller.scrollTop = box.offsetTop + a.y * r - a.cy;
  }, [width, scroller]);

  // the chart's zoom is per chart; the words' letters one size for all
  const saveZoomRef = useRef(null);
  saveZoomRef.current = (z) => {
    if (wordsMode) {
      try {
        localStorage.setItem(WZOOM_KEY, String(z));
      } catch {
        /* private mode */
      }
    } else if (song) setSheetPrefs(song.id, { zoom: z });
  };
  const flashZoom = useRef(0);
  const showZoom = useCallback(() => {
    setZoomShown(true);
    clearTimeout(flashZoom.current);
    flashZoom.current = setTimeout(() => setZoomShown(false), 900);
  }, []);
  useEffect(() => () => clearTimeout(flashZoom.current), []);

  /** Zoom to z keeping the point (cx, cy) of the scroller's box in place. */
  const zoomTo = useCallback(
    (z, cx, cy) => {
      const box = pagesRef.current;
      const from = zoomRef.current;
      const to = clampZoom(z);
      if (!scroller || !box || to === from) return;
      const px = cx ?? scroller.clientWidth / 2;
      const py = cy ?? scroller.clientHeight / 2;
      anchorRef.current = {
        from,
        to,
        cx: px,
        cy: py,
        x: scroller.scrollLeft + px - box.offsetLeft,
        y: scroller.scrollTop + py - box.offsetTop,
      };
      setZoom(to);
      showZoom();
      saveZoomRef.current(to);
    },
    [scroller, song, showZoom]
  );

  // Pinch on the sheet = zoom the pages (never the whole app): the browser's
  // own page zoom is off here (touch-action + Safari's gesture events); while
  // the fingers move the pages are scaled by CSS, the new size is drawn when
  // they lift. Ctrl + wheel (a trackpad pinch on a computer) zooms too.
  useEffect(() => {
    if (!scroller) return undefined;
    let pinch = null;
    const dist = (a, b) => Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
    const start = (e) => {
      if (e.touches.length !== 2) return;
      const box = pagesRef.current;
      if (!box) return;
      const [a, b] = e.touches;
      const rect = scroller.getBoundingClientRect();
      const cx = (a.clientX + b.clientX) / 2 - rect.left;
      const cy = (a.clientY + b.clientY) / 2 - rect.top;
      pinch = {
        d0: dist(a, b),
        z0: zoomRef.current,
        f: 1,
        cx,
        cy,
        ox: scroller.scrollLeft + cx - box.offsetLeft,
        oy: scroller.scrollTop + cy - box.offsetTop,
      };
      pinchedRef.current = true;
      box.style.transformOrigin = `${pinch.ox}px ${pinch.oy}px`;
    };
    const move = (e) => {
      if (!pinch || e.touches.length !== 2) return;
      e.preventDefault();
      const [a, b] = e.touches;
      const z = clampZoom((pinch.z0 * dist(a, b)) / pinch.d0);
      pinch.f = z / pinch.z0;
      const box = pagesRef.current;
      if (box) box.style.transform = `scale(${pinch.f})`;
    };
    const end = (e) => {
      if (!pinch || e.touches.length >= 2) return;
      const p = pinch;
      pinch = null;
      const box = pagesRef.current;
      if (box) {
        box.style.transform = '';
        box.style.transformOrigin = '';
      }
      const to = clampZoom(p.z0 * p.f);
      if (to !== p.z0) {
        anchorRef.current = { from: p.z0, to, cx: p.cx, cy: p.cy, x: p.ox, y: p.oy };
        setZoom(to);
        showZoom();
        saveZoomRef.current(to);
      }
    };
    const noGesture = (e) => e.preventDefault(); // iOS Safari's page zoom
    const wheel = (e) => {
      if (!e.ctrlKey) return;
      e.preventDefault();
      const rect = scroller.getBoundingClientRect();
      zoomTo(zoomRef.current * Math.exp(-e.deltaY * 0.004), e.clientX - rect.left, e.clientY - rect.top);
    };
    scroller.addEventListener('touchstart', start, { passive: true });
    scroller.addEventListener('touchmove', move, { passive: false });
    scroller.addEventListener('touchend', end, { passive: true });
    scroller.addEventListener('touchcancel', end, { passive: true });
    scroller.addEventListener('wheel', wheel, { passive: false });
    document.addEventListener('gesturestart', noGesture);
    document.addEventListener('gesturechange', noGesture);
    return () => {
      scroller.removeEventListener('touchstart', start);
      scroller.removeEventListener('touchmove', move);
      scroller.removeEventListener('touchend', end);
      scroller.removeEventListener('touchcancel', end);
      scroller.removeEventListener('wheel', wheel);
      document.removeEventListener('gesturestart', noGesture);
      document.removeEventListener('gesturechange', noGesture);
    };
  }, [scroller, song, zoomTo, showZoom]);

  // The whole page stays put under the sheet (no document scroll behind).
  useEffect(() => {
    const html = document.documentElement;
    const before = html.style.overflow;
    html.style.overflow = 'hidden';
    return () => {
      html.style.overflow = before;
    };
  }, []);

  // Reading guide (v1.0.183): where the song is NOW if it moves at an even
  // pace — the point of the chart at the share of the song played. A thin
  // line marks it (gliding from the chart's top down to ~60 % of the screen
  // over the song), the part already played above it is dimmed a little,
  // the song's title bubble fills with the share played (v1.0.184), and the bubble shows
  // the time left. Drawn straight in the DOM on every scroll (no renders).
  const lineRef = useRef(null);
  const dimRef = useRef(null);
  const progRef = useRef(null);
  const [left, setLeft] = useState(null); // seconds left, whole
  const leftRef = useRef(null);
  const paintGuide = useCallback(() => {
    const box = pagesRef.current;
    if (!scroller || !box) return;
    const span = scroller.scrollHeight - scroller.clientHeight;
    const p = span > 0 ? Math.min(1, Math.max(0, scroller.scrollTop / span)) : 0;
    const contentH = box.offsetHeight;
    const y = Math.max(0, box.offsetTop + p * contentH - scroller.scrollTop);
    if (lineRef.current) lineRef.current.style.transform = `translateY(${y}px)`;
    if (dimRef.current) dimRef.current.style.height = `${y}px`;
    if (progRef.current) progRef.current.style.transform = `scaleX(${p})`;
    // the words: the line at the guide is lit, the ones sung are dimmed
    if (box.classList.contains('stage-words-box')) {
      const lines = box.querySelectorAll('.stage-w-line');
      const top = scroller.getBoundingClientRect().top;
      let now = -1;
      lines.forEach((el, i) => {
        if (el.getBoundingClientRect().top - top <= y + 4) now = i;
      });
      if (now < 0 && lines.length) now = 0;
      lines.forEach((el, i) => {
        el.classList.toggle('is-now', i === now);
        el.classList.toggle('is-past', i < now);
      });
    }
    const l = Math.max(0, Math.round(dur * (1 - p)));
    if (l !== leftRef.current) {
      leftRef.current = l;
      setLeft(l);
    }
  }, [scroller, dur]);
  useEffect(() => {
    if (!scroller) return undefined;
    paintGuide();
    scroller.addEventListener('scroll', paintGuide, { passive: true });
    window.addEventListener('resize', paintGuide);
    return () => {
      scroller.removeEventListener('scroll', paintGuide);
      window.removeEventListener('resize', paintGuide);
    };
  }, [scroller, paintGuide, doc, width, ready, sectionsW, zoom]);
  const started = playing || (left != null && left < dur - 1 && !atEnd);
  const leftText = left != null ? '−' + fmtDur(left) : '';

  const wordChords = useMemo(() => (isWords ? chordsOf(sectionsW) : []), [isWords, sectionsW]);
  const firstChord = useMemo(() => (isWords ? (wordChords[0] ?? null) : (chords?.flat()[0]?.text ?? null)), [isWords, wordChords, chords]);
  const hasChords = !!firstChord;

  // The song's key (v1.0.327): read from ALL its chords as written (the PDF's
  // or the words'), the moved key = a shift of it; a key set by hand wins.
  const lyricSecs = useMemo(() => (lyrics.trim() ? parseLyrics(lyrics) : []), [lyrics]);
  const keyTokens = useMemo(() => {
    const pdf = chords ? chords.flat().map((c) => c.text) : [];
    const words = chordsOf(lyricSecs);
    return isWords ? (words.length ? words : pdf) : pdf.length ? pdf : words;
  }, [isWords, chords, lyricSecs]);
  const autoKey = useMemo(() => findKey(keyTokens), [keyTokens]);
  const baseKey = useMemo(() => {
    const m = /^(\d+):(\w+)$/.exec(keyFix ?? '');
    return m ? { tonic: Number(m[1]), mode: m[2], sure: true, alt: null } : autoKey;
  }, [keyFix, autoKey]);
  const songKey = useMemo(() => (baseKey ? shiftKey(baseKey, tr) : null), [baseKey, tr]);
  const flats = useMemo(
    () => (songKey ? usesFlats(songKey.tonic, songKey.mode) : firstChord ? flatsFor(firstChord, tr) : false),
    [songKey, firstChord, tr]
  );

  const goSong = useCallback(
    (d) => {
      setIdx((i) => {
        const n = Math.max(0, Math.min(songs.length - 1, i + d));
        return n;
      });
    },
    [songs.length]
  );
  const goTo = useCallback((i) => setIdx(Math.max(0, Math.min(songs.length - 1, i))), [songs.length]);

  // The setlist sheet (v1.0.188): every song of the set at one tap, to jump
  // to another one on stage.
  const [listOpen, setListOpen] = useState(false);
  const swallowTapRef = useRef(0);
  // the end-of-song card sits just above the control bubble, whatever its height
  const rootRef = useRef(null);
  const barRef = useCallback((el) => {
    if (!el) return;
    const set = () => {
      rootRef.current?.style.setProperty('--stage-bar-h', el.offsetHeight + 'px');
      document.documentElement.style.setProperty('--stage-bar-lift', el.offsetHeight + 'px'); // the listening dock sits above it
    };
    set();
    new ResizeObserver(set).observe(el);
  }, []);
  const listRef = useRef(null);
  useEffect(() => {
    if (!listOpen) return undefined;
    listRef.current?.querySelector('.is-current')?.scrollIntoView({ block: 'center' });
    const away = (e) => {
      if (!e.target.closest?.('.stage-list, .stage-list-key')) {
        swallowTapRef.current = performance.now(); // this tap only closes the list
        setListOpen(false);
      }
    };
    window.addEventListener('pointerdown', away, true);
    return () => window.removeEventListener('pointerdown', away, true);
  }, [listOpen]);
  useEffect(() => setListOpen(false), [song]);

  // ---- stage notes pill (v1.0.308): a tap opens the notes IN PLACE ----
  const [noteOpen, setNoteOpen] = useState(false);
  const noteRef = useRef(null);
  useEffect(() => setNoteOpen(false), [song]);
  useEffect(() => {
    if (!noteOpen) return undefined;
    const away = (e) => {
      if (noteRef.current?.contains(e.target)) return;
      swallowTapRef.current = performance.now(); // this tap only folds the notes
      setNoteOpen(false);
    };
    const esc = (e) => { if (e.key === 'Escape') { e.stopPropagation(); setNoteOpen(false); } };
    window.addEventListener('pointerdown', away, true);
    window.addEventListener('keydown', esc, true);
    return () => { window.removeEventListener('pointerdown', away, true); window.removeEventListener('keydown', esc, true); };
  }, [noteOpen]);

  // ---- reorder (v1.0.189): drag a row by its grip ----
  const [dragId, setDragId] = useState(null);
  const reorderRef = useRef(onReorder);
  reorderRef.current = onReorder;
  const applyOrder = useCallback((next) => {
    const cur = songsRef.current[idxRef.current]?.id;
    setSongs(next);
    const at = next.findIndex((x) => x.id === cur);
    if (at >= 0) setIdx(at);
  }, []);
  const startDrag = (e, id) => {
    e.preventDefault();
    e.stopPropagation();
    const rowH = e.currentTarget.closest('li')?.offsetHeight || 48;
    let y0 = e.clientY;
    setDragId(id);
    const move = (ev) => {
      const list = songsRef.current;
      const from = list.findIndex((x) => x.id === id);
      const dy = ev.clientY - y0;
      const to = Math.max(0, Math.min(list.length - 1, from + (dy > rowH / 2 ? 1 : dy < -rowH / 2 ? -1 : 0)));
      if (to !== from) {
        const next = [...list];
        const [x] = next.splice(from, 1);
        next.splice(to, 0, x);
        applyOrder(next);
        y0 += (to - from) * rowH;
      }
    };
    const up = () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
      setDragId(null);
      const ids = songsRef.current.map((x) => x.id);
      reorderRef.current?.(ids);
      sendStateRef.current?.();
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
  };

  // ---- controls hide by themselves while the song runs (v1.0.322 + v1.0.324: 5 s; the
  // way iOS's video player and Music's lyrics do): 5 s after the last
  // touch they fade; a tap on the chart brings them back; stopping, the
  // end of a song or any open sheet keeps them up. ----
  const [poke, setPoke] = useState(0);
  // the listening player follows the controls: down to the edge while the
  // control bubble is hidden, back above it when it returns (v1.0.323)
  useEffect(() => {
    const html = document.documentElement;
    html.classList.toggle('stage-perf-bare', !chrome && !mini);
    return () => html.classList.remove('stage-perf-bare');
  }, [chrome, mini]);
  const held = listOpen || details || noteOpen || !!chordPop || !!tap;
  useEffect(() => {
    if (!playing || held) setChrome(true);
  }, [playing, held]);
  useEffect(() => {
    if (!playing || held || !chrome) return undefined;
    const id = setTimeout(() => setChrome(false), 5000);
    return () => clearTimeout(id);
  }, [playing, held, chrome, poke]);
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return undefined;
    // a touch on the controls themselves keeps them up a while longer
    const bump = (e) => {
      if (e.target?.closest?.('.stage-perf-top, .stage-perf-bar, .stage-note')) setPoke((n) => n + 1);
    };
    root.addEventListener('pointerdown', bump, true);
    root.addEventListener('keydown', bump, true);
    return () => {
      root.removeEventListener('pointerdown', bump, true);
      root.removeEventListener('keydown', bump, true);
    };
  }, [!!song]); // eslint-disable-line react-hooks/exhaustive-deps

  // ---- count-in (v1.0.189): one bar at the song's tempo, then the scroll ----
  const [count, setCount] = useState(null); // the beat shown (1..4) or null
  const countRef = useRef(null); // {timers}
  const stopCount = useCallback(() => {
    countRef.current?.timers.forEach(clearTimeout);
    countRef.current = null;
    setCount(null);
  }, []);
  const clickRef = useRef(click);
  clickRef.current = click;
  const tick = (accent) => {
    try {
      const ctx = getAudioContext();
      if (ctx.state !== 'running') ctx.resume();
      const t0 = ctx.currentTime + 0.01;
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.frequency.value = accent ? 2400 : 1800;
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(0.5, t0 + 0.002);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.06);
      o.connect(g).connect(ctx.destination);
      o.start(t0);
      o.stop(t0 + 0.08);
    } catch {
      /* no sound — the numbers still show */
    }
  };
  // `at` = when beat 1 falls (Date.now() clock — the band shares it)
  const startCount = useCallback(
    (tempo, at = Date.now() + 120) => {
      stopCount();
      const beat = 60000 / tempo;
      const timers = [];
      for (let k = 0; k < COUNT_BEATS; k += 1) {
        timers.push(
          setTimeout(() => {
            setCount(k + 1);
            if (clickRef.current) tick(k === 0);
          }, Math.max(0, at + k * beat - Date.now()))
        );
      }
      timers.push(
        setTimeout(() => {
          countRef.current = null;
          setCount(null);
          setPlaying(true);
        }, Math.max(0, at + COUNT_BEATS * beat - Date.now()))
      );
      countRef.current = { timers };
    },
    [stopCount]
  );
  useEffect(() => stopCount, [song, stopCount]);

  // ---- band sync (v1.0.189): one leads, the others follow ----
  // v1.0.201: SharePlay-like — "Start with the band" opens as the leader,
  // "Join" on the band's banner as a follower; on stage: Solo / Join / Lead.
  const [role, setRole] = useState(band ? initialRole : 'off'); // off | lead | follow
  const [people, setPeople] = useState([]);
  const [leader, setLeader] = useState(null); // the leader's name, when heard
  const linkRef = useRef(null);
  const roleRef = useRef(role);
  roleRef.current = role;
  const playingRef = useRef(false);
  const scrollerRef = useRef(null);
  scrollerRef.current = scroller;
  const sendStateRef = useRef(null);
  const followRef = useRef(null);
  const pendingPRef = useRef(null);
  const progress = () => {
    const sc = scrollerRef.current;
    if (!sc) return 0;
    const span = sc.scrollHeight - sc.clientHeight;
    return span > 0 ? sc.scrollTop / span : 0;
  };
  sendStateRef.current = (extra = {}) => {
    if (roleRef.current !== 'lead' || !linkRef.current) return;
    const list = songsRef.current;
    linkRef.current.send({ order: list.map((x) => x.id), song: list[idxRef.current]?.id, playing: playingRef.current, p: progress(), ...extra });
  };
  followRef.current = (msg, name) => {
    if (roleRef.current !== 'follow' || !msg) return;
    if (name) setLeader(name);
    const list = songsRef.current;
    let next = list;
    if (Array.isArray(msg.order)) {
      const byId = new Map(list.map((x) => [x.id, x]));
      const known = msg.order.map((id) => byId.get(id)).filter(Boolean);
      const rest = list.filter((x) => !msg.order.includes(x.id));
      next = [...known, ...rest];
      if (next.some((x, i) => x !== list[i])) applyOrder(next);
    }
    const at = msg.song ? next.findIndex((x) => x.id === msg.song) : -1;
    const moved = at >= 0 && next[at] !== list[idxRef.current];
    if (moved) {
      setIdx(at);
      // the new chart still loads: its place + scroll come when it's drawn
      pendingPRef.current = { p: typeof msg.p === 'number' ? msg.p : 0, playing: !!msg.playing };
      return;
    }
    if (msg.count) {
      startCount(msg.count.bpm, msg.count.at);
      return;
    }
    if (typeof msg.playing === 'boolean' && !countRef.current) setPlaying(msg.playing);
    if (typeof msg.p === 'number') {
      const sc = scrollerRef.current;
      const span = sc ? sc.scrollHeight - sc.clientHeight : 0;
      const h = holdRef.current;
      if (sc && span > 0 && !h.touching && performance.now() >= h.until && Math.abs(progress() - msg.p) > 0.015) sc.scrollTop = msg.p * span;
    }
  };
  useEffect(() => {
    if (!band) return undefined;
    let alive = true;
    let link = null;
    openBandLink(band.id, {
      state: (msg, name) => followRef.current?.(msg, name),
      hello: () => sendStateRef.current?.(),
      people: (list) => alive && setPeople(list),
    })
      .then((l) => {
        if (!alive) return l.close();
        link = l;
        linkRef.current = l;
        l.setRole(roleRef.current, metaRef.current);
        if (roleRef.current === 'follow') l.hello();
        else sendStateRef.current?.();
      })
      .catch(() => {});
    return () => {
      alive = false;
      link?.close();
      linkRef.current = null;
      setPeople([]);
    };
    // one channel while the band's chart is open (also when playing solo:
    // it shows who leads, to join them); a role switch only re-tracks presence
  }, [band?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  // what the band's home screens show about me (only a leader is shown)
  const metaRef = useRef({});
  metaRef.current = { set: setId, song: songs[idx]?.name ?? '', i: idx + 1, n: songs.length };
  useEffect(() => {
    linkRef.current?.setRole(role, metaRef.current);
  }, [role, idx, songs.length]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (role === 'follow') linkRef.current?.hello();
    if (role === 'lead') sendStateRef.current?.();
    if (role !== 'follow') setLeader(null);
  }, [role]);
  // the leader tells the band when the song or the scroll changes, and
  // the position every 2 s while it runs
  useEffect(() => {
    playingRef.current = playing;
    sendStateRef.current?.();
    if (!playing || role !== 'lead') return undefined;
    const iv = setInterval(() => sendStateRef.current?.(), 2000);
    return () => clearInterval(iv);
  }, [playing, song, role]);
  const followers = people.filter((x) => !x.me && x.role === 'follow').length;
  // who leads: the name in their messages, else from presence (a profile
  // with no name = "the leader")
  const leadPerson = people.find((x) => !x.me && x.role === 'lead');
  const leaderName = leader || (leadPerson ? leadPerson.name || t('stage.sync.theLeader') : null);

  // A finger / wheel on the sheet while it scrolls = the reader moves it by
  // hand: the auto-scroll HOLDS (doesn't stop) while the finger is down and
  // the page still glides, then goes on from wherever the reader left it.
  const holdRef = useRef({ touching: false, until: 0 });
  const listOpenRef = useRef(false);
  listOpenRef.current = listOpen;
  const detailsRef = useRef(false);
  detailsRef.current = details;
  useEffect(() => {
    if (!scroller) return undefined;
    const h = holdRef.current;
    const down = (e) => {
      h.touching = true;
      if (e.touches?.length > 1) h.pinch = true; // a zoom, not a move
    };
    const up = (e) => {
      if (e.touches?.length) return;
      h.touching = false;
      h.until = performance.now() + 220;
    };
    const glide = () => {
      // only while held: the auto-scroll's own moves don't count
      if (h.touching || performance.now() < h.until) h.until = Math.max(h.until, performance.now() + 160);
    };
    const wheel = (e) => {
      if (!e.ctrlKey) h.until = performance.now() + 350;
    };
    scroller.addEventListener('touchstart', down, { passive: true });
    scroller.addEventListener('touchend', up, { passive: true });
    scroller.addEventListener('touchcancel', up, { passive: true });
    scroller.addEventListener('scroll', glide, { passive: true });
    scroller.addEventListener('wheel', wheel, { passive: true });
    return () => {
      scroller.removeEventListener('touchstart', down);
      scroller.removeEventListener('touchend', up);
      scroller.removeEventListener('touchcancel', up);
      scroller.removeEventListener('scroll', glide);
      scroller.removeEventListener('wheel', wheel);
    };
  }, [scroller]);

  // Auto-scroll: the whole chart in the song's length.
  useEffect(() => {
    if (!playing || !scroller || along) return undefined;
    let raf;
    let last = performance.now();
    let carry = 0;
    const step = (now) => {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      const h = holdRef.current;
      if (h.touching || now < h.until) {
        carry = 0;
        raf = requestAnimationFrame(step);
        return;
      }
      const span = scroller.scrollHeight - scroller.clientHeight;
      carry += (span / Math.max(20, dur)) * dt;
      const move = Math.floor(carry);
      if (move >= 1) {
        carry -= move;
        const before = scroller.scrollTop;
        scroller.scrollTop = before + move;
        if (scroller.scrollTop <= before) {
          setPlaying(false);
          setAtEnd(true);
          setChrome(true);
          return;
        }
      }
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [playing, scroller, dur, along]);

  // PLAY-ALONG (v1.0.257; user: "a play key on the chart, and when the song
  // ends the next one plays"): the song's YouTube recording plays in the
  // dock and the chart follows ITS time (pause / seek in the player move the
  // chart); at its end "Up next" counts 3 s and the next song loads into the
  // same player. Only when started with this key — Scroll alone (the band
  // on stage) never plays anything by itself.
  const [autoAt, setAutoAt] = useState(null); // ms when the next song starts
  const [autoLeft, setAutoLeft] = useState(0);
  const listening = useSyncExternalStore(subscribeListen, listenNow, listenNow);
  const linkOf = (s) => (s ? sheetPrefs(s.id).link : null);
  const ytLink = (s) => (embedOf(linkOf(s))?.kind === 'youtube' ? linkOf(s) : null);
  const stopAlong = useCallback(() => {
    setAlong(false);
    setAutoAt(null);
    if (listenNow()?.along) closeListen();
    setPlaying(false);
  }, []);
  // × on the dock = the recording stopped
  useEffect(() => {
    if (along && !listening) {
      setAlong(false);
      setAutoAt(null);
      setPlaying(false);
    }
  }, [along, listening]);
  // leaving the stage stops it; while open, the dock knows to sit above the bar
  useEffect(() => {
    const html = document.documentElement;
    html.classList.add('has-stage-perf');
    return () => {
      html.classList.remove('has-stage-perf');
      html.style.removeProperty('--stage-bar-lift');
      // leaving the stage stops the play-along recording, whatever state
      // the key was in (v1.0.268: an old song played on after leaving)
      const cur = listenNow();
      if (alongRef.current || cur?.along || (cur && cur.n === startedRef.current)) closeListen();
    };
  }, []);
  // the player's state -> the chart
  useEffect(() => {
    if (!along) return undefined;
    return onYt((y, prev) => {
      if (!prev || y.state !== prev.state) {
        if (y.state === 1) {
          setPlaying(true);
          setAtEnd(false);
          setAutoAt(null);
        } else if (y.state === 2) setPlaying(false);
        else if (y.state === 0) {
          if (tapRef.current) {
            finishTapRef.current?.();
            setPlaying(false);
            return;
          }
          if (scroller) scroller.scrollTop = scroller.scrollHeight; // the reader at the end
          setPlaying(false);
          setAtEnd(true);
          setChrome(true);
          const nx = songs[idxRef.current + 1];
          if (ytLink(nx)) setAutoAt(Date.now() + 3000);
        }
      }
      if (y.dur > 0 && (!prev || Math.abs(y.dur - prev.dur) > 0.5)) {
        // the recording's length only when the song has none of its own:
        // a length the player set keeps the chart's pace (v1.0.263)
        const d = Math.round(y.dur);
        const s0 = songs[idxRef.current];
        if (s0 && sheetPrefs(s0.id).dur == null) {
          setDur(d);
          setSheetPrefs(s0.id, { dur: d });
        }
      }
    });
  }, [along, songs, scroller]); // eslint-disable-line react-hooks/exhaustive-deps
  // the chart follows the recording's time
  useEffect(() => {
    if (!along || !scroller) return undefined;
    let raf;
    let byHand = false; // the reader moved the sheet while it followed
    let guard = null; // {t, at, playing}: our own seek, until the player reports it
    const timeNow = (now) => {
      if (guard && now - guard.at < 1500) return guard.t + (guard.playing ? (now - guard.at) / 1000 : 0);
      guard = null;
      return ytTime(now);
    };
    const step = (now) => {
      const h = holdRef.current;
      const y = ytInfo();
      const held = h.touching || now < h.until;
      if (held) byHand = true;
      if (!held && y.dur > 0) {
        const span = scroller.scrollHeight - scroller.clientHeight;
        const box = pagesRef.current;
        const tp = tapRef.current;
        const times = syncTimesRef.current;
        const words = box && box.classList.contains('stage-words-box');
        const dur = durRef.current || y.dur;
        let tops = null;
        if (words && (tp || times)) {
          // the lines' tops in the words box (the guide sits at scrollTop)
          const top0 = box.getBoundingClientRect().top;
          tops = [...box.querySelectorAll('[data-li]')].map((el) => el.getBoundingClientRect().top - top0);
        }
        if (h.pinch) {
          h.pinch = false;
          byHand = false;
        }
        if (byHand) {
          // v1.0.267: where the reader left the sheet = where the song goes on
          byHand = false;
          if (!tp && span > 0) {
            const pos = scroller.scrollTop;
            let t;
            if (tops && times?.length) {
              // the line nearest the reading line starts now
              let i = 0;
              for (let k = 0; k < Math.min(tops.length, times.length); k += 1) if (Math.abs(tops[k] - pos) < Math.abs(tops[i] - pos)) i = k;
              t = pos < tops[0] && tops[0] > 0 ? (times[0] * pos) / tops[0] : times[i];
            } else t = (pos / span) * dur;
            t = Math.max(0, Math.min(y.dur - 0.5, t));
            if (Math.abs(t - timeNow(now)) >= 1) {
              ytCommand('seekTo', [t, true]);
              guard = { t, at: now, playing: y.state === 1 };
              reportYt({ time: t });
            }
          }
        }
        if (y.state !== 0) {
          let want;
          if (tops) {
            if (tp) {
              // tapping: the line just tapped at the guide, the next one below it
              const goal = tp.next > 0 ? tops[tp.next - 1] ?? 0 : 0;
              want = scroller.scrollTop + (goal - scroller.scrollTop) * 0.25;
            } else want = posAt(timeNow(now), times, tops, box.offsetHeight);
            want = Math.max(0, Math.min(span, want));
          } else want = Math.max(0, Math.min(1, timeNow(now) / dur)) * span;
          if (Math.abs(scroller.scrollTop - want) >= 0.5) scroller.scrollTop = want;
        }
      }
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [along, scroller]);
  // a new song while playing along: its recording in the same player, or stop
  const firstSongRef = useRef(true);
  const autoNextRef = useRef(false);
  const startedRef = useRef(null); // the Spotify / Apple Music player this stage opened
  useEffect(() => {
    if (firstSongRef.current) {
      firstSongRef.current = false;
      return;
    }
    setAutoAt(null);
    // v1.0.268: only the automatic "Up next" reuses the playing player (no
    // tap to give iOS then); a song the reader picks gets a fresh player,
    // so the old recording can never play on under the new chart
    const auto = autoNextRef.current;
    autoNextRef.current = false;
    if (!alongRef.current) return;
    const l = ytLink(song);
    if (l) openListen(l, song.name, { along: true, reuse: auto });
    else stopAlong();
  }, [song?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  // "Up next" count
  useEffect(() => {
    if (autoAt == null) return undefined;
    const tick = () => {
      const left = autoAt - Date.now();
      if (left <= 0) {
        setAutoAt(null);
        autoNextRef.current = true;
        setIdx((i) => Math.min(songs.length - 1, i + 1));
      } else setAutoLeft(Math.ceil(left / 1000));
    };
    tick();
    const id = setInterval(tick, 200);
    return () => clearInterval(id);
  }, [autoAt, songs.length]);
  const startAlong = () => {
    const l = linkOf(song);
    if (!embedOf(l)) return;
    if (count != null) stopCount();
    if (scroller && (atEnd || scroller.scrollTop > 2)) scroller.scrollTop = 0;
    setAtEnd(false);
    if (embedOf(l).kind === 'youtube') {
      setPlaying(false);
      setAlong(true);
      openListen(l, song.name, { along: true });
    } else {
      // Spotify / Apple Music report nothing: the song plays, the chart
      // scrolls on its own clock
      openListen(l, song.name);
      startedRef.current = listenNow()?.n ?? null;
      setPlaying(true);
    }
  };

  // ---- lyrics timing (v1.0.260) ----
  const say = useCallback((text, action = null) => setFlash({ text, action, n: Date.now() }), []);
  useEffect(() => {
    if (!flash) return undefined;
    const id = setTimeout(() => setFlash(null), flash.action ? 7000 : 2800);
    return () => clearTimeout(id);
  }, [flash]);
  const saveSync = (sync) => {
    setSheetPrefs(song.id, { sync });
    setSyncPref(sync);
  };
  // AUTOMATIC by default (v1.0.304, user: "timing must be automatic by
  // default, by hand only where it can't be"): as soon as a song with words
  // plays along with its recording, LRCLIB's times are matched to its lines
  // — in any view, once per song per session; a failed ASK (offline / server
  // error) is tried again 30 s later or when the line is back; only when
  // the archive has no usable timing is the reader offered the tap sync.
  const [finding, setFinding] = useState(false);
  const triedRef = useRef(new Set());
  const retryAtRef = useRef(0);
  const findSync = useCallback(
    async (manual = false) => {
      if (!song || !keysAll.length) return;
      const id = song.id;
      triedRef.current.add(id);
      const { title, artist } = splitName(song.name);
      setFinding(true);
      const lrc = await fetchLrc(title, artist, ytInfo().dur || sheetPrefs(id).dur || null);
      setFinding(false);
      if (lrc === undefined) {
        // couldn't ask: not "no timing" — try again later
        triedRef.current.delete(id);
        retryAtRef.current = Date.now() + 30000;
        if (manual) say(t('stage.sync.offline'));
        return;
      }
      const times = lrc ? timesFromLrc(keysAll, lrc) : null;
      if (times) {
        const sync = makeSync(keysAll, times, 'lrclib');
        setSheetPrefs(id, { sync });
        setSyncPref(sync);
        say(t('stage.sync.found'));
      } else say(t('stage.sync.none'), wordsMode ? 'tap' : null);
    },
    [song, keysAll, say, t]
  );
  useEffect(() => {
    if (!along || syncPref || !keysAll.length || !song) return undefined;
    // wait for the recording's length (it picks the right version)
    const go = () => {
      if (ytInfo().dur > 0 && !triedRef.current.has(song.id) && Date.now() >= retryAtRef.current) findSync(false);
    };
    go();
    const off = onYt(go);
    const back = () => {
      retryAtRef.current = 0;
      go();
    };
    window.addEventListener('online', back);
    return () => {
      off?.();
      window.removeEventListener('online', back);
    };
  }, [along, syncPref, keysAll, song, findSync]);
  // by hand: the recording plays, a tap as each line starts
  const startTap = () => {
    if (!keysW.length) return;
    setDetails(false);
    const off = Number(syncPref?.off) || 0;
    const base = syncTimes ? syncTimes.map((x) => x - off) : keysW.map(() => null);
    setTap({ base, marks: keysW.map(() => null), next: 0 });
    if (scroller) scroller.scrollTop = 0;
    if (along) {
      ytCommand('seekTo', [0, true]);
      ytCommand('playVideo');
    } else startAlong();
  };
  const markNow = () => {
    const tp = tapRef.current;
    if (!tp) return;
    const marks = tp.marks.slice();
    marks[tp.next] = ytTime();
    const next = tp.next + 1;
    setTap({ ...tp, marks, next });
    if (next >= keysW.length) setTimeout(() => finishTapRef.current?.(), 0);
  };
  const tapFrom = (i) => {
    const tp = tapRef.current;
    if (!tp) return;
    const back = tp.marks[i - 1] ?? tp.base[i - 1] ?? 0;
    ytCommand('seekTo', [Math.max(0, back - 1), true]);
    ytCommand('playVideo');
    setTap({ ...tp, next: i });
  };
  const undoTap = () => {
    const tp = tapRef.current;
    if (!tp || tp.next === 0) return;
    tapFrom(tp.next - 1);
  };
  const finishTap = () => {
    const tp = tapRef.current;
    if (!tp) return;
    setTap(null);
    const tapped = tp.marks.filter((x) => x != null).length;
    if (tapped < 2) return;
    // lines tapped now win; the rest keep their earlier times; never back in time
    const merged = tp.marks.map((m, i) => (m != null ? m : tp.base[i]));
    const times = fillTimes(merged, dur);
    saveSync(makeSync(keysW, times, 'tap'));
    say(t('stage.sync.saved'));
  };
  const finishTapRef = useRef(null);
  finishTapRef.current = finishTap;
  const markNowRef = useRef(null);
  markNowRef.current = markNow;
  const undoTapRef = useRef(null);
  undoTapRef.current = undoTap;
  const nudgeSync = (d) => {
    if (!syncPref) return;
    const off = Math.max(-5, Math.min(5, Math.round(((Number(syncPref.off) || 0) + d) * 10) / 10));
    saveSync({ ...syncPref, off });
  };
  // while tapping, the line to tap next is marked
  useEffect(() => {
    const box = pagesRef.current;
    if (!box) return undefined;
    box.querySelectorAll('.stage-w-line.is-tapnext').forEach((el) => el.classList.remove('is-tapnext'));
    if (tap) box.querySelector(`[data-li="${tap.next}"]`)?.classList.add('is-tapnext');
    return undefined;
  }, [tap?.next, !!tap]); // eslint-disable-line react-hooks/exhaustive-deps
  // a tap on a line while tapping = sync again from that line
  useEffect(() => {
    if (!tap || !scroller) return undefined;
    const onClick = (e) => {
      const el = e.target?.closest?.('[data-li]');
      if (el) tapFrom(Number(el.dataset.li));
    };
    scroller.addEventListener('click', onClick);
    return () => scroller.removeEventListener('click', onClick);
  }, [!!tap, scroller]); // eslint-disable-line react-hooks/exhaustive-deps

  // The reader at the bottom = the song is done (also when scrolled by hand).
  useEffect(() => {
    if (!scroller) return undefined;
    const on = () => setAtEnd(scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - 4);
    scroller.addEventListener('scroll', on, { passive: true });
    return () => scroller.removeEventListener('scroll', on);
  }, [scroller]);

  // A page down / up; past the last page = the next song (page-turn pedals).
  const turn = useCallback(
    (d) => {
      if (!scroller) return;
      const step = scroller.clientHeight * 0.85;
      const end = scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - 4;
      if (d > 0 && end) {
        if (idx < songs.length - 1) goSong(1);
        return;
      }
      if (d < 0 && scroller.scrollTop <= 2) {
        if (idx > 0) goSong(-1);
        return;
      }
      scroller.scrollBy({ top: d * step, behavior: 'smooth' });
    },
    [scroller, idx, songs.length, goSong]
  );

  useEffect(() => {
    const onKey = (e) => {
      if (e.target?.closest?.('input, select, textarea')) return;
      if (tapRef.current) {
        if (e.key === ' ' || e.key === 'Enter') {
          e.preventDefault();
          markNowRef.current?.();
        } else if (e.key === 'Backspace') {
          e.preventDefault();
          undoTapRef.current?.();
        } else if (e.key === 'Escape') setTap(null);
        return;
      }
      if (['ArrowDown', 'PageDown', 'ArrowRight'].includes(e.key)) {
        e.preventDefault();
        turn(1);
      } else if (['ArrowUp', 'PageUp', 'ArrowLeft'].includes(e.key)) {
        e.preventDefault();
        turn(-1);
      } else if (e.key === ' ') {
        e.preventDefault();
        toggleRef.current?.();
      } else if (e.key === '+' || e.key === '=') {
        e.preventDefault();
        zoomTo(zoomRef.current + 0.25);
      } else if (e.key === '-' || e.key === '_') {
        e.preventDefault();
        zoomTo(zoomRef.current - 0.25);
      } else if (e.key === 'Escape') {
        if (listOpenRef.current) setListOpen(false);
        else if (detailsRef.current) setDetails(false);
        else onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [turn, onClose, zoomTo]);

  // Touch: a sideways swipe changes the song;
  // a tap (no move) shows / hides the controls.
  useEffect(() => {
    if (!scroller) return undefined;
    let start = null;
    const down = (e) => {
      if (e.touches && e.touches.length > 1) return;
      if (e.touches) pinchedRef.current = false;
      const p = e.touches?.[0] ?? e;
      start = { x: p.clientX, y: p.clientY, t: performance.now() };
    };
    const up = (e) => {
      if (!start) return;
      if (e.touches?.length) return; // a finger is still down
      if (pinchedRef.current) {
        start = null;
        return;
      }
      const p = e.changedTouches?.[0] ?? e;
      const dx = p.clientX - start.x;
      const dy = p.clientY - start.y;
      const dt = performance.now() - start.t;
      start = null;
      const wide = scroller.scrollWidth > scroller.clientWidth + 2; // zoomed: sideways = pan
      if (!wide && Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 1.6 && dt < 700) {
        goSong(dx < 0 ? 1 : -1);
        return;
      }
      if (performance.now() - swallowTapRef.current < 700) return;
      if (e.target?.closest?.('[data-chord]')) return; // a chord opens its picture instead
      if (Math.abs(dx) < 8 && Math.abs(dy) < 8 && dt < 400 && !tapRef.current) setChrome((v) => !v);
    };
    scroller.addEventListener('touchstart', down, { passive: true });
    scroller.addEventListener('touchend', up, { passive: true });
    scroller.addEventListener('mousedown', down);
    scroller.addEventListener('mouseup', up);
    return () => {
      scroller.removeEventListener('touchstart', down);
      scroller.removeEventListener('touchend', up);
      scroller.removeEventListener('mousedown', down);
      scroller.removeEventListener('mouseup', up);
    };
  }, [scroller, goSong]);

  const changeDur = (d) => {
    const v = Math.max(30, Math.min(900, dur + d));
    setDur(v);
    setSheetPrefs(song.id, { dur: v });
  };
  const changeTr = (d) => {
    const v = ((tr + d + 18) % 12) - 6; // -5 .. +6
    setTr(v);
    setSheetPrefs(song.id, { tr: v });
  };
  // at the end, Scroll starts the chart again from the top
  // with a tempo, Scroll from the top counts one bar in first (v1.0.189)
  const toggleScroll = () => {
    if (along) {
      setAutoAt(null);
      if (playing) ytCommand('pauseVideo');
      else {
        if (ytInfo().state === 0 || atEnd) ytCommand('seekTo', [0, true]);
        ytCommand('playVideo');
      }
      return;
    }
    if (count != null) {
      stopCount();
      sendStateRef.current?.({ playing: false });
      return;
    }
    if (!playing && atEnd && scroller) {
      scroller.scrollTop = 0;
      setAtEnd(false);
    }
    if (!playing && bpm && scroller && (scroller.scrollTop <= 2 || atEnd)) {
      const at = Date.now() + 250;
      if (clickRef.current) getAudioContext().resume?.();
      startCount(bpm, at);
      sendStateRef.current?.({ count: { bpm, at } });
      return;
    }
    setPlaying((v) => !v);
  };
  const toggleRef = useRef(null);
  toggleRef.current = toggleScroll;
  const changeBpm = (v) => {
    const n = v == null ? null : Math.max(30, Math.min(300, Math.round(v)));
    setBpm(n);
    setSheetPrefs(song.id, { bpm: n });
  };
  const saveNote = (v) => {
    const clean = v.slice(0, 300);
    setNote(clean);
    setSheetPrefs(song.id, { note: clean });
  };
  const toggleClick = () => {
    setClick((v) => {
      writeFlag(CLICK_KEY, !v);
      return !v;
    });
  };
  const toggleNight = () => {
    setNight((v) => {
      writeFlag(NIGHT_KEY, !v);
      return !v;
    });
  };
  const toggleMini = () => {
    setMini((v) => {
      writeFlag(MINI_KEY, !v);
      return !v;
    });
  };
  const zoomPct = Math.round(zoom * 100);
  const chooseView = (v) => {
    try {
      localStorage.setItem(singer ? SINGER_VIEW_KEY : VIEW_KEY, v);
    } catch {
      /* private mode */
    }
    setViewTick((n) => n + 1);
  };
  const changeStart = (m) => {
    setStartNote(m);
    setSheetPrefs(song.id, { start: m });
  };
  const hearStart = () => {
    if (startNote == null) return;
    try {
      preparePiano();
      getAudioContext().resume?.();
      playPianoNote(startNote + tr);
    } catch {
      /* no sound */
    }
  };
  const viewOptions = [
    ...(hasPdf ? [{ value: 'chart', label: t('stage.view.chart') }] : []),
    ...(lyrics.trim() ? [{ value: 'words', label: t('stage.view.words') }, { value: 'wordsChords', label: t('stage.view.wordsChords') }] : []),
  ];

  const next = songs[idx + 1];
  const keyName = songKey ? keyNameOf(songKey) : hasChords ? keyOf(firstChord, tr) : null;
  const dir = lang === 'he' ? 'rtl' : 'ltr';

  if (!song) return null;

  // play along with the song's recording (both bar sizes)
  const alongKey = hasListenHost() && role === 'off' && embedOf(linkOf(song)) && (
      <button
        type="button"
        className={'stage-key is-round stage-along-key' + (along || listening?.along ? ' is-on' : '')}
        onClick={() => (along ? stopAlong() : startAlong())}
        aria-pressed={along}
        aria-label={along ? t('stage.along.stop') : t('stage.along.play')}
        title={along ? t('stage.along.stop') : t('stage.along.play')}
      >
        <Icon d="M3 14v-2a9 9 0 0 1 18 0v2M3 14a2 2 0 0 1 2-2h1v7H5a2 2 0 0 1-2-2zM21 14a2 2 0 0 0-2-2h-1v7h1a2 2 0 0 0 2-2z" size={18} />
      </button>
  );

  return createPortal(
    <div className={'stage-perf' + (isWords ? ' is-words' : '') + (night ? ' is-night' : '') + (chrome ? '' : ' is-bare') + (bpm || note ? ' has-note' : '')} role="dialog" aria-label={song.name} dir={dir} ref={rootRef}>
      {chordPop && (
        <ChordPop
          key={chordPop.chord}
          chord={chordPop.chord}
          anchor={chordPop.anchor}
          defaultInst={chordInstFor(myRoles(cloud, rec?.band ?? null), appInstrument)}
          songKey={songKey}
          dir={dir}
          t={t}
          onClose={() => {
            setChordPop(null);
            swallowTapRef.current = performance.now(); // that tap only closes the picture
          }}
        />
      )}
      <div className="stage-perf-scroll" ref={setScroller} dir="ltr" onClick={openChord} onKeyDown={chordKey}>
        {error && <p className="stage-perf-msg">{t(song.missing ? 'stage.missing' : 'stage.error')}</p>}
        {!error && !ready && <p className="stage-perf-msg">{t('stage.loading')}</p>}
        {isWords && (
          <>
            <div className="stage-words-box" ref={pagesRef} style={{ '--w-zoom': zoom }}>
              <Words sections={sectionsW} chords={mode === 'wordsChords'} tr={tr} flats={flats} dir={dir} t={t} />
            </div>
            <div className="stage-words-end" aria-hidden="true" />
          </>
        )}
        {mode === 'chart' && doc && (
          <div className="stage-perf-pages" ref={pagesRef}>
          {sizes.map((s, i) => (
            <Page key={song.id + ':' + i} doc={doc} index={i} size={s} width={width} root={scroller}>
              {chords?.[i]?.length > 0 && (
                <div className="stage-chords">
                  {chords[i].map((c, k) => (
                    <span
                      key={k}
                      className={'stage-chord' + (tr === 0 ? ' is-hit' : '')}
                      data-chord={transposeChord(c.text, tr, flats)}
                      role="button"
                      style={{
                        left: `${c.left * 100}%`,
                        top: `${c.top * 100}%`,
                        minWidth: `${c.w * 100}%`,
                        height: `${c.h * 100}%`,
                        fontSize: `${c.font * width}px`,
                      }}
                    >
                      {transposeChord(c.text, tr, flats)}
                    </span>
                  ))}
                </div>
              )}
            </Page>
          ))}
          </div>
        )}
      </div>

      <div className={'stage-guide' + (playing && !isWords ? ' is-on' : '')} aria-hidden="true">
        <div className="stage-guide-dim" ref={dimRef} />
        <div className="stage-guide-line" ref={lineRef} />
      </div>

      {zoomShown && (
        <div className="stage-zoom-badge glass" aria-live="polite">
          {zoomPct}%
        </div>
      )}

      {/* Controls hidden (v1.0.328): the first touch only brings them back —
          the way iOS's video player works — it never scrolls the chart,
          opens a chord or seeks the song. Under the folded bubble / dock. */}
      {(!chrome || waking) && !tap && (
        <div
          className="stage-perf-wake"
          aria-hidden="true"
          onPointerDown={(e) => {
            e.preventDefault();
            e.stopPropagation();
            swallowTapRef.current = performance.now();
            setChrome(true);
            // stay through the whole touch: the click that follows must not
            // reach the chord / key that is under the finger
            setWaking(true);
            clearTimeout(wakeTimer.current);
            wakeTimer.current = setTimeout(() => setWaking(false), 450);
          }}
          onClick={(e) => e.stopPropagation()}
          onWheel={() => setChrome(true)}
        />
      )}

      <header className="stage-perf-top glass" dir={dir}>
        <div className={'stage-top-fill' + (started ? ' is-on' : '')} ref={progRef} aria-hidden="true" />
        <button type="button" className="stage-key is-round" onClick={onClose} aria-label={t('stage.close')} title={t('stage.close')}>
          <Icon d="M6 6l12 12M18 6L6 18" size={18} />
        </button>
        <button type="button" className="stage-perf-title" onClick={() => setDetails(true)} aria-label={t('stage.details')} title={t('stage.details')}>
          <strong dir="auto">{song.name}</strong>
          <span>
            {role === 'lead' ? t('stage.sync.leadShort', { n: followers }) + ' · ' : role === 'follow' ? (leaderName ? t('stage.sync.followShort', { name: leaderName }) : t('stage.sync.waiting')) + ' · ' : ''}
            {songs.length > 1 ? t('stage.of', { i: idx + 1, n: songs.length }) + ' · ' : ''}
            <bdi>{next ? t('stage.next', { name: next.name }) : songs.length > 1 ? t('stage.last') : ''}</bdi>
          </span>
        </button>
        <PerformerRecKey song={song} t={t} />
        {songs.length > 1 && (
          <button
            type="button"
            className={'stage-key is-round stage-list-key' + (listOpen ? ' is-on' : '')}
            onClick={() => setListOpen((v) => !v)}
            aria-expanded={listOpen}
            aria-label={t('stage.setlist')}
            title={t('stage.setlist')}
          >
            <Icon d="M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01" size={18} />
          </button>
        )}
        {isWords ? (
          // the words are already light on black: the singer's first note
          // takes Night's place
          startNote != null && (
            <button type="button" className="stage-key stage-start-key" onClick={hearStart} aria-label={t('stage.start.title') + ' ' + noteLabel(startNote + tr, flats)} title={t('stage.start.title')}>
              <Icon d="M9 18V5l11-2v13M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0zM20 16a3 3 0 1 1-6 0 3 3 0 0 1 6 0z" size={15} />
              <span dir="ltr">{noteLabel(startNote + tr, flats)}</span>
            </button>
          )
        ) : (
          <button type="button" className={'stage-key is-round' + (night ? ' is-on' : '')} onClick={toggleNight} aria-pressed={night} aria-label={t('stage.night')} title={t('stage.night')}>
            <Icon d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" size={18} />
          </button>
        )}
      </header>

      {(bpm || note) && (
        <div ref={noteRef} className={'stage-note glass' + (noteOpen ? ' is-open' : '')} dir={dir}>
          <button
            type="button"
            className="stage-note-main"
            onClick={() => note && setNoteOpen((v) => !v)}
            aria-expanded={note ? noteOpen : undefined}
            aria-label={note ? t('stage.notes') : undefined}
          >
            {bpm && (
              <span className="stage-note-bpm">
                <span className={'stage-beat' + (playing || count != null ? ' is-on' : '')} style={{ animationDuration: `${60 / bpm}s` }} aria-hidden="true" />
                {bpm}
              </span>
            )}
            {note && <span className="stage-note-text" dir="auto">{note}</span>}
          </button>
          {noteOpen && note && (
            <div className="stage-note-foot">
              <button
                type="button"
                className="stage-note-edit"
                onClick={() => { setNoteOpen(false); setDetails(true); }}
              >
                {t('stage.edit')}
              </button>
            </div>
          )}
        </div>
      )}

      {count != null && (
        <div className="stage-count" aria-live="assertive">
          <span key={count} className="stage-count-num">
            {count}
          </span>
        </div>
      )}

      {details && (
        <div className="stage-sheet-scrim" onPointerDown={(e) => e.target === e.currentTarget && setDetails(false)}>
          <div className="stage-details glass" role="dialog" aria-label={t('stage.details')} dir={dir}>
            <div className="stage-list-head">
              <strong dir="auto">{song.name}</strong>
              <button type="button" className="stage-done" onClick={() => setDetails(false)}>
                {t('stage.done')}
              </button>
            </div>
            {viewOptions.length > 1 && (
              <div className="stage-field is-col">
                <span className="stage-field-label">{t('stage.view.title')}</span>
                <Segmented options={viewOptions} value={mode} onChange={chooseView} ariaLabel={t('stage.view.title')} className="stage-view-seg" />
                {singer && <small className="stage-view-note">{t('stage.view.singerNote')}</small>}
              </div>
            )}
            {songKey && (
              <ImproviseBox
                t={t}
                lang={lang}
                songKey={songKey}
                autoKey={autoKey}
                keyFix={keyFix}
                tr={tr}
                tokens={keyTokens}
                sections={lyricSecs}
                flats={flats}
                onFix={(v) => {
                  setKeyFix(v);
                  setSheetPrefs(song.id, { keyFix: v });
                }}
              />
            )}
            <div className="stage-field">
              <span className="stage-field-label">
                {t('stage.start.title')}
                <small>{t('stage.start.sub')}</small>
              </span>
              <span className="stage-start-ctl">
                <Select value={startNote ?? ''} onChange={(e) => changeStart(e.target.value === '' ? null : Number(e.target.value))} aria-label={t('stage.start.title')}>
                  <option value="">—</option>
                  {Array.from({ length: 49 }, (_, i) => 36 + i).map((m) => (
                    <option key={m} value={m}>
                      {noteLabel(m, flats)}
                    </option>
                  ))}
                </Select>
                <button type="button" className="stage-key is-text" onClick={hearStart} disabled={startNote == null}>
                  {t('stage.start.hear')}
                </button>
              </span>
            </div>
            {tr !== 0 && startNote != null && <p className="stage-field-hint">{t('stage.start.moved', { note: noteLabel(startNote + tr, flats) })}</p>}
            <div className="stage-field">
              <span className="stage-field-label">{t('stage.ly.row')}</span>
              <button type="button" className="stage-key is-text" onClick={() => setEditWords(true)}>
                {lyrics.trim() ? t('stage.ly.editShort') : t('stage.ly.addShort')}
              </button>
            </div>
            {lyrics.trim() && keysW.length > 0 && (
              <div className="stage-sync-box">
                <div className="stage-field">
                  <span className="stage-field-label">{t('stage.sync.row')}</span>
                  <span className="stage-sync-state">
                    {finding ? t('stage.sync.finding') : syncPref ? t(syncPref.src === 'tap' ? 'stage.sync.byYou' : 'stage.sync.auto') : t('stage.sync.notSet')}
                  </span>
                </div>
                {ytLink(song) ? (
                  <>
                    <div className="stage-sync-actions">
                      <button type="button" className="stage-key is-text" onClick={startTap}>
                        {t('stage.sync.tap')}
                      </button>
                      <button type="button" className="stage-key is-text" onClick={() => findSync(true)} disabled={finding}>
                        {t('stage.sync.find')}
                      </button>
                      {syncPref && (
                        <button type="button" className="stage-key is-text is-danger" onClick={() => saveSync(null)}>
                          {t('stage.sync.clear')}
                        </button>
                      )}
                    </div>
                    {syncPref && (
                      <div className="stage-field">
                        <span className="stage-field-label">{t('stage.sync.shift')}</span>
                        <span className="stage-stepper">
                          <button type="button" className="stage-key is-small" onClick={() => nudgeSync(-0.2)} aria-label={t('stage.sync.earlier')}>
                            −
                          </button>
                          <span className="stage-stepper-val" dir="ltr">
                            {(Number(syncPref.off) || 0) > 0 ? '+' : ''}
                            {(Number(syncPref.off) || 0).toFixed(1)} s
                          </span>
                          <button type="button" className="stage-key is-small" onClick={() => nudgeSync(0.2)} aria-label={t('stage.sync.later')}>
                            +
                          </button>
                        </span>
                      </div>
                    )}
                    <p className="stage-field-hint">{t(isWords ? 'stage.sync.hint' : 'stage.sync.wordsOnly')}</p>
                  </>
                ) : (
                  <p className="stage-field-hint">{t('stage.sync.needsLink')}</p>
                )}
              </div>
            )}
            <div className="stage-field">
              <span className="stage-field-label">{t('stage.tempo')}</span>
              <span className="stage-stepper">
                <button type="button" className="stage-key is-small" onClick={() => changeBpm((bpm ?? 100) - 1)} aria-label={t('stage.slower')}>
                  −
                </button>
                <input
                  className="stage-bpm-input"
                  type="number"
                  inputMode="numeric"
                  min="30"
                  max="300"
                  placeholder="—"
                  value={bpm ?? ''}
                  onChange={(e) => changeBpm(e.target.value === '' ? null : Number(e.target.value) || null)}
                  aria-label={t('stage.tempo')}
                />
                <button type="button" className="stage-key is-small" onClick={() => changeBpm((bpm ?? 99) + 1)} aria-label={t('stage.faster')}>
                  +
                </button>
              </span>
            </div>
            <p className="stage-field-hint">{bpm ? t('stage.tempoOn') : t('stage.tempoHint')}</p>
            <label className="stage-field is-col">
              <span className="stage-field-label">{t('stage.notes')}</span>
              <textarea className="stage-notes-input" dir="auto" rows={3} maxLength={300} value={note} placeholder={t('stage.notesHint')} onChange={(e) => saveNote(e.target.value)} />
            </label>
            {openNotes.length > 0 && (
              <div className="stage-field is-col">
                <span className="stage-field-label">{t('stage.sp.notes')}</span>
                <ul className="stage-open-notes">
                  {openNotes.slice(0, 6).map((n) => (
                    <li key={n.id} dir="auto">
                      {n.body}
                      {n.byName ? <small> · {n.byName}</small> : null}
                    </li>
                  ))}
                </ul>
              </div>
            )}
            <div className="stage-field">
              <span className="stage-field-label">{t('stage.click')}</span>
              <button type="button" role="switch" aria-checked={click} className={'stage-switch' + (click ? ' is-on' : '')} onClick={toggleClick} aria-label={t('stage.click')}>
                <span />
              </button>
            </div>
          </div>
        </div>
      )}

      {editWords && (
        <LyricsSheet
          songId={song.id}
          text={lyrics}
          hasPdf={hasPdf}
          onClose={() => setEditWords(false)}
          onSave={async ({ text, start }) => {
            setEditWords(false);
            await setSheetLyrics(song.id, text);
            setRec((r) => ({ ...(r ?? {}), lyrics: text }));
            if (start != null && startNote == null) changeStart(start);
            if (text.trim() && !hasPdf) chooseView(viewPref === 'chart' ? 'wordsChords' : viewPref);
          }}
        />
      )}

      {listOpen && (
        <div className="stage-list glass" ref={listRef} role="dialog" aria-label={t('stage.setlist')} dir={dir}>
          <div className="stage-list-head">
            <strong>{t('stage.setlist')}</strong>
            <span>{t('stage.of', { i: idx + 1, n: songs.length })}</span>
          </div>
          {band && (
            <div className="stage-sync">
              <p className="stage-sync-text">
                {role === 'lead'
                  ? t('stage.sync.leadText', { n: followers })
                  : role === 'follow'
                    ? leaderName
                      ? t('stage.sync.followText', { name: leaderName })
                      : t('stage.sync.waitText')
                    : leadPerson
                      ? t('stage.sync.canJoin', { name: leadPerson.name || t('stage.band.someone') })
                      : t('stage.sync.offText', { band: band.name })}
              </p>
              {role === 'off' && leadPerson && (
                <button type="button" className="stage-key is-text is-go" onClick={() => setRole('follow')}>
                  {t('stage.sync.join')}
                </button>
              )}
              {role === 'off' && !leadPerson && (
                <button type="button" className="stage-key is-text is-go" onClick={() => setRole('lead')}>
                  {t('stage.sync.lead')}
                </button>
              )}
              {role !== 'off' && (
                <button type="button" className="stage-key is-text" onClick={() => setRole('off')}>
                  {role === 'lead' ? t('stage.sync.stop') : t('stage.sync.solo')}
                </button>
              )}
            </div>
          )}
          <ol className="stage-list-rows">
            {songs.map((s, i) => (
              <li key={s.id} className={dragId === s.id ? 'is-drag' : ''}>
                <button
                  type="button"
                  className={'stage-list-row' + (i === idx ? ' is-current' : '') + (i < idx ? ' is-done' : '')}
                  onClick={() => (i === idx ? setListOpen(false) : goTo(i))}
                  aria-current={i === idx ? 'true' : undefined}
                >
                  <span className="stage-list-num">
                    {i === idx ? <Icon d="M7 4.5v15l13-7.5z" size={12} fill /> : i + 1}
                  </span>
                  <span className="stage-list-name" dir="auto">
                    {s.name}
                  </span>
                  {sheetPrefs(s.id).dur && <span className="stage-list-dur">{fmtDur(sheetPrefs(s.id).dur)}</span>}
                </button>
                {songs.length > 1 && role !== 'follow' && (
                  <span className="stage-list-grip" onPointerDown={(e) => startDrag(e, s.id)} role="button" aria-label={t('stage.drag')} title={t('stage.drag')}>
                    <Icon d="M5 9h14M5 15h14" size={18} />
                  </span>
                )}
              </li>
            ))}
          </ol>
        </div>
      )}

      {band && !listOpen && !(atEnd && !playing && songs.length > 1) && (role === 'follow' || (role === 'off' && leadPerson)) && (
        <div className="stage-sync-pill glass" dir={dir} role="status">
          <span className={'stage-sync-dot' + (role === 'follow' && leaderName ? ' is-on' : '')} aria-hidden="true" />
          <span className="stage-sync-pill-text">
            {role === 'follow' ? (leaderName ? t('stage.sync.followShort', { name: leaderName }) : t('stage.sync.waiting')) : t('stage.sync.leads', { name: leader || leadPerson?.name || t('stage.band.someone') })}
          </span>
          <button type="button" className="stage-key is-text" onClick={() => setRole(role === 'follow' ? 'off' : 'follow')}>
            {role === 'follow' ? t('stage.sync.solo') : t('stage.sync.join')}
          </button>
        </div>
      )}

      {atEnd && !playing && songs.length > 1 && (
        <div className="stage-endcard glass" dir={dir} role="status">
          <div className="stage-endcard-text">
            <small>{next ? (autoAt != null ? t('stage.along.in', { n: autoLeft }) : t('stage.upNext')) : t('stage.setDone')}</small>
            <strong dir="auto">{next ? next.name : t('stage.setDoneText')}</strong>
          </div>
          {next && autoAt != null && (
            <button type="button" className="stage-key is-plain" onClick={() => setAutoAt(null)}>
              <span>{t('stage.along.cancel')}</span>
            </button>
          )}
          {next ? (
            <button type="button" className="stage-key is-primary" onClick={() => goSong(1)}>
              <span>{t('stage.nextBtn')}</span>
            </button>
          ) : (
            <button type="button" className="stage-key is-primary" onClick={onClose}>
              <span>{t('stage.finish')}</span>
            </button>
          )}
        </div>
      )}

      {flash && (
        <div key={flash.n} className={'stage-flash glass' + (flash.action ? ' has-action' : '')} role="status" dir={dir}>
          <span>{flash.text}</span>
          {flash.action === 'tap' && (
            <button
              type="button"
              className="stage-flash-act"
              onClick={(e) => {
                e.stopPropagation();
                setFlash(null);
                startTap();
              }}
            >
              {t('stage.sync.tap')}
            </button>
          )}
        </div>
      )}

      {tap ? (
        <div className="stage-perf-bar stage-tapbar glass" dir={dir} ref={barRef}>
          <button type="button" className="stage-key is-round is-quiet" onClick={() => setTap(null)} aria-label={t('stage.sync.cancel')} title={t('stage.sync.cancel')}>
            <Icon d="M6 6l12 12M18 6L6 18" size={18} />
          </button>
          <span className="stage-tap-text">
            <strong>{tap.next < keysW.length ? t('stage.sync.tapHint') : t('stage.sync.allDone')}</strong>
            <small>
              {t('stage.sync.count', { i: Math.min(tap.next + 1, keysW.length), n: keysW.length })}
              <span className="stage-tap-fix"> · {t('stage.sync.fix')}</span>
            </small>
          </span>
          <button type="button" className="stage-key is-round" onClick={undoTap} disabled={tap.next === 0} aria-label={t('stage.sync.undo')} title={t('stage.sync.undo')}>
            <Icon d="M9 14L4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3" size={18} />
          </button>
          <button type="button" className="stage-key is-primary stage-tap-now" onClick={markNow} disabled={tap.next >= keysW.length}>
            <span>{t('stage.sync.now')}</span>
          </button>
          <button type="button" className="stage-key is-plain" onClick={finishTap}>
            <span>{t('stage.sync.done')}</span>
          </button>
        </div>
      ) : mini ? (
        <div className="stage-perf-bar is-mini glass" dir="ltr" ref={barRef}>
          <button type="button" className={'stage-key is-round is-primary' + (playing ? ' is-on' : '')} onClick={toggleScroll} aria-label={playing ? t('stage.pause') : t('stage.scroll')} title={playing ? t('stage.pause') : t('stage.scroll')}>
            {playing ? <Icon d="M8 5v14M16 5v14" size={16} /> : <Icon d="M7 4.5v15l13-7.5z" size={16} fill />}
          </button>
          {started && (
            <span className="stage-left" aria-label={t('stage.left')}>
              {leftText}
            </span>
          )}
          {alongKey}
          <button type="button" className="stage-key is-round is-quiet" onClick={toggleMini} aria-label={t('stage.expand')} title={t('stage.expand')}>
            <Icon d="M6 15l6-6 6 6" size={18} />
          </button>
        </div>
      ) : (
      <div className="stage-perf-bar glass" dir="ltr" ref={barRef}>
        <div className="stage-group">
        <button type="button" className="stage-key is-round is-quiet" onClick={toggleMini} aria-label={t('stage.collapse')} title={t('stage.collapse')}>
          <Icon d="M6 9l6 6 6-6" size={18} />
        </button>
        <button type="button" className="stage-key is-round" onClick={() => goSong(-1)} disabled={idx <= 0} aria-label={t('stage.prevSong')} title={t('stage.prevSong')}>
          <Icon d="M15 5l-7 7 7 7" />
        </button>
        <button type="button" className={'stage-key is-primary' + (playing ? ' is-on' : '')} onClick={toggleScroll}>
          {playing ? <Icon d="M8 5v14M16 5v14" size={16} /> : <Icon d="M7 4.5v15l13-7.5z" size={16} fill />}
          <span>{playing ? t('stage.pause') : along ? t('stage.along.resume') : t('stage.scroll')}</span>
        </button>
        {started && (
          <span className="stage-left" aria-label={t('stage.left')}>
            {leftText}
          </span>
        )}
        <button type="button" className={'stage-key is-round' + (atEnd && next ? ' is-ready' : '')} onClick={() => goSong(1)} disabled={!next} aria-label={t('stage.nextSong')} title={t('stage.nextSong')}>
          <Icon d="M9 5l7 7-7 7" />
        </button>
        {alongKey}
        </div>
        <div className="stage-group">
        <span className="stage-stepper" title={t('stage.lengthHint')}>
          <button type="button" className="stage-key is-small" onClick={() => changeDur(-10)} aria-label={t('stage.shorter')}>
            −
          </button>
          <span className="stage-stepper-val" aria-label={t('stage.length')}>
            <small>{t('stage.length')}</small>
            {fmtDur(dur)}
          </span>
          <button type="button" className="stage-key is-small" onClick={() => changeDur(10)} aria-label={t('stage.longer')}>
            +
          </button>
        </span>
        <span className={'stage-stepper' + (hasChords ? '' : ' is-off')} title={hasChords ? '' : t('stage.noChords')}>
          <button type="button" className="stage-key is-small" onClick={() => changeTr(-1)} disabled={!hasChords} aria-label={t('stage.keyDown')}>
            −
          </button>
          <span className="stage-stepper-val">
            <small>{t('stage.key')}</small>
            {chords === null && mode === 'chart' ? '…' : hasChords ? (
              <>
                {keyName}
                {tr !== 0 && <em>{tr > 0 ? `+${tr}` : tr}</em>}
              </>
            ) : (
              '—'
            )}
          </span>
          <button type="button" className="stage-key is-small" onClick={() => changeTr(1)} disabled={!hasChords} aria-label={t('stage.keyUp')}>
            +
          </button>
        </span>
        <span className="stage-stepper" title={t('stage.zoomHint')}>
          <button type="button" className="stage-key is-small" onClick={() => zoomTo(zoom - (isWords ? 0.1 : 0.25))} disabled={zoom <= (isWords ? WZOOM_MIN : ZOOM_MIN)} aria-label={t('stage.zoomOut')}>
            −
          </button>
          <span className="stage-stepper-val">
            <small>{t('stage.zoom')}</small>
            {zoomPct}%
          </span>
          <button type="button" className="stage-key is-small" onClick={() => zoomTo(zoom + (isWords ? 0.1 : 0.25))} disabled={zoom >= (isWords ? WZOOM_MAX : ZOOM_MAX)} aria-label={t('stage.zoomIn')}>
            +
          </button>
        </span>
        </div>
      </div>
      )}
    </div>,
    document.body
  );
}

// ---- what to improvise with (v1.0.327) -----------------------------------------
const iso = (x) => '⁦' + x + '⁩';

function keyLabel(t, k) {
  return t('stage.imp.m.' + k.mode, { root: iso(keyNameOf(k).replace(/m$/, '')) });
}

function ImproviseBox({ t, songKey, autoKey, keyFix, tr, tokens, sections, flats, onFix }) {
  const moved = useMemo(() => tokens.map((x) => transposeChord(x, tr, flats)), [tokens, tr, flats]);
  const outside = useMemo(() => outsideChords(moved, songKey), [moved, songKey]);
  const secKeys = useMemo(() => {
    const secs = sections.map((s) => ({ label: s.label, chords: chordsOf([s]).map((x) => transposeChord(x, tr, flats)) }));
    return sectionKeys(secs, songKey);
  }, [sections, tr, flats, songKey]);
  const scales = scalesFor(songKey);
  const autoShown = autoKey ? shiftKey(autoKey, tr) : null;
  const options = [];
  for (const mode of ['major', 'minor'])
    for (let p = 0; p < 12; p++) options.push({ v: `${p}:${mode}`, label: keyNameOf(shiftKey({ tonic: p, mode }, tr)) });
  return (
    <div className="stage-imp">
      <div className="stage-field">
        <span className="stage-field-label">{t('stage.imp.key')}</span>
        <Select value={keyFix ?? ''} onChange={(e) => onFix(e.target.value || null)} aria-label={t('stage.imp.key')}>
          <option value="">{autoShown ? t('stage.imp.auto', { key: keyLabel(t, autoShown) }) : t('stage.imp.autoNone')}</option>
          <optgroup label={t('stage.imp.pick')}>
            {options.map((o) => (
              <option key={o.v} value={o.v}>
                {o.label}
              </option>
            ))}
          </optgroup>
        </Select>
      </div>
      {!keyFix && autoShown && !autoShown.sure && autoShown.alt && (
        <p className="stage-field-hint">{t('stage.imp.maybe', { key: keyLabel(t, autoShown.alt) })}</p>
      )}
      <div className="stage-field is-col">
        <span className="stage-field-label">{t('stage.imp.scales')}</span>
        <ul className="stage-imp-list">
          {scales.map((sc, i) => (
            <li key={sc.id} className={i === 0 ? 'is-first' : ''}>
              <span>{t('stage.imp.s.' + sc.id, { root: iso(sc.root) })}</span>
              <span className="stage-imp-notes" dir="ltr">
                {sc.notes.join(' ')}
              </span>
            </li>
          ))}
        </ul>
      </div>
      {outside.length > 0 && (
        <div className="stage-field is-col">
          <span className="stage-field-label">{t('stage.imp.out')}</span>
          <ul className="stage-imp-list">
            {outside.slice(0, 6).map((o) => (
              <li key={o.chord}>
                <strong className="stage-imp-chord" dir="ltr">
                  {o.chord}
                </strong>
                <span>{t('stage.imp.o.' + o.kind, { notes: iso(o.notes.join(', ')), target: iso(o.target ?? '') })}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
      {secKeys.map((s) => (
        <p key={s.label} className="stage-field-hint">
          {t('stage.imp.section', { label: s.label, key: keyLabel(t, s.key) })}
        </p>
      ))}
      <p className="stage-field-hint">{t('stage.imp.tap')}</p>
    </div>
  );
}
