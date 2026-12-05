import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLanguage } from '../../i18n/LanguageContext';
import { useFreePlay } from '../../hooks/useFreePlay';
import { STANDARD_TUNING, BASS_TUNING } from '../../music/notes';
import { BASS_PITCH_RANGE } from '../../hooks/usePitchDetection';
import { shiftKey, keyName } from '../../music/sheets/keyAnalysis';
import { getSheet, sheetPrefs } from '../../music/sheets/sheetStore';
import {
  JAM_PRESETS,
  chordAt,
  chordToneNames,
  jamScales,
  jamShape,
  bassShape,
  keyOfChords,
  plain,
  presetById,
  presetChords,
  presetKey,
  pretty,
  songParts,
  tonicName,
  withChordTones,
} from '../../music/jam/jam';
import { startJam, prepareBand } from '../../audio/jam/jamBand';
import { BAND_KEYS } from '../../audio/songwriter/bandPlayer';
import { transposeChord } from '../../music/sheets/chartChords';
import { BpmField } from '../Metronome/BpmField';
import { BackButton } from '../HomeButton/BackButton';
import { Button, ControlRow, PlayGlyph, StopGlyph, Switch } from '../ui/controls';
import { Select } from '../ui/Select';
import { FreeResult, wrongText } from '../PlayAlong/FreePlay';
import './Jam.css';

// Create › Improvise › Jam (v1.0.336): a backing band loops a chord
// progression (a standard one, or a Band song's chords), the neck shows a
// scale box to improvise with — the chord playing now bright, the other
// scale notes dim — and, with headphones, the mic checks the notes stay in
// the scale (free play, any order / rhythm).
const KEY = 'dudestar-p-jam';
const load = () => {
  try {
    return JSON.parse(localStorage.getItem(KEY)) ?? {};
  } catch {
    return {};
  }
};
const save = (v) => {
  try {
    localStorage.setItem(KEY, JSON.stringify(v));
  } catch {
    /* storage full / blocked */
  }
};
const iso = (s) => '⁦' + s + '⁩';

export function JamPanel({ instrument = 'guitar', seed = null, onStage, onBack }) {
  // the bass (v1.0.337): its own neck, a box for 4 strings, the band plays
  // without its bass part (that one is yours), the mic in the bass range
  const bass = instrument === 'bass';
  const tuning = bass ? BASS_TUNING : STANDARD_TUNING;
  const shapeOf = bass ? bassShape : jamShape;
  const { t } = useLanguage();
  const [prefs, setPrefs] = useState(() => {
    const p = load();
    const preset = presetById(p.preset);
    return { preset: preset.id, tonic: p.tonic ?? preset.root, style: p.style ?? preset.style, bpm: p.bpm ?? preset.bpm, listen: !!p.listen };
  });
  const set = (patch) =>
    setPrefs((v) => {
      const n = { ...v, ...patch };
      save(n);
      return n;
    });

  // --- a Band song (seed) -------------------------------------------------
  const [song, setSong] = useState(null); // {name, parts, key} | {none: true}
  const [source, setSource] = useState(seed ? 'song' : 'preset');
  const [part, setPart] = useState(0);
  const [songShift, setSongShift] = useState(0);
  useEffect(() => {
    if (!seed?.songId) return undefined;
    let live = true;
    (async () => {
      const rec = await getSheet(seed.songId);
      const p = sheetPrefs(seed.songId) ?? {};
      let text = rec?.lyrics ?? '';
      if (!songParts(text).length && rec?.blob) {
        try {
          const { pdfWords } = await import('../../music/sheets/pdfWords');
          text = await pdfWords(rec.blob);
        } catch {
          text = '';
        }
      }
      const parts = songParts(text, p.tr || 0);
      if (!live) return;
      if (!parts.length) {
        setSong({ name: seed.name, none: true });
        setSource('preset');
        return;
      }
      const m = /^(\d+):(\w+)$/.exec(p.keyFix ?? '');
      const key = m ? shiftKey({ tonic: Number(m[1]), mode: m[2], sure: true, alt: null }, p.tr || 0) : keyOfChords(parts[0].chords);
      setSong({ name: rec?.name ?? seed.name, parts, key, bpm: p.bpm ?? null });
      if (p.bpm) set({ bpm: Math.max(50, Math.min(200, p.bpm)) });
    })();
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seed?.songId]);

  // --- the loop + its key -------------------------------------------------
  const fromSong = source === 'song' && song && !song.none;
  const preset = presetById(prefs.preset);
  const { chords, key } = useMemo(() => {
    if (fromSong) {
      const p = song.parts[Math.min(part, song.parts.length - 1)];
      const moved = p.chords.map((c) => plain(songShift ? transposeChord(c, songShift, false) : c));
      return { chords: moved.map((symbol) => ({ symbol, beats: 4 })), key: song.key ? shiftKey(song.key, songShift) : keyOfChords(moved) };
    }
    return { chords: presetChords(preset, prefs.tonic), key: presetKey(preset, prefs.tonic) };
  }, [fromSong, song, part, songShift, preset, prefs.tonic]);

  const scales = useMemo(() => (key ? jamScales(key) : []), [key]);
  const [scaleId, setScaleId] = useState(null);
  const scale = scales.find((s) => s.id === scaleId) ?? scales[0] ?? null;
  const [pos, setPos] = useState(null);
  const shape = useMemo(() => (scale ? shapeOf(scale.family, scale.tonic, pos) : null), [scale, pos]);
  useEffect(() => setPos(null), [scale?.id, scale?.tonic]);

  // --- playing --------------------------------------------------------------
  const free = useFreePlay(bass ? { range: BASS_PITCH_RANGE } : undefined);
  const jamRef = useRef(null);
  const [playing, setPlaying] = useState(false);
  const [at, setAt] = useState(-1); // the chord index sounding now
  const stopJam = useCallback(() => {
    jamRef.current?.stop();
    jamRef.current = null;
    setAt(-1);
  }, []);
  useEffect(() => prepareBand(), []);
  useEffect(() => stopJam, [stopJam]);

  // a change while playing restarts the loop with it, from its first chord
  useEffect(() => {
    if (!playing) return;
    stopJam();
    jamRef.current = startJam({ chords, bpm: prefs.bpm, style: prefs.style, noBass: bass });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playing, chords, prefs.bpm, prefs.style]);

  useEffect(() => {
    if (!playing) return undefined;
    let raf;
    const tick = () => {
      const j = jamRef.current;
      if (j) setAt(chordAt(j.now(), chords, prefs.bpm).index);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, chords, prefs.bpm]);

  const listenOn = prefs.listen && playing;
  const shapeNotes = shape?.notes;
  const target = () => ({ shape: shapeNotes, tuning, rootPc: scale.tonic, log: { tool: bass ? 'bassJam' : 'jam', item: scale.id } });
  // the mic opens in the tap itself (iOS wants a gesture); a new box /
  // scale while listening only changes what the notes are checked against
  useEffect(() => {
    if (free.phase === 'run' && shapeNotes) free.start(target());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shapeNotes]);

  const toggle = () => {
    if (playing) {
      setPlaying(false);
      stopJam();
      if (free.phase === 'run') free.stop();
    } else {
      free.reset();
      setPlaying(true);
      if (prefs.listen && shapeNotes) free.start(target());
    }
  };
  const setListen = (v) => {
    set({ listen: v });
    if (!playing) return;
    if (v && shapeNotes) free.start(target());
    else if (!v && free.phase === 'run') free.stop();
  };

  // --- the neck -------------------------------------------------------------
  const now = at >= 0 ? chords[at]?.symbol : null;
  const stageNotes = useMemo(() => {
    if (!shapeNotes) return null;
    let ns = playing && now ? withChordTones(shapeNotes, now, tuning) : shapeNotes;
    if (free.phase !== 'idle') ns = ns.map((n) => (free.hits.has(n.string + ':' + n.fret) ? { ...n, isHit: true } : n));
    return ns;
  }, [shapeNotes, playing, now, free.phase, free.hits]);
  useEffect(() => {
    onStage?.(stageNotes ? { position: null, scaleNotes: stageNotes, labelMode: 'degree', quizFeedbackCell: free.feedback, ...(bass ? { tuning: BASS_TUNING, noteSound: 'bass', capoFret: 0 } : {}) } : null);
  }, [stageNotes, free.feedback, onStage]);
  useEffect(() => () => onStage?.(null), [onStage]);

  const boxFret = (i) => {
    if (bass) return shape.starts[i];
    const s = jamShape(scale.family, scale.tonic, i);
    return Math.min(...s.notes.map((n) => n.fret));
  };
  const live = free.live;
  const last = live?.last;

  return (
    <div className="jam">
      {seed?.back && <BackButton label={t('stage.back')} onClick={onBack} />}

      <section className="jam-card jam-hero">
        <div className="jam-hero-top">
          <div className="jam-title">
            <strong>{fromSong ? song.name : t('jam.p.' + preset.id)}</strong>
            <span>
              {key ? iso(keyName(key)) : ''}
              {key ? ' · ' : ''}
              {t('sw.band.' + prefs.style)} · {iso(prefs.bpm + ' BPM')}
            </span>
          </div>
          {playing ? (
            <Button variant="gray" danger size="lg" icon={<StopGlyph />} onClick={toggle}>
              {t('jam.stop')}
            </Button>
          ) : (
            <Button variant="filled" size="lg" icon={<PlayGlyph />} onClick={toggle} disabled={!chords.length}>
              {t('jam.start')}
            </Button>
          )}
        </div>
        <ol className="jam-chords" dir="ltr" aria-label={t('jam.progression')}>
          {chords.map((c, i) => (
            <li key={i} className={i === at ? 'is-now' : ''}>
              {pretty(c.symbol)}
            </li>
          ))}
        </ol>
        <p className="jam-line" aria-live="polite">
          {playing && now ? (
            <>
              <b>{t('jam.now', { chord: iso(pretty(now)) })}</b> · {t('jam.land', { notes: iso(chordToneNames(now).join(' · ')) })}
            </>
          ) : seed && !song ? (
            t('jam.loading')
          ) : song?.none ? (
            t('jam.noChords')
          ) : (
            t(bass ? 'jam.idleBass' : 'jam.idle')
          )}
        </p>
        {listenOn && live && (
          <p className={'jam-heard' + (last && !last.ok ? ' is-bad' : '')} aria-live="polite">
            {last && !last.ok ? wrongText(t, last.name.replace(/\d+$/, ''), last.near) : t('jam.heard', { n: live.notes, ok: live.inScale })}
          </p>
        )}
        {free.pitch?.error && <p className="jam-heard is-bad">{t('trainer.micError', { message: free.pitch.error })}</p>}
      </section>

      {free.result?.notes > 0 && free.phase === 'done' && !playing && <FreeResult r={free.result} t={t} />}

      {scale && (
        <section className="jam-sec">
          <h2 className="ph-section-title">{t('jam.with')}</h2>
          <div className="ph-group jam-list">
            <ControlRow label={t('jam.scale')} sub={<span dir="ltr">{scale.notes.join(' ')}</span>}>
              <Select value={scale.id} onChange={(e) => setScaleId(e.target.value)}>
                {scales.map((s) => (
                  <option key={s.id} value={s.id}>
                    {t('stage.imp.s.' + s.id, { root: s.root })}
                  </option>
                ))}
              </Select>
            </ControlRow>
            <ControlRow label={t('jam.position')}>
              <Select value={String(shape?.index ?? 0)} onChange={(e) => setPos(Number(e.target.value))}>
                {Array.from({ length: shape?.count ?? 5 }, (_, i) => (
                  <option key={i} value={i}>
                    {t('jam.pos', { n: i + 1, f: boxFret(i) })}
                  </option>
                ))}
              </Select>
            </ControlRow>
            <ControlRow label={t('jam.listen')} sub={t('jam.listenSub')}>
              <Switch checked={prefs.listen} onChange={setListen} aria-label={t('jam.listen')} />
            </ControlRow>
          </div>
        </section>
      )}

      <section className="jam-sec">
        <h2 className="ph-section-title">{t('jam.backing')}</h2>
        <div className="ph-group jam-list">
          <ControlRow label={t('jam.progression')}>
            <Select
              value={fromSong ? 'song' : preset.id}
              onChange={(e) => {
                if (e.target.value === 'song') setSource('song');
                else {
                  const p = presetById(e.target.value);
                  setSource('preset');
                  set({ preset: p.id, tonic: p.root, style: p.style, bpm: p.bpm });
                }
              }}
            >
              {song && !song.none && <option value="song">{song.name}</option>}
              {JAM_PRESETS.map((p) => (
                <option key={p.id} value={p.id}>
                  {t('jam.p.' + p.id)}
                </option>
              ))}
            </Select>
          </ControlRow>
          {fromSong && song.parts.length > 1 && (
            <ControlRow label={t('jam.part')}>
              <Select value={String(part)} onChange={(e) => setPart(Number(e.target.value))}>
                {song.parts.map((p, i) => (
                  <option key={i} value={i}>
                    {p.label ?? t('jam.wholeSong')}
                  </option>
                ))}
              </Select>
            </ControlRow>
          )}
          <ControlRow label={t('jam.key')}>
            <Select
              dir="ltr"
              value={String(fromSong ? songShift : prefs.tonic)}
              onChange={(e) => (fromSong ? setSongShift(Number(e.target.value)) : set({ tonic: Number(e.target.value) }))}
            >
              {fromSong && song.key
                ? Array.from({ length: 12 }, (_, i) => i - 5).map((d) => (
                    <option key={d} value={d}>
                      {keyName(shiftKey(song.key, d))}
                    </option>
                  ))
                : Array.from({ length: 12 }, (_, pc) => (
                    <option key={pc} value={pc}>
                      {tonicName(pc) + (preset.mode === 'minor' || preset.mode === 'dorian' ? 'm' : '')}
                    </option>
                  ))}
            </Select>
          </ControlRow>
          <ControlRow label={t('jam.style')}>
            <Select value={prefs.style} onChange={(e) => set({ style: e.target.value })}>
              {BAND_KEYS.map((k) => (
                <option key={k} value={k}>
                  {t('sw.band.' + k)}
                </option>
              ))}
            </Select>
          </ControlRow>
          <ControlRow label={t('jam.tempo')}>
            <BpmField value={prefs.bpm} min={50} max={200} onChange={(v) => set({ bpm: v })} labels={{ down: t('piano.metronome.tempoDown'), up: t('piano.metronome.tempoUp'), value: t('metronome.bpm'), edit: t('piano.metronome.editHint') }} />
          </ControlRow>
        </div>
      </section>
    </div>
  );
}
