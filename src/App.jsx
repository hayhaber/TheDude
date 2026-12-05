import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { HomeMenu } from './components/HomeMenu/HomeMenu';
import { AppShell } from './components/AppShell/AppShell';
import { Stage } from './components/Stage/Stage';
import { MetronomeBar } from './components/MetronomeBar/MetronomeBar';
import { DrumsBar } from './components/MetronomeBar/DrumsBar';
import { ToolScreen } from './components/ToolScreen/ToolScreen';
import { SongwriterScreen } from './components/Songwriter/SongwriterScreen';
import { ComposeView } from './components/ComposeView/ComposeView';
import { ImproviseView } from './components/ImproviseView/ImproviseView';
import { PracticeView } from './components/PracticeView/PracticeView';
import { StudiesSection } from './components/StudiesSection/StudiesSection';
import { SongsView } from './components/SongsView/SongsView';
import { GuitarProView } from './components/GuitarPro/GuitarProView';
import { FreePlayView } from './components/FreePlayView/FreePlayView';
import { StageView } from './components/Stage/StageView';
import { StageScreen } from './components/Stage/StageScreen';
import { ChordLibraryView } from './components/ChordLibrary/ChordLibraryView';
import { PianoChordLibraryView } from './components/ChordLibrary/PianoChordLibraryView';
import { VocalTrainingView } from './components/VocalTrainingView/VocalTrainingView';
import { CoachView } from './components/Coach/CoachView';
import { CoachBanner } from './components/Coach/CoachBanner';
import { TeacherView } from './components/Teacher/TeacherView';
import { PianoTeacherView } from './components/PianoTeacher/PianoTeacher';
import { BassPracticeView } from './components/BassPractice/BassPracticeView';
import { useBassPractice } from './hooks/useBassPractice';
import { useCoach } from './coach/useCoach';
import { NoteColorLegend } from './components/NoteColorLegend/NoteColorLegend';
import { parseChordSymbol, capitalizeChordRoot, normalizeAmbiguousMinorM } from './music/chordSymbolParser';
import { computeChordPositions } from './music/computeChordPositions';
import { parseGuitarChordProgressionText } from './music/guitarChordRhythmContent';
import { findClosestPositionIndex } from './music/matchPosition';
import { developMotif } from './music/motifDevelopment';
import { buildPhrase, flattenPhrase, buildCallAndResponse } from './music/phraseBuilder';
import { buildPositionRoadmap, nearbyShapes } from './music/positionRoadmap';
import { analyzeSolo } from './music/soloCoach';
import { computeLandingNotes, voiceLeadingHint } from './music/voiceLeading';
import { computeVoiceLeadingSequence } from './music/triadVoiceLeading';
import { computePianoVoiceLeadingSequence } from './music/pianoVoiceLeading';
import { soundingChordText, soundingKeyName, applyCapoToPosition, applyCapoToNotes, MAX_CAPO_FRET } from './music/capo';
import { transposeChordText } from './music/transpose';
import { analyzeScale, guessTonicPitchClass } from './music/scaleAnalyzer';
import { computeHeatMapNotes } from './music/heatMap';
import { computeTension } from './music/tensionMeter';
import { emotionProfile } from './music/emotionEngine';
import { colorForChord, colorForNextChord } from './styles/colors';
import { playPosition } from './audio/chordPlayer';
import { playLick } from './audio/lickPlayer';
import { playPianoNote, playPianoChord } from './audio/pianoPlayer';
import { playBassNote } from './audio/bassPlayer';
import { computeBassRootPosition, bassPositionToMidi } from './music/bassPositions';
import { BASS_TUNING } from './music/notes';
import { computePianoChordTones } from './music/pianoChordTones';
import { computePianoScaleTones } from './music/pianoScaleTones';
import { CHORD_INVERSIONS, DEFAULT_INVERSION, applyInversion, inversionSummary } from './music/pianoInversions';
import { applyTwoHandVoicing } from './music/pianoTwoHand';
import { noteNameForMidi } from './music/earTraining';
import { useInstrument } from './instruments/useInstrument';
import { supportsInstrument } from './instruments/featureCapabilities';
import { useTheme } from './hooks/useTheme';
import { useAudioSettings } from './hooks/useAudioSettings';
import { useMetronome } from './hooks/useMetronome';
import { useDrumEngine } from './hooks/useDrumEngine';
import { usePracticeDrill } from './hooks/usePracticeDrill';
import { usePracticeHistory } from './hooks/usePracticeHistory';
import { useSavedProgressions } from './hooks/useSavedProgressions';
import { useEarTraining } from './hooks/useEarTraining';
import { useRhythmGame } from './hooks/useRhythmGame';
import { useFreePlay } from './hooks/useFreePlay';
import { BASS_PITCH_RANGE } from './hooks/usePitchDetection';
import { useBendingTraining } from './hooks/useBendingTraining';
import { useSoloOpener } from './hooks/useSoloOpener';
import { usePianoPractice } from './hooks/usePianoPractice';
import { useFallingNotes } from './hooks/useFallingNotes';
import { useChordRhythm } from './hooks/useChordRhythm';
import { useGuitarChordRhythm } from './hooks/useGuitarChordRhythm';
import { useCagedProgress } from './hooks/useCagedProgress';
import { useScalesProgress } from './hooks/useScalesProgress';
import { useScalesLesson } from './hooks/useScalesLesson';
import { useCircleOfFifthsProgress } from './hooks/useCircleOfFifthsProgress';
import { useCircleOfFifthsLesson } from './hooks/useCircleOfFifthsLesson';
import { useHarmonyProgress } from './hooks/useHarmonyProgress';
import { useHarmonyLesson } from './hooks/useHarmonyLesson';
import { useChordsByEarProgress } from './hooks/useChordsByEarProgress';
import { useChordsByEarLesson } from './hooks/useChordsByEarLesson';
import { usePianoCurriculumProgress } from './hooks/usePianoCurriculumProgress';
import { usePianoCurriculumLesson } from './hooks/usePianoCurriculumLesson';
import { useKeyboardShortcuts } from './hooks/useKeyboardShortcuts';
import { useGlobalShortcutListener } from './hooks/useGlobalShortcutListener';
import {
  CAGED_LESSONS,
  CAGED_REFERENCE_CHORD,
  resolveCagedStageProps,
  buildShapeShiftSteps,
  cagedLessonVars,
  cagedLessonFacts,
  resolveCagedExercise,
  buildProgressionAreas,
} from './music/cagedCurriculum';
import { useShapeShift } from './hooks/useShapeShift';
import { useShapeQuiz } from './hooks/useShapeQuiz';
import { useLickTrainer } from './hooks/useLickTrainer';
import { midiToNoteName } from './music/pitchUtils';
import { useLanguage } from './i18n/LanguageContext';
import { SCALES_LESSONS, resolveScaleStageProps } from './music/scalesCurriculum';
import { CIRCLE_LESSONS, keyByPosition, resolveCircleStageProps } from './music/circleOfFifthsCurriculum';
import { HARMONY_LESSONS, resolveHarmonyStageProps } from './music/harmonyCurriculum';
import { CHORDS_BY_EAR_LESSONS, resolveChordsByEarStageProps } from './music/chordsByEarCurriculum';
import { PIANO_LESSONS } from './music/pianoCurriculum';
import { mod, STANDARD_TUNING } from './music/notes';
import { TECHNIQUE_MASTERS_EXERCISES } from './music/techniqueMastersCurriculum';
import { useTechniqueVisualizer } from './hooks/useTechniqueVisualizer';
import { DRILLS } from './music/drills';
import { fivePositionWindows } from './music/scaleShapes';
import { logPerf, loadPerf } from './coach/perfLog';
import { weakSpot, bassNext, parseBassItem } from './coach/nextStep';
import { loadCoach, activeGoal } from './coach/engine';
import { goalByKey } from './coach/goals';
import { exerciseById } from './music/bass/bassPractice';
import { forYou, studentLevel, itemFor } from './components/PracticeView/practiceLibrary';
import { registerLauncher, setPendingMinuteChanges } from './coach/launchBus';
import { Onboarding } from './components/Onboarding/Onboarding';
import { AccountGate, useNeedsAccount } from './cloud/AccountGate';
import { homeCardFor, levelOf, loadOnboarding, needsOnboarding } from './onboarding/onboardingState';
import { buildToday, doneToday as todayDone, itemDone } from './teacher/today';
import { getTeacher, pianoTeacherStore } from './teacher/teacherState';
import { nextPianoLesson } from './teacher/pianoTeacher';
import { nextLesson as teacherNextLesson } from './teacher/mastery';
import { pendingJoinCode } from './music/sheets/joinLink';
import './App.css';


// Lick Trainer: names/tuning for files in a lowered tuning (Eb, D ...),
// spelled with flats as guitarists call them.
const FLAT_NAMES = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
function flatNoteName(midi) {
  return FLAT_NAMES[((midi % 12) + 12) % 12];
}
function shiftedTuning(shift, base = STANDARD_TUNING) {
  return base.map((s) => {
    const baseMidi = s.baseMidi + shift;
    const pitchClass = ((baseMidi % 12) + 12) % 12;
    return { ...s, baseMidi, pitchClass, openNote: shift < 0 ? FLAT_NAMES[pitchClass] : midiToNoteName(baseMidi).replace(/-?\d+$/, '') };
  });
}

function App() {
  const { lang } = useLanguage();
  const { theme, setTheme } = useTheme();
  const {
    guitarProfile,
    setGuitarProfile,
    pianoProfile,
    setPianoProfile,
    bassProfile,
    setBassProfile,
    pianoVolume,
    setPianoVolume,
  } = useAudioSettings();
  const { instrument, setInstrument } = useInstrument();
  // A running coach block shows a banner over the practice tools.
  const { running: coachRunning } = useCoach();
  // The home screen (instrument menu) opens first; the logo leads back to it.
  const [home, setHome] = useState(true);
  const [leftHome, setLeftHome] = useState(false);
  // A tool opened from the home screen's Tools card, on its own screen.
  const [toolScreen, setToolScreen] = useState(null);
  // Settings opened from the avatar inside an instrument: a sheet over the
  // screen (the screen stays mounted underneath; Done returns to it).
  const [settingsSheet, setSettingsSheet] = useState(false);
  // The Songwriter card's screen: { view: 'list'|'new'|'idea', n } | null.
  const [songwriter, setSongwriter] = useState(null);
  // The Stage card's own screen (v1.0.206): {start, n}
  const [stageScreen, setStageScreen] = useState(null);
  // A band invite link (?band=CODE) opens the Band screen with the code
  // typed in — once the first-run screens (if any) are done.
  const joinOpenedRef = useRef(false);
  // Which Vocal screen the Singing card opened (home / ear); n remounts it.
  const [vocalStart, setVocalStart] = useState({ screen: 'home', n: 0 });
  // The tuner's guitar/bass setting there (bass only when opened from the
  // Bass card), and the card to return to.
  const [tunerMode, setTunerMode] = useState('guitar');
  const toolCardRef = useRef('tools');
  // The home card an app page was opened from: Home returns to it (the
  // Singing card opens Vocal with the guitar still selected).
  const enteredCardRef = useRef(null);
  // The app opens on the card the profile's first-run answers point to
  // (guitar when skipped / not answered — user's call 2026-10-31, replaced
  // "always Guitar"); coming back from inside an instrument shows that
  // instrument's card (null).
  const [homeCard, setHomeCard] = useState(() => homeCardFor(loadOnboarding()));
  // First run (once per profile): Onboarding replaces everything until done.
  const [onboarding, setOnboarding] = useState(() => needsOnboarding());
  // Registration is required (v1.0.309): no account on this profile = the
  // account screen in place of the app (cloud/AccountGate.jsx).
  const needsAccount = useNeedsAccount();
  useEffect(() => {
    if (onboarding || joinOpenedRef.current || !pendingJoinCode()) return;
    joinOpenedRef.current = true;
    setStageScreen((v) => ({ start: 'join', n: (v?.n ?? 0) + 1 }));
  }, [onboarding]);
  // The 3 top-level destinations (Compose/Improvise/Practice) — see
  // components/AppShell for the nav shell that drives this.
  const [activeSection, setActiveSection] = useState('compose');
  // Songs -> Video's currently-playing chord (from its own tapped-along
  // timeline, see hooks/useSongChordTimeline.js) — lifted here the same way
  // practiceTab is, so the shared Stage Fretboard/piano below can highlight
  // its voicing live while a play-along video plays.
  const [songActiveChord, setSongActiveChord] = useState(null);
  // Songs -> PDF Tab import: a parsed lick ({notes: [...]})  and which note
  // is currently playing, same shape/role as Improvise -> Licks' own
  // fretboardLick/fretboardPlayingOrder — set null->null when nothing's
  // been uploaded yet, so the plain chord-position branch below still
  // takes over for Songs -> Video same as before.
  const [songTabLick, setSongTabLick] = useState(null);
  const [songTabPlayingOrder, setSongTabPlayingOrder] = useState(null);
  // Lifted out of PracticeView (rather than owned as local state there) so
  // the shared Stage's fretboard-content resolver below knows whether
  // Practice is currently showing Drills or Ear Training.
  // 'home' = the Practice library (stage 4 of the redesign); a tool's key opens it.
  const [practiceTab, setPracticeTab] = useState('home');
  // One-shot handoff from Studies -> Scales into Practice -> Scale Practice's
  // 'transition' mode (see ScalesView's "practice connecting positions" link)
  // — consumed and cleared by ScalePracticePanel itself so a plain manual
  // visit to that tab later doesn't replay a stale seed from an old click.
  const [scalePracticeSeed, setScalePracticeSeed] = useState(null);
  // One-Minute Changes opened by the coach: {chords, n} (n re-keys the panel).
  const [minuteSeed, setMinuteSeed] = useState(null);
  // Lifted the same way as practiceTab — the Studies -> CAGED course's
  // active lesson decides what the shared Stage Fretboard shows.
  const [studiesLessonId, setStudiesLessonId] = useState(CAGED_LESSONS[0].id);
  // Studies -> CAGED -> "Inversions Up the Neck": which string set is shown
  // (index into CAGED_INVERSION_STRING_SETS' `order`).
  const [cagedInversionStringSet, setCagedInversionStringSet] = useState(0);
  // Studies -> CAGED: which major key every lesson is shown in.
  const [cagedKey, setCagedKey] = useState(CAGED_REFERENCE_CHORD);
  // Studies -> CAGED -> "Find the Chord Tones": note names or degrees.
  const [cagedChordToneLabels, setCagedChordToneLabels] = useState('note');
  // Studies -> CAGED -> "I-IV-V in One Area": which area (index into
  // buildProgressionAreas' list, one per shape of the I chord).
  const [cagedProgressionArea, setCagedProgressionArea] = useState(0);
  const cagedProgress = useCagedProgress();
  // Studies now holds two independent courses (CAGED + Scales) — which one
  // is showing, plus the Scales course's own lesson/key/position state and
  // progress, all lifted here the same way so the shared Stage resolver
  // below can read them.
  const [studiesCourse, setStudiesCourse] = useState('caged');
  const scalesProgress = useScalesProgress();
  const scalesLesson = useScalesLesson(SCALES_LESSONS);
  // Studies' 4th course — Circle of Fifths — same lifted lesson/progress
  // pattern as Scales above.
  const circleProgress = useCircleOfFifthsProgress();
  const circleLesson = useCircleOfFifthsLesson(CIRCLE_LESSONS);
  // Studies' 5th course — Harmony & Chord Theory — same lifted pattern.
  const harmonyProgress = useHarmonyProgress();
  const harmonyLesson = useHarmonyLesson(HARMONY_LESSONS);
  // Studies' 6th course — Chords by Ear — same lifted pattern.
  const chordsByEarProgress = useChordsByEarProgress();
  const chordsByEarLesson = useChordsByEarLesson(CHORDS_BY_EAR_LESSONS);
  const pianoCurriculumProgress = usePianoCurriculumProgress();
  const pianoLesson = usePianoCurriculumLesson(PIANO_LESSONS);
  // Switching instrument can make the currently-selected section/tab/course
  // guitar-only (or, in principle, piano-only) — e.g. Practice's "Drills"
  // tab while on Piano. Rather than land on a hidden tab and show nothing
  // (its own button no longer even renders, per AppShell/PracticeView/
  // StudiesSection's own capability filtering below), fall back to the
  // first tab/course/section that IS supported the moment that happens.
  useEffect(() => {
    if (!supportsInstrument('improvise', instrument) && activeSection === 'improvise') {
      setActiveSection('compose');
    }
  }, [instrument, activeSection]);
  useEffect(() => {
    const practiceFeatureByTab = {
      drills: 'drills',
      trainer: 'pitchTrainer',
      rhythm: 'rhythmGame',
      bending: 'bendingTraining',
      soloOpener: 'soloOpener',
      piano: 'pianoPractice',
      fallingNotes: 'fallingNotes',
      chordRhythm: 'chordRhythm',
      guitarChordRhythm: 'guitarChordRhythm',
      scalePractice: 'scalePractice',
    };
    const feature = practiceFeatureByTab[practiceTab];
    if (feature && !supportsInstrument(feature, instrument)) {
      setPracticeTab(instrument === 'piano' ? 'piano' : 'drills');
    }
  }, [instrument, practiceTab]);
  useEffect(() => {
    const studiesFeatureByCourse = { caged: 'caged', techniqueMasters: 'techniqueMasters', pianoCurriculum: 'pianoCurriculum', chordBuilder: 'chordBuilder', triads: 'triads' };
    const feature = studiesFeatureByCourse[studiesCourse];
    if (feature && !supportsInstrument(feature, instrument)) {
      setStudiesCourse('scales');
    }
  }, [instrument, studiesCourse]);
  // User-configurable keyboard shortcuts (Settings -> Keyboard Shortcuts) —
  // one shared instance so the Settings UI and the actual global key
  // listener (wired near the bottom of this component, once every handler
  // it dispatches to actually exists) stay in sync.
  const shortcuts = useKeyboardShortcuts();
  // Studies -> Technique & Guitar Masters' "Visualize" state (which exercise,
  // if any, and its animation step) — see hooks/useTechniqueVisualizer.js.
  const techniqueVisualizer = useTechniqueVisualizer();
  // Lifted here (rather than owned privately inside Metronome.jsx) so the
  // Practice Drill engine can start/stop this exact metronome instance and
  // read its live bpm/ticks — see hooks/usePracticeDrill.js.
  const metronome = useMetronome();
  const drums = useDrumEngine({
    bpm: metronome.bpm,
    beatsPerMeasure: metronome.beatsPerMeasure,
    isRunning: metronome.isRunning,
    // The single Volume fader/Mute button in the Metronome panel is a
    // master control over both the click and the drum machine, not just
    // the click — so the drum mixer's own per-instrument levels are scaled
    // by it too.
    masterVolume: metronome.isMuted ? 0 : metronome.volume / 100,
  });
  const practiceHistory = usePracticeHistory();
  const savedProgressions = useSavedProgressions();
  // A finished drill session goes to the practice history AND the coach's
  // performance log.
  const drill = usePracticeDrill(metronome, (session) => {
    practiceHistory.logSession(session);
    logPerf({
      tool: 'drill',
      item: session.exerciseId,
      bpm: session.bpm,
      durationMs: session.durationMs,
      metrics: { context: session.context },
    });
  });
  // Practice -> Lick Trainer (the lick is drawn on the shared Stage Fretboard).
  const lickTrainer = useLickTrainer({ instrument });
  const { stop: stopLickTrainer } = lickTrainer;
  const lickTrainerVisible = (activeSection === 'practice' && practiceTab === 'trainer') || activeSection === 'guitarpro';
  // A whole solo is far too many notes for one neck view (it covers the
  // entire fretboard and matches nothing in the tab on screen), so the neck
  // shows one practice section at a time: the one being played, or the last
  // one played. A chosen section / a lick is shown whole.
  const lickOnNeck = lickTrainer.lick;
  const neckSections = lickOnNeck.sections && !lickOnNeck.sectionLabel ? lickOnNeck.sections : null;
  const playheadSection =
    neckSections && lickTrainer.playheadBeat != null
      ? Math.max(0, neckSections.findLastIndex((sec) => sec.fromBeat <= lickTrainer.playheadBeat + 1e-6))
      : null;
  const [neckSection, setNeckSection] = useState({ lickId: null, index: 0 });
  useEffect(() => {
    if (playheadSection != null) setNeckSection({ lickId: lickOnNeck.id, index: playheadSection });
  }, [playheadSection, lickOnNeck.id]);
  const neckSectionIndex = neckSections ? (neckSection.lickId === lickOnNeck.id ? neckSection.index : 0) : -1;
  // A file tuned down (e.g. Eb) gets a neck in that tuning, so every note
  // name — and the pitch a tapped marker plays — matches the tab's frets.
  const lickTuningShift = lickOnNeck.tuningShift ?? 0;
  // A bass part (GuitarPro) is drawn on the bass neck and sounds as a bass.
  // In bass mode the GuitarPro neck is always the bass's (empty for a part
  // that isn't bass).
  const lickOnBass = lickOnNeck.neck === 'bass' || (instrument === 'bass' && activeSection === 'guitarpro');
  const lickNeckTuning = useMemo(
    () => (lickOnBass ? shiftedTuning(lickTuningShift, BASS_TUNING) : lickTuningShift ? shiftedTuning(lickTuningShift) : null),
    [lickTuningShift, lickOnBass]
  );
  const lickTrainerMarkers = useMemo(() => {
    const markers = [];
    const byPos = new Map();
    const markerOf = new Map(); // note order -> marker order
    const sec = neckSectionIndex >= 0 ? neckSections[neckSectionIndex] : null;
    const markerAt = (p, order, technique) => {
      const key = `${p.string}:${p.fret}`;
      let m = byPos.get(key);
      if (!m) {
        m = {
          string: p.string,
          fret: p.fret,
          order,
          technique,
          label: lickTuningShift < 0 ? flatNoteName(p.midi) : midiToNoteName(p.midi).replace(/-?\d+$/, ''),
          finger: p.finger,
        };
        m.displayLabel = m.label;
        byPos.set(key, m);
        markers.push(m);
      }
      return m;
    };
    // Nothing on the neck until a lick list is chosen (Practice -> Lick Trainer).
    for (const n of lickTrainer.licksShown ? lickOnNeck.notes : []) {
      if (sec && (n.start < sec.fromBeat - 1e-6 || n.start >= sec.toBeat - 1e-6)) continue;
      const m = markerAt(n, n.order, n.technique ?? (n.vibrato ? 'vibrato' : null));
      markerOf.set(n.order, m.order);
      // A double stop / chord: its other notes get markers too (an order
      // of their own, between this note's and the next one's).
      n.also?.forEach((a, k) => markerAt(a, n.order + (k + 1) / 10, null));
    }
    return { markers, markerOf, byPos };
  }, [lickOnNeck, neckSections, neckSectionIndex, lickTuningShift, lickTrainer.licksShown]);
  useEffect(() => {
    if (!lickTrainerVisible) stopLickTrainer();
  }, [lickTrainerVisible, stopLickTrainer]);
  // One marker per fret position (a lick revisits the same spots), labeled
  // with the note name — the tab above already carries the order and
  // rhythm. The marker for whatever note is sounding lights up. Used by
  // Practice -> Lick Trainer and the GuitarPro section.
  // Markers show the note name or the left-hand finger (0 = open string);
  // a spot played with different fingers shows the sounding note's finger.
  const playingLickNote =
    lickTrainer.playingOrder != null ? lickOnNeck.notes.find((n) => n.order === lickTrainer.playingOrder) : null;
  // Everything sounding now: the note and, in a chord, the rest of it —
  // all lit, each showing the finger it's played with right now.
  const playingChord = useMemo(() => {
    const now = new Map();
    if (playingLickNote) {
      for (const p of [playingLickNote, ...(playingLickNote.also ?? [])]) now.set(`${p.string}:${p.fret}`, p);
    }
    return now;
  }, [playingLickNote]);
  const lickTrainerNeckNotes =
    lickTrainer.neckLabel === 'finger' || playingChord.size > 1
      ? lickTrainerMarkers.markers.map((m) => {
          const sounding = playingChord.get(`${m.string}:${m.fret}`);
          return {
            ...m,
            ...(sounding && playingChord.size > 1 ? { playing: true } : {}),
            displayLabel:
              lickTrainer.neckLabel === 'finger' ? String((sounding ? sounding.finger : m.finger) ?? '') : m.displayLabel,
          };
        })
      : lickTrainerMarkers.markers;
  const [songsTabMode, setSongsTabMode] = useState(false);
  const stageCompact = lickTrainerVisible || (activeSection === 'songs' && songsTabMode);
  const lickTrainerStageProps = {
    position: null,
    lick: { notes: lickTrainerNeckNotes, style: 'trainer' },
    ...(lickNeckTuning ? { tuning: lickNeckTuning } : {}),
    ...(lickOnBass ? { noteSound: 'bass' } : {}),
    playingNoteOrder:
      lickTrainer.playingOrder != null ? lickTrainerMarkers.markerOf.get(lickTrainer.playingOrder) ?? null : null,
  };
  const earTraining = useEarTraining();
  const rhythmGame = useRhythmGame(metronome, { logAs: 'rhythm' });
  // Bass card -> Practice (BassPracticeView): its engine lives here so the
  // Stage's bass neck can show the shape / moving note / hit-miss flashes.
  const bassPractice = useBassPractice(metronome);
  const bassPracticeOpen = !home && activeSection === 'bassPractice';
  // Bass Practice's FREE mode (scales / arpeggios): any notes, any order.
  const bassFree = useFreePlay({ range: BASS_PITCH_RANGE });
  useEffect(() => {
    if (!bassPracticeOpen && bassFree.isPlaying) bassFree.stop();
    if (!bassPracticeOpen && bassPractice.running) bassPractice.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bassPracticeOpen]);
  const bassPracticeNotes = useMemo(() => {
    const b = bassPractice.built;
    if (!b) return [];
    const cur = bassPractice.stepIndex >= 0 ? b.steps[bassPractice.stepIndex] : null;
    let base = b.shapeNotes;
    if (b.bars) {
      // grooves: the notes of the bar being played (bar 1 before the start)
      const bar = cur?.bar ?? 0;
      const seen = new Map();
      b.steps.filter((x) => x.bar === bar).forEach((x) => seen.set(x.string + ':' + x.fret, x));
      base = [...seen.values()];
    }
    const free = bassFree.phase !== 'idle';
    return (base ?? []).map((n) => ({
      ...n,
      degreeLabel: n.degreeLabel || n.noteName,
      isCurrent: !free && !!cur && n.string === cur.string && n.fret === cur.fret,
      isHit: free && bassFree.hits.has(n.string + ':' + n.fret),
    }));
  }, [bassPractice.built, bassPractice.stepIndex, bassFree.phase, bassFree.hits]);
  // Scale Practice reuses the EXACT same generic engine as Rhythm Practice
  // above (a second independent instance — same reasoning as this app's
  // other same-hook-twice cases: fully self-contained, no state to share)
  // fed a different content generator (music/scalePracticeContent.js)
  // instead of the Exercise Drawer's chord/lick catalog.
  const scalePractice = useRhythmGame(metronome, { logAs: 'scale' });
  // Scale Practice's FREE mode: no click, any order — the mic only checks
  // that each note is in the scale (hooks/useFreePlay.js).
  const scaleFree = useFreePlay();
  const bending = useBendingTraining();
  const soloOpener = useSoloOpener(metronome);
  const pianoPractice = usePianoPractice();
  const fallingNotes = useFallingNotes(metronome);
  const chordRhythm = useChordRhythm(metronome);
  const guitarChordRhythm = useGuitarChordRhythm(metronome);

  // Every practicable item across Practice -> Drills, Studies -> CAGED
  // workout, and Studies -> Scales practice, tagged the same way loadExercise
  // calls already tag their sessions (context) — this is the "catalog"
  // usePracticeHistory.recommendedExercise() picks from, built once here
  // rather than having that hook import every content file itself.
  const practiceCatalog = useMemo(
    () => [
      ...DRILLS.map((d) => ({ id: d.id, context: 'drills', title: d.title, exercise: d })),
      ...CAGED_LESSONS.filter((l) => l.kind === 'exercise' || l.kind === 'shapeShift').map((l) => ({ id: l.id, context: 'caged', title: l.title })),
      ...SCALES_LESSONS.filter((l) => l.kind === 'scale').map((l) => ({ id: l.id, context: 'scales', title: l.title })),
      ...CIRCLE_LESSONS.filter((l) => l.kind === 'exercise').map((l) => ({ id: l.id, context: 'circleOfFifths', title: l.title })),
    ],
    []
  );

  // The Practice Dashboard's "Recommended" tile — for a Drill this can load
  // straight into the shared drill engine; CAGED/Scales recommendations
  // instead navigate to that lesson in Studies (each course owns its own
  // practice flow from there).
  function handleSelectRecommendation(item) {
    if (item.context === 'drills' && item.exercise) {
      drill.loadExercise(item.exercise, 'drills');
      setPracticeTab('drills');
      setActiveSection('practice');
    } else if (item.context === 'caged') {
      setStudiesCourse('caged');
      setStudiesLessonId(item.id);
      setActiveSection('studies');
    } else if (item.context === 'scales') {
      setStudiesCourse('scales');
      scalesLesson.setLessonId(item.id);
      setActiveSection('studies');
    } else if (item.context === 'circleOfFifths') {
      setStudiesCourse('circleOfFifths');
      circleLesson.setLessonId(item.id);
      setActiveSection('studies');
    }
  }

  // "Leaves the exercise" also covers switching away from Practice/Studies
  // entirely while a drill is actively playing — auto-pause rather than
  // letting it keep ticking/clicking somewhere the user can't see it.
  useEffect(() => {
    if (drill.isPlaying && activeSection !== 'practice' && activeSection !== 'studies') {
      drill.pause();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeSection]);

  // And within Practice itself — switching away from the Drills tab (e.g.
  // to Rhythm Practice or Solo Opener) should pause an in-progress drill
  // too, same as every other Practice tool below does for its own tab. Only
  // fires while actually in Practice: `practiceTab` is stale/irrelevant
  // while in Studies, which reuses this same drill engine for its own
  // exercises and must not be affected by it.
  useEffect(() => {
    if (drill.isPlaying && activeSection === 'practice' && practiceTab !== 'drills') {
      drill.pause();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [practiceTab]);

  // Same idea within Studies — CAGED's workout, Scales' practice exercise,
  // and Circle of Fifths' I-IV-V/vi-ii-V-I drills all share this same drill
  // engine, so switching from one course to another mid-drill (without
  // hitting Exit first) left it clicking/advancing in a course that's no
  // longer even on screen (verified: the metronome kept firing). Only fires
  // while actually in Studies, for the same reason as the Practice guard
  // above — `studiesCourse` is stale/irrelevant while in Practice.
  useEffect(() => {
    if (drill.isPlaying && activeSection === 'studies') {
      drill.pause();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [studiesCourse]);

  // Same safety for Rhythm Practice (Practice-only, not shared with
  // Studies) — leaving the section mid-session must not leave the mic open
  // or the metronome ticking somewhere the user can't see it.
  useEffect(() => {
    if (rhythmGame.isPlaying && activeSection !== 'practice') {
      rhythmGame.stop();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeSection]);

  // And within Practice itself — switching away from the Rhythm tab (e.g.
  // to Drills or Ear Training) should stop an in-progress session too.
  useEffect(() => {
    if (rhythmGame.isPlaying && practiceTab !== 'rhythm') {
      rhythmGame.stop();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [practiceTab]);

  // Same mic-session safety for String Bending — leaving Practice, or
  // switching to a different Practice tab, must not leave the mic open
  // somewhere the player can't see it.
  useEffect(() => {
    if (bending.isListening && activeSection !== 'practice') {
      bending.stop();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeSection]);

  useEffect(() => {
    if (bending.isListening && practiceTab !== 'bending') {
      bending.stop();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [practiceTab]);

  // Falling Notes runs its own requestAnimationFrame loop and (optionally)
  // a live Web MIDI listener while a song is playing — leaving Practice, or
  // switching to a different Practice tab, must stop the clock rather than
  // let it keep scoring/animating somewhere the player can't see it.
  useEffect(() => {
    if (fallingNotes.isPlaying && activeSection !== 'practice') {
      fallingNotes.stop();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeSection]);

  useEffect(() => {
    if (fallingNotes.isPlaying && practiceTab !== 'fallingNotes') {
      fallingNotes.stop();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [practiceTab]);

  // Chord Rhythm drives the shared metronome — leaving Practice, or
  // switching to a different Practice tab, must stop it the same way
  // Falling Notes/Rhythm Game/Bending above already do, rather than let it
  // keep advancing/judging chords with no visible target keyboard.
  useEffect(() => {
    if (chordRhythm.isPlaying && activeSection !== 'practice') {
      chordRhythm.stop();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeSection]);

  useEffect(() => {
    if (chordRhythm.isPlaying && practiceTab !== 'chordRhythm') {
      chordRhythm.stop();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [practiceTab]);

  // Guitar Chord Rhythm also drives the shared metronome (plus the mic) —
  // same "leaving Practice/switching tabs stops it" rule as Chord Rhythm
  // above, doubly important here since it also has an open mic stream to
  // tear down.
  useEffect(() => {
    if (guitarChordRhythm.isPlaying && activeSection !== 'practice') {
      guitarChordRhythm.stop();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeSection]);

  useEffect(() => {
    if (guitarChordRhythm.isPlaying && practiceTab !== 'guitarChordRhythm') {
      guitarChordRhythm.stop();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [practiceTab]);

  // Same mic-session safety for Scale Practice as Rhythm Practice above
  // (its own independent useRhythmGame instance, its own mic stream).
  useEffect(() => {
    if (scaleFree.isPlaying && (activeSection !== 'practice' || practiceTab !== 'scalePractice')) scaleFree.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeSection, practiceTab]);
  useEffect(() => {
    if (scalePractice.isPlaying && activeSection !== 'practice') {
      scalePractice.stop();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeSection]);

  useEffect(() => {
    if (scalePractice.isPlaying && practiceTab !== 'scalePractice') {
      scalePractice.stop();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [practiceTab]);

  // Performance log: leaving Rhythm Practice / Scale Practice / Ear
  // Training (another tab, another section, home) records a run that was
  // left part way (each hook keeps a run too short to count, in case the
  // player comes back to it).
  const practicePlace = !home && activeSection === 'practice' ? practiceTab : null;
  const prevPracticePlaceRef = useRef(practicePlace);
  useEffect(() => {
    const prev = prevPracticePlaceRef.current;
    prevPracticePlaceRef.current = practicePlace;
    if (prev === practicePlace) return;
    if (prev === 'rhythm') rhythmGame.flushPerf();
    if (prev === 'scalePractice') scalePractice.flushPerf();
    // v1.0.215: leaving ear training ends its session (the back circle is
    // the way out; coming back starts fresh, a Timed clock never runs on).
    if (prev === 'ear-training' && earTraining.open) earTraining.exit();
    if (prev === 'piano' && pianoPractice.open) pianoPractice.exit();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [practicePlace]);

  // The coach's way in: open a practice tool set up with parameters
  // (coach/launchBus.js lists the spec shapes). Registered once below; it
  // always runs the latest render's version. Nothing changes until it's
  // called. Tools are never auto-started (except an Ear Training session,
  // which only opens — its first question waits for Play).
  function launchPractice(spec) {
    const { tool } = spec;
    const finite = (v) => Number.isFinite(v);
    // "Try it in…" (stage 6): the Chord Library on a chord, or a named lesson.
    if (tool === 'chordLibrary' || tool === 'lesson') {
      if (home) {
        setHomeCard(null);
        enteredCardRef.current = null;
        setHome(false);
        setLeftHome(true);
      }
      if (tool === 'chordLibrary') {
        try {
          const key = 'dudestar-p-chord-library';
          const prev = JSON.parse(localStorage.getItem(key)) ?? {};
          localStorage.setItem(key, JSON.stringify({ ...prev, root: spec.root, type: spec.type, bass: 'auto', advanced: false }));
        } catch {
          /* storage unavailable */
        }
        setChordLibN((n) => n + 1);
        setActiveSection('chords');
      } else {
        setTeacherStart((s) => ({ screen: 'lesson', lesson: spec.id, n: s.n + 1 }));
        setActiveSection('teacher');
      }
      window.scrollTo(0, 0);
      return true;
    }
    const tabFor = {
      lick: 'trainer',
      rhythm: 'rhythm',
      scale: 'scalePractice',
      chordChanges: 'guitarChordRhythm',
      bending: 'bending',
      ear: 'ear-training',
      drill: 'drills',
      soloOpener: 'soloOpener',
    };
    if (tool !== 'minuteChanges' && tool !== 'triadNeck' && !tabFor[tool]) return false;
    const trainerOpen = !home && activeSection === 'practice' && practiceTab === 'trainer';
    if (home) {
      setHomeCard(null);
      enteredCardRef.current = null;
      setHome(false);
      setLeftHome(true);
    }
    setActiveSection('practice');
    if (tool === 'triadNeck') {
      setPracticeTab('triadNeck');
      return true;
    }
    if (tool === 'minuteChanges') {
      setPendingMinuteChanges(spec);
      setMinuteSeed({ chords: spec.chords, n: Date.now() });
      setPracticeTab('minuteChanges');
      return true;
    }
    setPracticeTab(tabFor[tool]);

    if (tool === 'lick') {
      lickTrainer.launchLick(spec.lickId, finite(spec.tempoPct) ? spec.tempoPct : undefined, { expectMount: !trainerOpen });
    } else if (tool === 'rhythm') {
      const ex = DRILLS.find((d) => d.id === spec.drillId);
      if (rhythmGame.isPlaying) rhythmGame.stop();
      if (ex) rhythmGame.loadExercise(ex);
      if (finite(spec.bpm)) metronome.setBpm(spec.bpm);
    } else if (tool === 'scale') {
      if (scalePractice.isPlaying) scalePractice.stop();
      setScalePracticeSeed({
        scaleKey: spec.scaleKey,
        root: spec.root,
        mode: spec.mode ?? 'position',
        positionIndex: spec.positionIndex,
        string: spec.string,
        stringCount: spec.stringCount,
        blueNote: spec.blueNote,
        bpm: spec.bpm,
      });
    } else if (tool === 'chordChanges') {
      if (guitarChordRhythm.isPlaying) guitarChordRhythm.stop();
      if (Array.isArray(spec.chords) && spec.chords.length) {
        guitarChordRhythm.setSource('custom');
        guitarChordRhythm.setCustomText(spec.chords.join(' '));
        guitarChordRhythm.setLoop(true);
      }
      guitarChordRhythm.setBeatsPerChord(finite(spec.beatsPerChord) && spec.beatsPerChord > 0 ? spec.beatsPerChord : 4);
      if (finite(spec.bpm)) metronome.setBpm(spec.bpm);
    } else if (tool === 'ear') {
      if (spec.mode && earTraining.modes.some((m) => m.key === spec.mode)) earTraining.setModeKey(spec.mode);
      if (spec.difficulty && earTraining.difficulties.some((d) => d.key === spec.difficulty)) earTraining.setDifficultyKey(spec.difficulty);
      if (spec.practiceMode && earTraining.practiceModes.some((m) => m.key === spec.practiceMode)) earTraining.setPracticeMode(spec.practiceMode);
      if (!earTraining.open) earTraining.start();
    } else if (tool === 'drill') {
      const ex = DRILLS.find((d) => d.id === spec.drillId);
      if (drill.isPlaying) drill.pause();
      if (ex) drill.loadExercise(ex, 'drills');
      if (finite(spec.bpm)) metronome.setBpm(spec.bpm);
    } else if (tool === 'soloOpener') {
      if (soloOpener.isPlaying) soloOpener.stop();
      // The panel offers 2 / 4 / 8 bars: the nearest of those.
      if (finite(spec.bars)) soloOpener.setBars([2, 4, 8].reduce((best, n) => (Math.abs(n - spec.bars) < Math.abs(best - spec.bars) ? n : best), 4));
      if (finite(spec.bpm)) metronome.setBpm(spec.bpm);
    }
    return true;
  }
  const launchPracticeRef = useRef(launchPractice);
  launchPracticeRef.current = launchPractice;
  useEffect(
    () =>
      registerLauncher((spec) => {
        const ok = launchPracticeRef.current(spec);
        // Bring the tool itself into view (on phones it sits below the
        // stats tiles); the tab row lands just under the coach banner.
        if (ok)
          setTimeout(() => {
            const tabs = document.querySelector('.practice-tabs');
            if (tabs) tabs.scrollIntoView({ block: 'start', behavior: 'smooth' });
          }, 350);
        return ok;
      }),
    []
  );

  // Solo Opener also drives the shared metronome — same "leaving
  // Practice/switching tabs stops it" rule as Chord Rhythm above.
  useEffect(() => {
    if (soloOpener.isPlaying && activeSection !== 'practice') {
      soloOpener.stop();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeSection]);

  useEffect(() => {
    if (soloOpener.isPlaying && practiceTab !== 'soloOpener') {
      soloOpener.stop();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [practiceTab]);

  // Silences the plain click (without touching the user's own click
  // volume/mute — see useMetronome's setSilenced comment) whenever either:
  // Drum Machine-only sound source is active, or a Practice Drill's Live
  // Playback is in "Hear It" mode. The drill still drives its stepping off
  // this exact metronome instance either way (see usePracticeDrill.js's
  // header comment) — silencing only zeroes the click's own audio output,
  // the scheduler/currentBeat/tempo keep running so playback timing and
  // note audio (playNote, triggered per beat when hearAudio is on) stay
  // exactly in sync. Combined into one derived boolean since setSilenced is
  // a plain overwrite, not additive — either source turning its own
  // condition off must not un-silence a click the other source still wants
  // muted. Requires drill.exercise too: exit()/loadExercise() don't reset
  // mode/hearAudio, so without this a drill exited while in Live+Hear mode
  // would leave the standalone Metronome (and every other view) silenced
  // with no exercise loaded and no way to tell why.
  const drillHearSilencesClick = !!drill.exercise && drill.mode === 'live' && drill.hearAudio;
  useEffect(() => {
    metronome.setSilenced(drums.clickSilenced || drillHearSilencesClick);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [drums.clickSilenced, drillHearSilencesClick]);
  const [progressionText, setProgressionText] = useState('');
  // Guitar -> Chord Library: the voicing shown on the Stage neck
  // ({position, tuning, labelMode} | null), set by ChordLibraryView.
  const [chordLibStage, setChordLibStage] = useState(null);
  // Studies -> Chord Structure: the shape it shows on the neck ({position, tuning, labelMode} | null)
  const [chordBuilderStage, setChordBuilderStage] = useState(null);
  const [gpSheetOpen, setGpSheetOpen] = useState(false);
  const [triadNeckStage, setTriadNeckStage] = useState(null); // Practice -> Triads across the neck
  const [jamStage, setJamStage] = useState(null); // Create -> Improvise -> Jam: the scale box
  const [jamSeed, setJamSeed] = useState(null); // a Band song opened in the Jam {songId, name, back, n}
  const [triadStage, setTriadStage] = useState(null); // Theory -> Triads: the open unit's neck
  // The teacher's neck: null = no neck (outside a lesson), {position} in a lesson.
  const [teacherStage, setTeacherStage] = useState(null);
  // the piano teacher's keys (v1.0.294): {playNotes, fingerNumbers, quizFeedbackKey}; null = no keyboard
  const [pianoTeacherStage, setPianoTeacherStage] = useState(null);
  const pianoTeacherNoteRef = useRef(null);
  // Which teacher screen the home card opened: {screen, n} (n re-keys the view).
  const [teacherStart, setTeacherStart] = useState({ screen: 'today', n: 0 });
  // Bass Practice opened on one exercise (the home's next step): {id, key, rootString, n}.
  const [bassStart, setBassStart] = useState(null);
  const [chordLibN, setChordLibN] = useState(0);
  // Theory opens on its course list (flow review 2026-11-06).
  const [studiesBrowse, setStudiesBrowse] = useState(true);
  // Piano -> Chord Library: the voicing's keys [{midi, hand, finger}] and the
  // handler that hears the keys played on the Stage keyboard.
  const [pianoChordKeys, setPianoChordKeys] = useState(null);
  // <900px = the phone/tablet layout (neck/keys pinned above the bottom tabs).
  const [narrowScreen, setNarrowScreen] = useState(() => typeof window !== 'undefined' && !!window.matchMedia?.('(max-width: 899px)').matches);
  useEffect(() => {
    const mq = window.matchMedia?.('(max-width: 899px)');
    if (!mq) return undefined;
    const on = () => setNarrowScreen(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
  const pianoChordNoteRef = useRef(null);
  const addToCompose = useCallback((symbol) => {
    if (symbol) setProgressionText((prev) => (prev.trim() ? `${prev.trim()} ${symbol}` : symbol));
  }, []);
  const [activeIndex, setActiveIndex] = useState(0);
  const [mode, setMode] = useState('chord');
  const [labelMode, setLabelMode] = useState('note');
  // Own dedicated label-mode state (not the Compose view's `labelMode`
  // above) — same reasoning as usePracticeDrill's own noteLabelMode:
  // switching how Scale Practice's neck labels notes shouldn't also change
  // what Compose is showing, and vice versa.
  const [scalePracticeLabelMode, setScalePracticeLabelMode] = useState('note');
  const [autoPlay, setAutoPlay] = useState(false);
  // One position index per progression slot, so each chord remembers its
  // own shape instead of resetting to Open whenever you switch away from it.
  const [positionIndexByChord, setPositionIndexByChord] = useState([]);
  const [selectedArtist, setSelectedArtist] = useState('slash');
  const [emotionKey, setEmotionKey] = useState(null);
  const [lick, setLick] = useState(null);
  const [lickTempo, setLickTempo] = useState(1); // 0.5x/0.75x/1x playback speed multiplier, Lick Library only
  const [motifKind, setMotifKind] = useState('original');
  const [playingNoteOrder, setPlayingNoteOrder] = useState(null);
  const [phrase, setPhrase] = useState(null);
  const [phrasePlayingOrder, setPhrasePlayingOrder] = useState(null);
  const [callResponse, setCallResponse] = useState(null);
  const [crPlaying, setCrPlaying] = useState(null);
  const [soloFeedback, setSoloFeedback] = useState(null);
  const [colorMode, setColorMode] = useState('chord');
  // One inversion per progression slot (piano's equivalent of
  // positionIndexByChord below), so setting an inversion for one chord
  // never touches any other chord's own choice — unlike guitar's
  // selectPosition, which deliberately re-arranges every other chord for
  // comfort/melodic matching, piano inversion is a pure per-chord pick
  // with no cross-chord side effect, per explicit request. Every chord
  // defaults to root position until the player picks otherwise.
  const [pianoInversionByChord, setPianoInversionByChord] = useState([]);
  const [twoHandView, setTwoHandView] = useState(false);
  const [showHeatMap, setShowHeatMap] = useState(false);
  // Compose -> Smooth: triad voice-leading overlay (guitar only — see
  // music/triadVoiceLeading.js). Off by default so it never changes what
  // Compose shows unless explicitly turned on.
  const [smoothMode, setSmoothMode] = useState(false);
  // Piano's own Smooth — same idea, different engine (pianoVoiceLeading.js):
  // overlays a per-chord inversion choice on TOP of pianoInversionByChord's
  // manual picks (which stay intact underneath, exactly like guitar's own
  // Smooth doesn't erase positionIndexByChord), picked to minimize how far
  // the chord tones move from one chord to the next.
  const [pianoSmoothMode, setPianoSmoothMode] = useState(false);
  // Compose -> Capo: which fret a capo sits on (0 = none). The chords typed
  // in the progression field always represent the shape being fingered, not
  // the sounding pitch — see music/capo.js's soundingChordText for how the
  // actual sounding chord is derived from this.
  const [capoFret, setCapoFret] = useState(0);

  // Load a shared progression from the URL once, on first mount — a link
  // like ?p=C+G+Am+F&capo=2&mode=triad fully restores what was shared,
  // the same three fields a manual "Save" snapshot captures (see
  // useSavedProgressions.js). Runs before the Compose empty-state would
  // otherwise render, since progressionText starts populated instead of ''.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const sharedText = params.get('p');
    if (!sharedText) return;
    setProgressionText(sharedText);
    const sharedCapo = Number(params.get('capo'));
    if (Number.isFinite(sharedCapo) && sharedCapo > 0) setCapoFret(sharedCapo);
    const sharedMode = params.get('mode');
    if (sharedMode === 'triad' || sharedMode === 'chord') setMode(sharedMode);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Auto-logs the "recent" trail (useSavedProgressions.js) — debounced
  // internally so this only records once typing actually pauses.
  useEffect(() => {
    savedProgressions.trackRecent({ text: progressionText, capoFret, mode });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [progressionText, capoFret, mode]);

  // Compose -> Training handoff: captured progression "groups" (each one a
  // snapshot of progressionText + every chord's resolved fretboard voicing +
  // the mode/capo that produced it), built up one at a time by re-using the
  // SAME progression editor already on screen rather than a parallel
  // per-group editor UI — see buildCurrentTrainingGroup below. Sent as a
  // whole to Practice -> Chord Changes (useGuitarChordRhythm's
  // loadGroupsFromCompose) once the player is done adding groups.
  const [trainingGroups, setTrainingGroups] = useState([]);
  const [trainingFlowOpen, setTrainingFlowOpen] = useState(false);
  const [clickedNote, setClickedNote] = useState(null);
  // The last note clicked anywhere on the neck — the Voice Leading Assistant's
  // idea of "where the player currently is," since the app has no other
  // note-level cursor concept.
  const [lastPlayedNote, setLastPlayedNote] = useState(null);

  // "C G Am F" -> [{ text: 'C', parsed: {...} }, { text: 'G', parsed: {...} }, ...]
  // parsed is null for a token that isn't a recognized chord, so it still
  // shows up as a chip (visibly invalid) without breaking navigation between
  // the valid ones around it.
  const progression = useMemo(() => {
    return progressionText
      .split(/\s+/)
      .map((text) => text.trim())
      .filter((text) => text.length > 0)
      // Root letter always displayed uppercase (Em, not em) — normalized
      // here, at the one place progression tokens are built, so every
      // consumer (chord chips, the fretboard's position roadmap, lick/phrase
      // labels, etc.) inherits it automatically instead of each needing its
      // own fix. Quality suffix (m, maj7, dim, sus4, ...) is untouched — see
      // capitalizeChordRoot.
      .map((text) => capitalizeChordRoot(text))
      // "AM" always means minor here, not major — see
      // normalizeAmbiguousMinorM's own comment for why — so it's rewritten
      // to the unambiguous "Am" before it's ever displayed, not just before
      // parsing.
      .map((text) => normalizeAmbiguousMinorM(text))
      .map((text) => ({ text, parsed: parseChordSymbol(text) }));
  }, [progressionText]);

  // Detected parent key + suggested solo scales for the whole progression —
  // see music/scaleAnalyzer.js. Recomputes (and so "updates automatically")
  // whenever the progression itself changes.
  const scaleAnalysis = useMemo(() => analyzeScale(progression), [progression]);

  // Compose -> Capo: what the typed shapes actually sound like with the
  // capo on — null with no capo, so ComposeView can skip the extra line
  // entirely rather than show a redundant "sounds as: <same text>".
  const soundingProgressionText = useMemo(() => {
    if (!capoFret || progression.length === 0) return null;
    return progression.map((chord) => soundingChordText(chord.text, capoFret)).join(' ');
  }, [progression, capoFret]);

  // The key the progression actually sounds in with the capo on — derived
  // from the same scaleAnalysis every other key display already uses, just
  // transposed by capoFret, so it never disagrees with scaleAnalysis.key
  // (the fingered-shape key already shown next to Transpose).
  const soundingKey = capoFret ? soundingKeyName(scaleAnalysis?.key, capoFret) : null;

  // Every progression chord's playable positions, computed up front (not
  // just the active one) so a position choice on one chord can be compared
  // against every other chord's own positions for fret-proximity syncing.
  const chordPositionsList = useMemo(
    () => progression.map((chord) => computeChordPositions(chord.text, mode)),
    [progression, mode]
  );

  // Compose -> Smooth: one greedily-chosen triad shape per chord, each
  // picked to keep as many fingers stationary as possible versus the
  // previous chord's own chosen shape (see music/triadVoiceLeading.js).
  // Only computed while the mode is actually on — this is guitar-specific
  // and otherwise unused.
  //
  // Anchored on whatever position the player has manually picked for the
  // first chord via the normal (non-Smooth) Position Controls
  // (positionIndexByChord[0] — same state selectPosition/stepPosition
  // already write to), so moving that first chord's shape up/down the neck
  // moves the whole Smooth sequence with it instead of the sequence always
  // restarting from its own independent default.
  const voiceLeadingAnchor = chordPositionsList[0]?.positions[positionIndexByChord[0] ?? 0] ?? null;
  const voiceLeadingSequence = useMemo(
    () => (smoothMode ? computeVoiceLeadingSequence(progression, voiceLeadingAnchor) : []),
    [smoothMode, progression, voiceLeadingAnchor]
  );

  // The active chord's chosen shape, flattened into the fretted-string list
  // Fretboard's voiceLeadingNotes prop expects, with each note tagged pivot
  // (gold, unchanged from the previous chord) vs. moving (accent blue).
  const voiceLeadingNotes = useMemo(() => {
    const entry = voiceLeadingSequence[activeIndex];
    if (!entry) return [];
    return entry.position.strings
      .map((s, i) =>
        s.fret !== null
          ? { string: i, fret: s.fret, label: s.label, finger: entry.fingers[i], isPivot: entry.pivotMask[i] }
          : null
      )
      .filter(Boolean);
  }, [voiceLeadingSequence, activeIndex]);

  // Recommended left-hand movement across the whole progression (one step
  // per chord, using each chord's actual synced position) — see
  // music/positionRoadmap.js.
  const roadmap = useMemo(
    () => buildPositionRoadmap({ progression, chordPositionsList, positionIndexByChord }),
    [progression, chordPositionsList, positionIndexByChord]
  );

  // Roadmap picker (v1.0.175): a chord's other shapes near its neighbours;
  // choosing one changes ONLY that chord (selectPosition would re-arrange
  // every other chord) and makes it the active chord, so the neck shows it.
  const roadmapShapes = useCallback(
    (i) =>
      nearbyShapes({
        steps: roadmap?.steps,
        index: i,
        positions: chordPositionsList[i]?.positions,
        current: positionIndexByChord[i] ?? 0,
      }),
    [roadmap, chordPositionsList, positionIndexByChord]
  );
  const pickRoadmapShape = useCallback((chordIndex, positionIndex) => {
    setPositionIndexByChord((prev) => prev.map((v, i) => (i === chordIndex ? positionIndex : v)));
    setActiveIndex(chordIndex);
  }, []);

  // Keep activeIndex in range when the progression shrinks (e.g. deleting chords).
  useEffect(() => {
    if (activeIndex >= progression.length) {
      setActiveIndex(Math.max(0, progression.length - 1));
    }
  }, [progression.length, activeIndex]);

  // Keep positionIndexByChord the same length as the progression, clamping
  // any stored index that no longer fits (e.g. mode switched to triad and
  // that chord now has a different number of positions).
  useEffect(() => {
    setPositionIndexByChord((prev) =>
      progression.map((_, i) => {
        const maxIndex = Math.max(0, (chordPositionsList[i]?.positions.length ?? 1) - 1);
        return Math.min(prev[i] ?? 0, maxIndex);
      })
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [progression.length, mode]);

  // Keep pianoInversionByChord the same length as the progression — new
  // slots default to root position, same "root unless you say otherwise"
  // rule every chord already gets. Unlike positionIndexByChord above, there's
  // no clamping needed: every chord always has exactly the same 3 inversion
  // options (root/1st/2nd), regardless of quality or mode.
  useEffect(() => {
    setPianoInversionByChord((prev) => progression.map((_, i) => prev[i] ?? DEFAULT_INVERSION));
  }, [progression.length]);

  // Selecting a position for one chord also "arranges" every other chord in
  // the progression: each one snaps to whichever of its own positions best
  // matches by a combination of physical comfort (fret distance, staying on
  // the same strings) and melodic smoothness (how far the top note moves) —
  // see music/matchPosition.js. Fret distance alone isn't enough: two
  // positions can share a fret number while using completely different
  // strings, which is a hand jump, not a comfortable match.
  function selectPosition(chordIndex, positionIndex) {
    const targetPosition = chordPositionsList[chordIndex]?.positions[positionIndex];
    if (!targetPosition) return;

    setPositionIndexByChord(() =>
      chordPositionsList.map((cp, i) => {
        if (i === chordIndex) return positionIndex;
        if (cp.positions.length === 0) return 0;
        return findClosestPositionIndex(cp.positions, targetPosition);
      })
    );
  }

  function stepPosition(direction) {
    const cp = chordPositionsList[activeIndex];
    if (!cp || cp.positions.length === 0) return;
    const current = positionIndexByChord[activeIndex] ?? 0;
    const next = (current + direction + cp.positions.length) % cp.positions.length;
    selectPosition(activeIndex, next);
  }

  // Piano's equivalent of selectPosition — deliberately NOT like guitar's
  // own version: sets ONLY the given chord's inversion, with no
  // cross-chord re-arranging. Each chord's inversion is an independent
  // choice (default root position) unless Smooth mode overlays its own
  // computed choice on top for display — see pianoDisplayInversionByChord
  // below.
  function selectChordInversion(chordIndex, inversionKey) {
    setPianoInversionByChord((prev) => prev.map((key, i) => (i === chordIndex ? inversionKey : key ?? DEFAULT_INVERSION)));
  }

  // Piano's equivalent of stepPosition above — same shared ArrowUp/ArrowDown
  // shortcut, see shortcutActions.js's own comment on why this is one
  // action rather than two. Steps the ACTIVE chord's own inversion only.
  function stepInversion(direction) {
    const keys = CHORD_INVERSIONS.map((inv) => inv.key);
    const current = keys.indexOf(pianoInversionByChord[activeIndex] ?? DEFAULT_INVERSION);
    const next = (current + direction + keys.length) % keys.length;
    selectChordInversion(activeIndex, keys[next]);
  }

  const activeChordText = progression[activeIndex]?.text ?? '';
  const activeChordPositions = chordPositionsList[activeIndex] ?? { isValid: false, positions: [], bassNotInTriad: false };
  const { isValid, positions, bassNotInTriad } = activeChordPositions;
  const hasPositions = positions.length > 0;
  const currentIndex = Math.min(positionIndexByChord[activeIndex] ?? 0, Math.max(0, positions.length - 1));
  const currentPosition = hasPositions ? positions[currentIndex] : null;

  const chordColor = colorForChord(activeChordText);

  // Wraps around at the end, same as handleNextChord below — on the last
  // chord, "next" is the progression looping back to the first chord, not
  // nothing. Only meaningful with 2+ chords (a single chord has no "next").
  const nextIndex = progression.length > 1 ? (activeIndex + 1) % progression.length : null;
  const nextChordText = nextIndex !== null ? progression[nextIndex]?.text ?? null : null;
  // The actual position the next chord will show once you navigate to it —
  // same positionIndexByChord/chordPositionsList the comfort+melodic sync
  // (matchPosition.js) already keeps in agreement with the active chord, so
  // landing notes and the voice-leading hint always match what Next-chord
  // navigation is about to display, instead of guessing independently.
  const nextPositionList = nextIndex !== null ? chordPositionsList[nextIndex]?.positions ?? [] : [];
  const nextPosition = nextIndex !== null ? nextPositionList[positionIndexByChord[nextIndex] ?? 0] ?? null : null;

  // The next chord's own root/3rd/5th (and bass) — see music/voiceLeading.js.
  const landingNotes = useMemo(() => {
    if (!nextPosition) return [];
    return computeLandingNotes(nextPosition);
  }, [nextPosition]);

  const voiceLeadingMessage = useMemo(() => {
    if (!nextPosition || !lastPlayedNote) return null;
    return voiceLeadingHint(nextPosition, lastPlayedNote);
  }, [nextPosition, lastPlayedNote]);

  function handleNoteClick(info) {
    setClickedNote(info);
    setLastPlayedNote({ string: info.string, fret: info.fret });
  }

  // Heat Map and Tension Meter both need "what key are we in" for the
  // active chord — the whole-progression scaleAnalysis when there's one,
  // otherwise a single-chord best guess (see scaleAnalyzer.js).
  const activeParsed = progression[activeIndex]?.parsed ?? null;

  // Compose -> Bass: a single root-note dot per chord (not a full 4-string
  // shape — see music/bassPositions.js's own comment), recomputed only when
  // Bass is actually selected, so Guitar/Piano mode never pay for this.
  const bassRootPosition = useMemo(
    () => (instrument === 'bass' ? computeBassRootPosition(activeParsed?.root ?? null) : null),
    [instrument, activeParsed]
  );
  const bassFretKey = bassRootPosition
    ? bassRootPosition.strings.map((s) => (s.fret === null ? 'x' : s.fret)).join('-')
    : null;

  // Compose -> Smooth (piano): one greedily-chosen inversion per chord,
  // each picked to minimize how far the chord tones move versus the
  // previous chord's own chosen voicing (see music/pianoVoiceLeading.js —
  // the piano analogue of voiceLeadingSequence above). Anchored on
  // whatever inversion the player has manually picked for the first chord
  // via the normal (non-Smooth) Inversion Controls, same rationale as
  // guitar's own anchor.
  const pianoVoiceLeadingSequence = useMemo(
    () => (pianoSmoothMode ? computePianoVoiceLeadingSequence(progression, pianoInversionByChord[0] ?? DEFAULT_INVERSION) : []),
    [pianoSmoothMode, progression, pianoInversionByChord]
  );

  // What inversion the ACTIVE chord actually displays as — Smooth's
  // computed pick when it's on, otherwise exactly whatever was manually
  // set for that one chord (defaulting to root), never anything borrowed
  // from another chord's own setting.
  const activePianoInversion = pianoSmoothMode
    ? pianoVoiceLeadingSequence[activeIndex]?.inversionKey ?? DEFAULT_INVERSION
    : pianoInversionByChord[activeIndex] ?? DEFAULT_INVERSION;

  // Root position by default; the Inversion Controls (piano only) rotate
  // which tone sits lowest, per chord. Computed once and reused by both
  // the Stage display and the two playback call sites below, so what's
  // shown/highlighted always matches what's actually heard — inverting the
  // display without inverting playback would be a silent (pun intended)
  // inconsistency.
  const pianoChordTones = useMemo(() => {
    if (!activeParsed) return [];
    const inverted = applyInversion(computePianoChordTones(activeParsed), activePianoInversion);
    return twoHandView ? applyTwoHandVoicing(inverted) : inverted;
  }, [activeParsed, activePianoInversion, twoHandView]);
  const pianoChordToneSummary = pianoChordTones.length > 0 ? inversionSummary(pianoChordTones, noteNameForMidi) : '';
  // heatMap.js builds a MAJOR scale from this tonic, so a minor key passes
  // its relative major (same notes: A minor -> C).
  const heatMapTonicPitchClass = scaleAnalysis
    ? (scaleAnalysis.tonicPitchClass + (scaleAnalysis.mode === 'minor' ? 3 : 0)) % 12
    : activeParsed
      ? guessTonicPitchClass(activeParsed.root.pitchClass, activeParsed.qualityKey)
      : null;

  // Notes of the detected scale (and passing/avoid tones) near the current
  // shape — chord tones themselves are skipped here since the normal
  // fretboard dots already show those; see music/heatMap.js.
  const heatMapNotes = useMemo(() => {
    if (!showHeatMap || !activeParsed || !currentPosition) return [];
    const frets = currentPosition.strings.filter((s) => s.fret !== null && s.fret !== 0).map((s) => s.fret);
    const fretStart = frets.length > 0 ? Math.min(...frets) - 2 : 0;
    const fretEnd = frets.length > 0 ? Math.max(...frets) + 2 : 4;
    return computeHeatMapNotes({
      rootPitchClass: activeParsed.root.pitchClass,
      qualityKey: activeParsed.qualityKey,
      tonicPitchClass: heatMapTonicPitchClass,
      fretStart,
      fretEnd,
    }).filter((n) => n.tier !== 'chord');
  }, [showHeatMap, activeParsed, currentPosition, heatMapTonicPitchClass]);

  const tension = useMemo(() => {
    if (!activeParsed) return null;
    return computeTension({
      chordRootPitchClass: activeParsed.root.pitchClass,
      tonicPitchClass: heatMapTonicPitchClass,
      lastPlayedNoteRole: clickedNote?.role ?? null,
    });
  }, [activeParsed, heatMapTonicPitchClass, clickedNote]);

  // A stable fingerprint of what's currently on the neck, so auto-play only
  // fires when the actual note pattern changes (not on every keystroke while
  // typing, since parsing re-runs then too).
  const fretKey = currentPosition
    ? currentPosition.strings.map((s) => (s.fret === null ? 'x' : s.fret)).join('-')
    : null;

  useEffect(() => {
    if (!autoPlay) return;
    if (instrument === 'piano') {
      if (activeParsed) playPianoChord(pianoChordTones.map((n) => n.midi));
      return;
    }
    if (instrument === 'bass') {
      if (bassRootPosition) playBassNote(bassPositionToMidi(bassRootPosition));
      return;
    }
    if (currentPosition) playPosition(currentPosition.strings, capoFret);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fretKey, bassFretKey, autoPlay, instrument, pianoChordTones, capoFret]);

  // A lick is anchored to the currently shown shape (via position.baseFret) —
  // once that shape changes, the old lick's markers would no longer line up
  // with what's on screen, so clear it rather than show something stale.
  // Call & Response is anchored the same way, so it clears here too.
  useEffect(() => {
    setLick(null);
    setMotifKind('original');
    setPlayingNoteOrder(null);
    setCallResponse(null);
    setCrPlaying(null);
    setSoloFeedback(null);
  }, [fretKey, activeChordText]);

  // A built phrase spans the whole progression (one bar per chord), so it
  // goes stale when the progression itself changes, not just the active
  // chord — cleared separately from the lick/call-response above.
  useEffect(() => {
    setPhrase(null);
    setPhrasePlayingOrder(null);
    setSoloFeedback(null);
  }, [progressionText]);

  // The lick actually shown/played — either exactly as generated, or one of
  // Motif Development's algorithmic transforms of it (switchable instantly,
  // no regeneration needed). See music/motifDevelopment.js.
  const displayedLick = useMemo(() => {
    if (!lick || motifKind === 'original') return lick;
    return { ...lick, notes: developMotif(motifKind, lick.notes, lick.chordSymbol) };
  }, [lick, motifKind]);

  function handlePlay() {
    if (instrument === 'piano') {
      if (activeParsed) playPianoChord(pianoChordTones.map((n) => n.midi));
      return;
    }
    if (instrument === 'bass') {
      if (bassRootPosition) playBassNote(bassPositionToMidi(bassRootPosition));
      return;
    }
    if (currentPosition) playPosition(currentPosition.strings, capoFret);
  }

  // Loads a curated Lick Library entry (music/lickLibrary.js) as the active
  // lick — replaces the old random generateLick() call, but the lick still
  // flows through the exact same displayedLick/Motif Development/Solo Coach
  // machinery below, since a library entry has the same {notes, chordSymbol,
  // ...} shape a generated one did.
  function handleSelectLibraryLick(entry) {
    setLick(entry);
    setMotifKind('original');
    setSoloFeedback(null);
    // A previously-built phrase otherwise permanently outranks any lick
    // selected afterward (soloCoachSubject always prefers a phrase when one
    // exists) — clearing it here means Solo Coach follows whichever you
    // picked most recently, matching what you'd actually expect to see.
    setPhrase(null);
    setPhrasePlayingOrder(null);
  }

  function handlePlayLick() {
    if (!displayedLick) return;
    // Tempo scales note duration, not pitch — a higher multiplier (faster)
    // means shorter durations, hence the inverse.
    const notes = displayedLick.notes.map((n) => ({ ...n, durationMultiplier: (n.durationMultiplier ?? 1) / lickTempo }));
    playLick(notes, {
      onNoteStart: (note) => setPlayingNoteOrder(note.order),
      onDone: () => setPlayingNoteOrder(null),
    });
  }

  const flatPhraseNotes = useMemo(() => (phrase ? flattenPhrase(phrase) : []), [phrase]);

  // Solo Coach analyzes whichever generated solo is available — a built
  // Phrase Builder phrase preferred (it's the fullest "solo," and the only
  // one with real bar-to-bar position data for the "stayed in one position
  // too long" check), falling back to a plain generated lick.
  const soloCoachSubject = phrase
    ? { notes: flatPhraseNotes, roadmap, label: 'the built phrase' }
    : displayedLick
      ? { notes: displayedLick.notes, roadmap: null, label: `the ${activeChordText} lick` }
      : null;

  function handleAnalyzeSolo() {
    if (!soloCoachSubject) return;
    setSoloFeedback(analyzeSolo({ notes: soloCoachSubject.notes, roadmap: soloCoachSubject.roadmap }));
  }

  // Whatever's actually sounding right now takes over the fretboard overlay
  // — a playing phrase bar, or a playing call/response side — falling back
  // to the regular generated lick the rest of the time. Reuses the exact
  // same lick-marker rendering and "now playing" ring Fretboard already has;
  // notes carry their own real string/fret, so they don't depend on
  // whichever chord happens to be "active."
  const isPhrasePlaying = phrase && phrasePlayingOrder !== null;
  const isCallResponsePlaying = callResponse && crPlaying !== null;
  const fretboardLick = isPhrasePlaying
    ? { notes: flatPhraseNotes }
    : isCallResponsePlaying
      ? { notes: crPlaying.which === 'call' ? callResponse.call.notes : callResponse.response.notes }
      : displayedLick;
  const fretboardPlayingOrder = isPhrasePlaying ? phrasePlayingOrder : isCallResponsePlaying ? crPlaying.order : playingNoteOrder;

  function handleArtistChange(artistKey) {
    setSelectedArtist(artistKey);
    setLick(null);
    setMotifKind('original');
    setPlayingNoteOrder(null);
    setSoloFeedback(null);
  }

  function handleEmotionChange(key) {
    setEmotionKey(key);
    setLick(null);
    setMotifKind('original');
    setPlayingNoteOrder(null);
    setPhrase(null);
    setCallResponse(null);
    setSoloFeedback(null);
  }

  function handleMotifChange(kind) {
    setMotifKind(kind);
    setPlayingNoteOrder(null);
  }

  function handleBuildPhrase() {
    setPhrase(buildPhrase({ artistKey: selectedArtist, progression, chordPositionsList, positionIndexByChord, emotionKey }));
    setPhrasePlayingOrder(null);
    setSoloFeedback(null);
  }

  function handlePlayPhrase() {
    if (!phrase) return;
    playLick(flattenPhrase(phrase), {
      onNoteStart: (note) => setPhrasePlayingOrder(note.order),
      onDone: () => setPhrasePlayingOrder(null),
    });
  }

  function handleBuildCallResponse() {
    if (!currentPosition) return;
    setCallResponse(
      buildCallAndResponse({ artistKey: selectedArtist, chordSymbol: activeChordText, position: currentPosition, emotionKey })
    );
    setCrPlaying(null);
  }

  function handlePlayCall() {
    if (!callResponse) return;
    playLick(callResponse.call.notes, {
      onNoteStart: (note) => setCrPlaying({ which: 'call', order: note.order }),
      onDone: () => setCrPlaying(null),
    });
  }

  function handlePlayResponse() {
    if (!callResponse) return;
    playLick(callResponse.response.notes, {
      onNoteStart: (note) => setCrPlaying({ which: 'response', order: note.order }),
      onDone: () => setCrPlaying(null),
    });
  }

  function handlePlayCallAndResponse() {
    if (!callResponse) return;
    const callLength = callResponse.call.notes.length;
    const combined = [...callResponse.call.notes, ...callResponse.response.notes].map((n, i) => ({ ...n, order: i + 1 }));
    playLick(combined, {
      onNoteStart: (note) =>
        setCrPlaying(
          note.order <= callLength
            ? { which: 'call', order: note.order }
            : { which: 'response', order: note.order - callLength }
        ),
      onDone: () => setCrPlaying(null),
    });
  }

  // Static Overview shows the whole exercise at once (start note emphasized,
  // and — while playing — the active step marked 'current' the same red,
  // pulsing-ring way Live Playback marks it, so the layout never moves but
  // the "you are here" dot still advances with the metronome); Live
  // Playback instead shows only current/next/one-past around the active
  // step, panning as it goes — see components/Fretboard/Fretboard.jsx for
  // tier styling.
  const drillNotes = useMemo(() => {
    if (!drill.exercise) return [];
    const { sequence } = drill.exercise;
    // 1-based position in the exercise's own play order — attached
    // regardless of labelMode so Fretboard can show it on demand (see
    // usePracticeDrill's noteLabelMode) without needing the whole sequence
    // separately.
    if (drill.mode === 'static') {
      return sequence.map((s, i) => ({
        ...s,
        order: i + 1,
        tier: i === drill.stepIndex ? 'current' : i === 0 ? 'start' : 'all',
      }));
    }
    const notes = [];
    const current = sequence[drill.stepIndex];
    if (current) notes.push({ ...current, order: drill.stepIndex + 1, tier: 'current' });
    const nextIndex = (drill.stepIndex + 1) % sequence.length;
    if (nextIndex !== drill.stepIndex) notes.push({ ...sequence[nextIndex], order: nextIndex + 1, tier: 'next' });
    const prevIndex = (drill.stepIndex - 1 + sequence.length) % sequence.length;
    if (prevIndex !== drill.stepIndex && prevIndex !== nextIndex) notes.push({ ...sequence[prevIndex], order: prevIndex + 1, tier: 'past' });
    return notes;
  }, [drill.exercise, drill.mode, drill.stepIndex]);

  // Piano's equivalent of drillNotes above — same tiered {order, tier}
  // entries, just each {string, fret} converted to a MIDI note via the
  // string's own open pitch (same math as chordsByEar.js's midiForCell).
  // Reuses drillNotes directly rather than recomputing from drill.exercise
  // a second time, so this and the Fretboard's own drill display can never
  // drift out of sync with each other. This is what lets a Scales/Circle of
  // Fifths practice drill (loaded via the Studies course's own "Load
  // Practice" button, not gated to guitar-only) actually show current/
  // next/past note highlighting on the piano keyboard — previously that
  // case rendered a blank keyboard (see stagePianoProps below).
  const pianoDrillNotes = useMemo(
    () =>
      drillNotes
        .filter((n) => n.string != null && n.fret != null)
        .map((n) => ({ midi: STANDARD_TUNING[n.string].baseMidi + n.fret, order: n.order, tier: n.tier })),
    [drillNotes]
  );

  // Rhythm Practice's own current/next/past highlighting — same shape and
  // DRILL_TIER_STYLE tiers as drillNotes above, computed separately since
  // it's driven by useRhythmGame's own stepIndex rather than usePracticeDrill's.
  // stepIndex starts at -1 (nothing played yet), so nothing renders until
  // the first beat of a session.
  const rhythmGameDrillNotes = useMemo(() => {
    if (!rhythmGame.exercise || rhythmGame.stepIndex < 0) return [];
    const { sequence } = rhythmGame.exercise;
    const notes = [];
    const current = sequence[rhythmGame.stepIndex];
    if (current) notes.push({ ...current, order: rhythmGame.stepIndex + 1, tier: 'current' });
    const nextIndex = rhythmGame.stepIndex + 1;
    if (nextIndex < sequence.length) notes.push({ ...sequence[nextIndex], order: nextIndex + 1, tier: 'next' });
    const prevIndex = rhythmGame.stepIndex - 1;
    if (prevIndex >= 0) notes.push({ ...sequence[prevIndex], order: prevIndex + 1, tier: 'past' });
    return notes;
  }, [rhythmGame.exercise, rhythmGame.stepIndex]);

  // Scale Practice's fretboard overlay: the whole shape (shapeNotes) stays
  // visible at all times — whether playing or not — with whichever note the
  // metronome is currently on tagged isCurrent (Fretboard.jsx renders that
  // as the same red, pulsing-ring "now playing" marker Practice Drills'
  // Static Overview uses). Matches by string+fret rather than indexing
  // shapeNotes directly, since `sequence` (what stepIndex indexes into) is
  // the up-and-down version of shapeNotes and revisits some notes twice.
  const scalePracticeShapeNotes = useMemo(() => {
    const shapeNotes = scalePractice.exercise?.shapeNotes ?? [];
    if (scaleFree.phase !== 'idle') return shapeNotes.map((n) => (scaleFree.hits.has(n.string + ':' + n.fret) ? { ...n, isHit: true } : n));
    if (!scalePractice.isPlaying || scalePractice.stepIndex < 0) return shapeNotes;
    const current = scalePractice.exercise?.sequence?.[scalePractice.stepIndex];
    if (!current) return shapeNotes;
    return shapeNotes.map((n) => (n.string === current.string && n.fret === current.fret ? { ...n, isCurrent: true } : n));
  }, [scalePractice.exercise, scalePractice.isPlaying, scalePractice.stepIndex, scaleFree.phase, scaleFree.hits]);

  // C major reference positions for the Studies -> CAGED course — cheap to
  // recompute per render, same as every other derived value here.
  const cagedPositions = useMemo(() => computeChordPositions(cagedKey, 'chord').positions, [cagedKey]);
  const cagedTriadPositions = useMemo(() => computeChordPositions(cagedKey, 'triad').positions, [cagedKey]);
  const activeCagedLesson = CAGED_LESSONS.find((l) => l.id === studiesLessonId) ?? CAGED_LESSONS[0];
  const cagedVars = useMemo(
    () => cagedLessonVars(cagedKey, cagedPositions, cagedTriadPositions),
    [cagedKey, cagedPositions, cagedTriadPositions]
  );
  const shapeShiftSteps = useMemo(() => buildShapeShiftSteps(cagedPositions, cagedKey), [cagedPositions, cagedKey]);
  const shapeShift = useShapeShift(shapeShiftSteps);
  const { reset: resetShapeShift } = shapeShift;
  // A new key means a new set of shapes, and leaving the workout (or the
  // Studies section) should never leave it strumming in the background.
  useEffect(() => {
    resetShapeShift();
  }, [cagedKey, resetShapeShift]);
  const shapeShiftActive = activeSection === 'studies' && studiesCourse === 'caged' && activeCagedLesson.kind === 'shapeShift';
  useEffect(() => {
    if (!shapeShiftActive) resetShapeShift();
  }, [shapeShiftActive, resetShapeShift]);

  const shapeQuiz = useShapeQuiz();

  const progressionAreas = useMemo(
    () => buildProgressionAreas(cagedKey, (chord) => computeChordPositions(chord, 'chord').positions),
    [cagedKey]
  );
  const safeProgressionArea = Math.min(cagedProgressionArea, Math.max(0, progressionAreas.length - 1));
  const progressionSteps = useMemo(
    () => progressionAreas[safeProgressionArea]?.steps ?? [],
    [progressionAreas, safeProgressionArea]
  );
  const progressionPlayer = useShapeShift(progressionSteps);
  const { reset: resetProgressionPlayer } = progressionPlayer;
  const progressionActive =
    activeSection === 'studies' && studiesCourse === 'caged' && activeCagedLesson.kind === 'progressionArea';
  useEffect(() => {
    resetProgressionPlayer();
  }, [cagedKey, safeProgressionArea, resetProgressionPlayer]);
  useEffect(() => {
    if (!progressionActive) resetProgressionPlayer();
  }, [progressionActive, resetProgressionPlayer]);

  // Studies -> Scales: same idea, resolved from the Scales course's own
  // lifted lesson/key/position state.
  const activeScaleLesson = SCALES_LESSONS.find((l) => l.id === scalesLesson.lessonId) ?? SCALES_LESSONS[0];
  const scalePositions = activeScaleLesson.hasPositions ? fivePositionWindows(scalesLesson.rootPitchClass) : [];
  const activeScalePosition = scalePositions[scalesLesson.positionIndex] ?? null;

  // Studies -> Circle of Fifths: the selected key's tonic-chord positions,
  // only actually computed when the active lesson needs a chord shape (same
  // guard style as songChordPositions below) — cheap either way, but no
  // reason to run the chord engine on lessons that never look at it.
  const activeCircleLesson = CIRCLE_LESSONS.find((l) => l.id === circleLesson.lessonId) ?? CIRCLE_LESSONS[0];
  const selectedCircleKey = keyByPosition(circleLesson.keyPosition);
  const circleTonicPositions =
    activeCircleLesson.fretboard?.type === 'chord' ? computeChordPositions(selectedCircleKey.majorName, 'chord').positions : null;

  // Studies -> Harmony & Chord Theory: every demo widget (chord toggle,
  // diatonic table, progression row, inversion picker) reduces to one
  // "currently previewed chord" string, lifted in useHarmonyLesson.js — only
  // run the chord engine when there's actually something to preview.
  const harmonyTonicPositions = harmonyLesson.previewChordText
    ? computeChordPositions(harmonyLesson.previewChordText, 'chord').positions
    : null;

  // Studies -> Chords by Ear: same "every demo/drill reduces to one
  // currently-previewed chord" role as harmonyTonicPositions above.
  const chordsByEarTonicPositions = chordsByEarLesson.previewChordText
    ? computeChordPositions(chordsByEarLesson.previewChordText, 'chord').positions
    : null;

  // What the one shared Stage Fretboard currently shows — resolved from
  // activeSection (+ practiceTab, for Practice) against values already
  // computed above for Compose/Improvise, or from the Drill/Ear Training
  // state for Practice. Compose and Improvise intentionally share the same
  // chord/lick/insight overlay: Improvise's generated licks/phrases/call &
  // response already flow into `fretboardLick`/`fretboardPlayingOrder`
  // above regardless of which section is showing them.
  // Plain object construction, not an expensive computation — no useMemo
  // needed, and every value on the right is already cheap to read.
  const visualizedTechniqueExercise = TECHNIQUE_MASTERS_EXERCISES.find((e) => e.id === techniqueVisualizer.exerciseId) ?? null;

  // Songs -> Video's active chord, resolved to an actual playable position
  // the same way Compose resolves its own currentPosition — just always the
  // first/simplest voicing (positions[0]) rather than a user-navigable one,
  // since there's no position-picker UI for a chord that's changing on its
  // own as the video plays.
  const songChordPositions = songActiveChord ? computeChordPositions(songActiveChord, 'chord') : null;
  const songCurrentPosition = songChordPositions?.positions?.[0] ?? null;

  // Practice -> Chord Changes: whichever chord is crossing the hit-line
  // right now, shown on the one shared Stage Fretboard instead of a second,
  // duplicate neck rendered inline in the panel (that duplicate was the bug
  // — GuitarChordRhythmPanel used to import <Fretboard> itself). A group
  // imported from Compose carries the EXACT voicing the player chose there
  // (`chord.voicing`); anything else falls back to a sensible default shape
  // via computeChordPositions.
  const guitarChordRhythmActiveChord = guitarChordRhythm.isPlaying
    ? guitarChordRhythm.sequence.find((chord) => guitarChordRhythm.now >= chord.startTime && guitarChordRhythm.now < chord.endTime) ?? null
    : null;
  // The 'triads' auto mode names the same major/minor chords as 'openBarre'
  // (judging is pitch-class based and genuinely can't tell a triad shape
  // from a full barre shape apart — see this file's own top comment in
  // guitarChordRhythmContent.js), but the SHAPE shown on the neck still
  // needs to actually be a 3-note triad, not silently fall back to a full
  // chord/barre shape — this was reported as showing barre chords even
  // with Triads selected.
  const guitarChordRhythmVoicingMode = guitarChordRhythm.source === 'auto' && guitarChordRhythm.mode === 'triads' ? 'triad' : 'chord';
  const guitarChordRhythmActiveVoicing = guitarChordRhythmActiveChord
    ? guitarChordRhythmActiveChord.voicing
      ? applyCapoToPosition(guitarChordRhythmActiveChord.voicing, guitarChordRhythmActiveChord.capoFret || 0)
      : computeChordPositions(guitarChordRhythmActiveChord.chordText, guitarChordRhythmVoicingMode).positions[0] ?? null
    : null;

  // Before pressing Start (or after Stop), preview the FIRST chord of
  // whatever's actually typed/loaded — 'custom'/'song' content is already
  // fully known upfront (unlike 'auto', which is only decided once Start
  // generates it), so there's no reason to make the player wait until
  // mid-session to see what shape they're about to practice.
  const guitarChordRhythmPreviewChord =
    !guitarChordRhythm.isPlaying && guitarChordRhythm.source === 'custom'
      ? parseGuitarChordProgressionText(guitarChordRhythm.customText)[0] ?? null
      : !guitarChordRhythm.isPlaying && guitarChordRhythm.source === 'song'
      ? guitarChordRhythm.groups[0]?.chords?.[0] ?? parseGuitarChordProgressionText(guitarChordRhythm.groups[0]?.text ?? '')[0] ?? null
      : null;
  const guitarChordRhythmPreviewVoicing = guitarChordRhythmPreviewChord
    ? guitarChordRhythmPreviewChord.voicing
      ? applyCapoToPosition(guitarChordRhythmPreviewChord.voicing, guitarChordRhythmPreviewChord.capoFret || 0)
      : computeChordPositions(guitarChordRhythmPreviewChord.chordText, 'chord').positions[0] ?? null
    : null;

  const stageFretboardProps =
    activeSection === 'bassPractice'
      ? {
          tuning: BASS_TUNING,
          position: null,
          scaleNotes: bassPracticeNotes,
          labelMode: bassPractice.labels,
          quizFeedbackCell: bassFree.feedback ?? bassPractice.feedback,
          noteSound: 'bass',
          capoFret: 0,
        }
      : activeSection === 'practice'
      ? practiceTab === 'ear-training'
        ? {
            position: null,
            quizCells: earTraining.quizCells,
            quizRevealCells: earTraining.quizRevealCells,
            quizFeedbackCell: earTraining.feedback?.cell ? earTraining.feedback : null,
            onQuizCellClick: earTraining.handleFretClick,
          }
        : practiceTab === 'trainer'
        ? lickTrainerStageProps
        : practiceTab === 'rhythm'
        ? {
            position: null,
            drillNotes: rhythmGameDrillNotes,
            labelMode: 'note',
            quizFeedbackCell: rhythmGame.feedbackCell,
          }
        : practiceTab === 'triadNeck'
        ? triadNeckStage ?? { position: null }
        : practiceTab === 'scalePractice'
        ? // Always the whole shape (see scalePracticeShapeNotes above) — while
          // playing, one note is tagged isCurrent for the moving marker;
          // while stopped, it's just the plain static shape to study before
          // pressing Start.
          {
            position: null,
            scaleNotes: scalePracticeShapeNotes,
            labelMode: scalePracticeLabelMode,
            quizFeedbackCell: scaleFree.feedback ?? scalePractice.feedbackCell,
          }
        : practiceTab === 'bending'
        ? {
            position: null,
            // Solid start dot -> line -> outlined target ring, reusing the
            // same Slide visual Studies -> Technique Masters already draws
            // (see Fretboard.jsx's actionOverlay handling) rather than
            // inventing a second "two markers, styled differently" renderer.
            actionOverlay: [
              {
                step: 0,
                string: bending.step.stringNumber,
                fret: bending.step.startFret,
                targetFret: bending.step.targetFret,
                action: 'Slide',
                label: bending.step.startNoteName,
              },
            ],
            activeOverlayStep: null,
          }
        : practiceTab === 'guitarChordRhythm'
        ? guitarChordRhythmActiveChord && guitarChordRhythmActiveVoicing
          ? {
              position: guitarChordRhythmActiveVoicing,
              chordColor: colorForChord(guitarChordRhythmActiveChord.chordText),
              capoFret: guitarChordRhythmActiveChord.capoFret || 0,
            }
          : guitarChordRhythmPreviewChord && guitarChordRhythmPreviewVoicing
          ? {
              position: guitarChordRhythmPreviewVoicing,
              chordColor: colorForChord(guitarChordRhythmPreviewChord.chordText),
              capoFret: guitarChordRhythmPreviewChord.capoFret || 0,
            }
          : { position: null }
        : { position: null, drillNotes, labelMode: drill.noteLabelMode }
      : activeSection === 'studies'
      ? studiesCourse === 'scales'
        ? drill.exercise
          ? { position: null, drillNotes, labelMode: drill.noteLabelMode }
          : resolveScaleStageProps(
              activeScaleLesson,
              scalesLesson.rootPitchClass,
              scalesLesson.labelMode,
              activeScalePosition,
              scalesLesson.includeBlueNote
            )
        : studiesCourse === 'techniqueMasters'
        ? visualizedTechniqueExercise
          ? {
              position: null,
              actionOverlay: visualizedTechniqueExercise.fretboardMapping.positions,
              activeOverlayStep: techniqueVisualizer.isPlaying ? techniqueVisualizer.activeStep : null,
            }
          : { position: null }
        : studiesCourse === 'circleOfFifths'
        ? drill.exercise
          ? { position: null, drillNotes, labelMode: drill.noteLabelMode }
          : resolveCircleStageProps(activeCircleLesson, selectedCircleKey, circleLesson.labelMode, circleTonicPositions)
        : studiesCourse === 'harmony'
        ? resolveHarmonyStageProps(harmonyLesson.previewChordText, harmonyTonicPositions)
        : studiesCourse === 'chordsByEar'
        ? resolveChordsByEarStageProps(
            chordsByEarLesson.previewChordText,
            chordsByEarTonicPositions,
            chordsByEarLesson.previewScaleContext,
            chordsByEarLesson.previewPosition
          )
        : studiesCourse === 'triads'
        ? triadStage?.position
          ? { position: triadStage.position, labelMode: triadStage.labelMode ?? 'note', capoFret: 0 }
          : triadStage?.scaleNotes
          ? { position: null, scaleNotes: triadStage.scaleNotes, labelMode: triadStage.labelMode ?? 'degree', capoFret: 0 }
          : { position: null }
        : studiesCourse === 'chordBuilder'
        ? chordBuilderStage
          ? { position: chordBuilderStage.position, labelMode: chordBuilderStage.labelMode, capoFret: 0 }
          : { position: null }
        : studiesCourse === 'pianoCurriculum'
        ? { position: null } // piano-only course; guitar mode can never actually select it (gated in StudiesSection)
        : activeCagedLesson.kind === 'exercise'
        ? { position: null, drillNotes, labelMode: drill.noteLabelMode }
        : resolveCagedStageProps(activeCagedLesson, cagedPositions, {
            keyValue: cagedKey,
            triadPositions: cagedTriadPositions,
            inversionStringSet: cagedInversionStringSet,
            shapeShiftStep: shapeShift.current,
            quizPosition: shapeQuiz.question?.position ?? null,
            progressionStep: progressionPlayer.current,
            chordToneLabels: cagedChordToneLabels,
          })
      : activeSection === 'teacher'
      ? teacherStage?.position
        ? { position: teacherStage.position, labelMode: teacherStage.labelMode ?? 'note', capoFret: 0 }
        : teacherStage?.scaleNotes
        ? { position: null, scaleNotes: teacherStage.scaleNotes, labelMode: teacherStage.labelMode ?? 'degree', capoFret: 0 }
        : { position: null }
      : activeSection === 'chords'
      ? chordLibStage
        ? {
            position: chordLibStage.position,
            tuning: chordLibStage.tuning.map((midi, i, all) => ({
              stringNumber: all.length - i,
              openNote: ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'][midi % 12],
              pitchClass: midi % 12,
              baseMidi: midi,
            })),
            labelMode: chordLibStage.labelMode,
            capoFret: 0,
          }
        : { position: null }
      : activeSection === 'guitarpro'
      ? lickTrainerStageProps
      : activeSection === 'improvise' && jamStage
      ? jamStage
      : activeSection === 'songs'
      ? songTabLick
        ? { position: null, lick: songTabLick, playingNoteOrder: songTabPlayingOrder }
        : {
            position: songCurrentPosition,
            chordColor: songActiveChord ? colorForChord(songActiveChord) : undefined,
            labelMode: 'note',
          }
      : instrument === 'bass'
      ? // Compose -> Bass: a single root-note dot, drawn on the 4-string
        // BASS_TUNING neck instead of the guitar's 6-string one. No Capo/
        // Smooth/position-navigation concept here (see ComposeView.jsx —
        // those controls only render in Guitar mode), so this deliberately
        // omits capoFret/roadmap/landingNotes/voiceLeadingNotes wiring:
        // roadmap/landingNotes/tension in InsightsPanel are computed
        // independently of `instrument` already (they describe chord-tone
        // note NAMES, not fretboard shapes) and keep working unchanged.
        {
          tuning: BASS_TUNING,
          position: bassRootPosition,
          chordColor,
          labelMode: 'note',
          onNoteClick: handleNoteClick,
          capoFret: 0,
        }
      : {
          // Smooth replaces the normal chord-tone dots with its own overlay
          // (below) rather than layering both — showing the same notes
          // twice, once per system, reads as visual noise, not extra info.
          //
          // Everything below runs through applyCapoToPosition/
          // applyCapoToNotes right before it's handed to the Fretboard —
          // currentPosition/landingNotes/voiceLeadingNotes themselves (and
          // every hook/effect that produced them: matchPosition sync, the
          // roadmap, Smooth's own greedy sequence) stay on the real,
          // capo-agnostic shape throughout; only what's actually drawn gets
          // shifted, since a capo changes where your fingers physically land
          // (frets behind it become unreachable, "open" strings now ring at
          // the capo itself), not which shape you're fingering.
          position: smoothMode ? null : applyCapoToPosition(currentPosition, capoFret),
          chordColor,
          labelMode,
          lick: fretboardLick,
          playingNoteOrder: fretboardPlayingOrder,
          colorMode,
          onNoteClick: handleNoteClick,
          landingNotes: applyCapoToNotes(landingNotes, capoFret),
          landingNotesColor: nextChordText ? colorForNextChord(nextChordText, chordColor) : undefined,
          heatMapNotes,
          roadmap,
          voiceLeadingNotes: smoothMode ? applyCapoToNotes(voiceLeadingNotes, capoFret) : [],
          capoFret,
        };

  // Piano's equivalent of stageFretboardProps above — same branching
  // structure, resolved from the same state, but through the piano-specific
  // (much simpler, no fret-fitting) tone helpers. Guitar-only branches
  // (Drills, CAGED) resolve to an empty display here; their UI is already
  // hidden by InstrumentGate in Piano mode, so nothing ever tries to show
  // that empty state to a user.
  // Sound profile (acoustic/electric/organ/synth) is spread onto every
  // branch below via the trailing `pianoProfile`/`onPianoProfileChange`
  // — the on-keyboard sound selector panel is a fixed, always-visible part
  // of PianoKeyboard itself (not tied to whichever section/lesson is
  // active), so it always needs these two regardless of which branch's
  // notes/labelMode/etc. is in play.
  const stagePianoPropsBase =
    activeSection === 'teacher'
      ? {
          notes: [],
          ...(pianoTeacherStage ?? {}),
          onNoteEvent: (e) => pianoTeacherNoteRef.current?.(e),
          keyHeight: narrowScreen ? 124 : undefined,
        }
      : activeSection === 'chords'
      ? {
          notes: [],
          playNotes: (pianoChordKeys ?? []).map((k) => ({ midi: k.midi, hand: k.hand })),
          fingerNumbers: (pianoChordKeys ?? []).filter((k) => k.finger).map((k) => ({ midi: k.midi, finger: k.finger })),
          onNoteEvent: (e) => pianoChordNoteRef.current?.(e),
          // phones/tablets: shorter keys so the chord card above stays whole
          keyHeight: narrowScreen ? 124 : undefined,
        }
      : activeSection === 'guitarpro'
      ? {
          notes: [],
          playNotes: lickTrainer.pianoKeys,
          chordReadout: lickTrainer.pianoChord,
          octaveShift: lickTrainer.pianoOctave,
          onOctaveShiftChange: lickTrainer.setPianoOctave,
        }
      : activeSection === 'practice'
      ? practiceTab === 'ear-training'
        ? {
            notes: [],
            quizKeys: earTraining.quizPianoKeys,
            quizRevealKeys: earTraining.quizRevealPianoKeys,
            quizFeedbackKey:
              earTraining.feedback?.cell?.midi != null
                ? { midi: earTraining.feedback.cell.midi, correct: earTraining.feedback.correct }
                : null,
            onQuizKeyClick: earTraining.handlePianoKeyClick,
          }
        : practiceTab === 'chordRhythm'
        ? {
            notes: [],
            quizKeys: chordRhythm.quizKeys,
            quizRevealKeys: chordRhythm.quizRevealKeys,
            quizFeedbackKeys: chordRhythm.quizFeedbackKeys,
            onQuizKeyClick: chordRhythm.onQuizKeyClick,
          }
        : { notes: [] }
      : activeSection === 'studies'
      ? studiesCourse === 'scales'
        ? drill.exercise
          ? { notes: [], drillNotes: pianoDrillNotes }
          : { notes: computePianoScaleTones(scalesLesson.rootPitchClass, activeScaleLesson.scaleKey), labelMode: scalesLesson.labelMode }
        : studiesCourse === 'circleOfFifths'
        ? drill.exercise
          ? { notes: [], drillNotes: pianoDrillNotes }
          : activeCircleLesson.fretboard?.type === 'scale'
          ? {
              notes: computePianoScaleTones(
                activeCircleLesson.fretboard.relative ? mod(selectedCircleKey.pitchClass + 9, 12) : selectedCircleKey.pitchClass,
                activeCircleLesson.fretboard.family
              ),
              labelMode: circleLesson.labelMode,
            }
          : activeCircleLesson.fretboard?.type === 'interval'
          ? {
              // Both ends of the interval get colored (not just the root) —
              // this demo's whole point is showing the 2-note relationship,
              // not picking out one note as more important than the other.
              notes: [
                { midi: 60 + selectedCircleKey.pitchClass, isRoot: true },
                { midi: 60 + selectedCircleKey.pitchClass + 7, isRoot: true },
              ],
              labelMode: 'note',
            }
          : { notes: [] }
        : studiesCourse === 'harmony'
        ? harmonyLesson.previewChordText
          ? {
              notes: applyInversion(computePianoChordTones(parseChordSymbol(harmonyLesson.previewChordText)), harmonyLesson.inversionKey),
              labelMode: 'note',
            }
          : { notes: [] }
        : studiesCourse === 'chordsByEar'
        ? chordsByEarLesson.previewScaleContext
          ? { notes: computePianoScaleTones(chordsByEarLesson.previewScaleContext.rootPitchClass, 'major'), labelMode: 'note' }
          : chordsByEarLesson.previewChordText
          ? { notes: computePianoChordTones(parseChordSymbol(chordsByEarLesson.previewChordText)), labelMode: 'note' }
          : { notes: [] }
        : studiesCourse === 'pianoCurriculum'
        ? {
            notes: pianoLesson.previewNotes,
            fingerNumbers: pianoLesson.previewFingers,
            quizFeedbackKey: pianoLesson.quizFeedbackKey,
            labelMode: 'note',
            // PianoKeyboard already plays the note itself after calling
            // onNoteClick (see its own handleKeyClick) — this just routes
            // the click to whichever demo/quiz currently owns it.
            onNoteClick: (midi) => pianoLesson.onKeyClick?.(midi),
          }
        : { notes: [] }
      : activeSection === 'songs'
      ? {
          notes: songChordPositions?.parsed ? computePianoChordTones(songChordPositions.parsed) : [],
          chordColor: songActiveChord ? colorForChord(songActiveChord) : undefined,
          labelMode: 'note',
          onNoteClick: (midi) => playPianoNote(midi),
        }
      : {
          notes: pianoChordTones,
          chordColor,
          colorMode,
          labelMode,
          onNoteClick: (midi) => playPianoNote(midi),
        };

  const stagePianoProps = {
    ...stagePianoPropsBase,
    pianoProfile,
    onPianoProfileChange: setPianoProfile,
    pianoVolume,
    onPianoVolumeChange: setPianoVolume,
    // Slim subset of the metronome hook's full surface (see
    // hooks/useMetronome.js) — just enough for the on-keyboard panel's
    // Play/Pause + BPM ± buttons, which are a second, always-visible way
    // to reach the exact same metronome state/engine MetronomeBar already
    // controls (same isRunning/toggle/bpm/setBpm), not a separate one.
    metronomeIsRunning: metronome.isRunning,
    onMetronomeToggle: metronome.toggle,
    metronomeBpm: metronome.bpm,
    onMetronomeBpmChange: metronome.setBpm,
  };

  // Every ear-training question kind renders its own instrument right
  // inside the question card (so the note you hear, the neck you tap/see,
  // and the correct/incorrect feedback are all in one place instead of the
  // neck being pinned far away at the bottom of the page, disconnected from
  // the prompt). While a question is active, drop the pinned Stage
  // instrument entirely — otherwise there'd be two.
  const earTrainingOwnsInstrument =
    activeSection === 'practice' &&
    practiceTab === 'ear-training' &&
    earTraining.open &&
    (earTraining.isFretQuestion || !!earTraining.question?.choices);

  function stepComposeChord(delta) {
    if (progression.length === 0) return;
    setActiveIndex((i) => (i + delta + progression.length) % progression.length);
  }

  // The Next/Previous chord shortcut (arrow keys by default) is contextual:
  // in Studies -> CAGED it steps whatever "next" the current lesson has — the
  // chord in the Shape-Shift / I-IV-V players, otherwise the lesson itself —
  // instead of silently changing Compose's chord behind the scenes.
  // Everywhere else it keeps its original Compose behavior.
  function stepStudies(delta) {
    if (studiesCourse !== 'caged') return;
    // A loaded drill owns the arrow keys (PracticeDrillPanel's own listener).
    if (drill.exercise && activeCagedLesson.kind === 'exercise') return;
    if (activeCagedLesson.kind === 'shapeShift') {
      if (delta > 0) shapeShift.next();
      else shapeShift.previous();
      return;
    }
    if (activeCagedLesson.kind === 'progressionArea') {
      if (delta > 0) progressionPlayer.next();
      else progressionPlayer.previous();
      return;
    }
    // Lesson navigation mirrors in Hebrew, where "Next" sits on the left
    // (and its arrow points left) — so the arrow key always moves toward
    // the button it matches.
    const direction = lang === 'he' ? -delta : delta;
    const index = CAGED_LESSONS.findIndex((l) => l.id === activeCagedLesson.id);
    const target = CAGED_LESSONS[Math.max(0, Math.min(CAGED_LESSONS.length - 1, index + direction))];
    if (target) setStudiesLessonId(target.id);
  }

  function handlePrevChord() {
    if (activeSection === 'studies') stepStudies(-1);
    else stepComposeChord(-1);
  }

  function handleNextChord() {
    if (activeSection === 'studies') stepStudies(1);
    else stepComposeChord(1);
  }

  // Compose -> Transpose: actually rewrites the typed progression by a half
  // step (fitting a song to a singer's actual range), unlike Capo above
  // which never changes what's typed. Rewrites from `progression`'s already
  //-normalized `.text` (capitalized, ambiguous-M-resolved — see the
  // progression useMemo) rather than raw progressionText, so transposing
  // never re-introduces a form normalizeAmbiguousMinorM already cleaned up.
  function transposeProgression(semitones) {
    if (progression.length === 0) return;
    setProgressionText(progression.map((chord) => transposeChordText(chord.text, semitones)).join(' '));
  }

  // Capo field's "N-" shorthand: rewrites the typed progression down N
  // semitones (same transposeProgression a manual Transpose − click would
  // do) instead of setting an actual capo, then clears the field — see
  // CapoInput.jsx's own comment for the use case this serves.
  function handleCancelCapo(n) {
    transposeProgression(-n);
    setCapoFret(0);
  }

  // Snapshots the CURRENT Compose progression — every valid chord's own
  // resolved voicing (whichever position the player actually picked, or
  // Smooth's own greedily-chosen shape if that's on) — into one "training
  // group" object. Pure/no side effects; callers decide what to do with the
  // result (push it onto trainingGroups, or send it straight to Practice).
  // Raw (capo-unaware) voicings + the capoFret that produced them are kept
  // together, exactly like Compose's own Fretboard rendering does — see
  // App.jsx's stageFretboardProps resolver applying applyCapoToPosition at
  // DISPLAY time, never baked into stored state.
  function buildCurrentTrainingGroup() {
    const chords = progression
      .map((chord, i) => {
        if (!chord.parsed) return null;
        const voicing = smoothMode
          ? voiceLeadingSequence[i]?.position ?? null
          : chordPositionsList[i]?.positions?.[positionIndexByChord[i] ?? 0] ?? null;
        return { chordText: chord.text, rootPitchClass: chord.parsed.root.pitchClass, qualityKey: chord.parsed.qualityKey, voicing };
      })
      .filter(Boolean);
    if (chords.length === 0) return null;
    return { id: `${Date.now()}-${Math.random()}`, chordsText: progressionText, chords, capoFret };
  }

  function handleOpenTrainingFlow() {
    setTrainingFlowOpen(true);
  }

  // "+" — banks the progression on screen as its own group, then clears the
  // editor so the player builds the NEXT one (e.g. a chorus) with the exact
  // same controls, instead of a second parallel editor appearing anywhere.
  function handleAddCurrentTrainingGroup() {
    const group = buildCurrentTrainingGroup();
    if (!group) return;
    setTrainingGroups((groups) => [...groups, group]);
    setProgressionText('');
  }

  function handleRemoveTrainingGroup(id) {
    setTrainingGroups((groups) => groups.filter((g) => g.id !== id));
  }

  function handleCancelTrainingFlow() {
    setTrainingGroups([]);
    setTrainingFlowOpen(false);
  }

  // Finishes the flow: whatever's still sitting in the editor becomes the
  // LAST group (so a player who never clicks "+" and just fills in one
  // progression, then hits Send, gets exactly that one group — no separate
  // "add another?" prompt needed, the flow's own UI already offers it).
  function handleSendTrainingGroups() {
    const current = buildCurrentTrainingGroup();
    const groups = current ? [...trainingGroups, current] : trainingGroups;
    if (groups.length === 0) return;
    guitarChordRhythm.loadGroupsFromCompose(groups);
    setTrainingGroups([]);
    setTrainingFlowOpen(false);
    setPracticeTab('guitarChordRhythm');
    setActiveSection('practice');
  }

  // The live handler each configurable shortcut actually calls — a plain
  // object, rebuilt every render (cheap: just function references), so it
  // always closes over the current progression/metronome state rather than
  // a stale render's. See keyboard/shortcutActions.js for the id catalog
  // this must stay in sync with.
  useGlobalShortcutListener(shortcuts.bindings, {
    nextChord: handleNextChord,
    prevChord: handlePrevChord,
    nextPosition: () => (instrument === 'guitar' ? stepPosition(1) : stepInversion(1)),
    prevPosition: () => (instrument === 'guitar' ? stepPosition(-1) : stepInversion(-1)),
    playChord: handlePlay,
    toggleMute: metronome.toggleMute,
    volumeUp: () => metronome.setVolume(metronome.volume + 5),
    volumeDown: () => metronome.setVolume(metronome.volume - 5),
    tempoUp: () => metronome.setBpm(metronome.bpm + 5),
    tempoDown: () => metronome.setBpm(metronome.bpm - 5),
  });

  // Leaving the tool screen leaves nothing ticking out of sight.
  const stopMetronome = metronome.stop;
  // The teacher's steps start the shared metronome from a button of their own
  // (click only — the drum machine's source would silence it).
  // The teacher's solo goal: open GuitarPro -> Practice on a section and tempo.
  const [gpPracticeN, setGpPracticeN] = useState(0);
  const openSolo = (soloId, section, tempoPct) => {
    lickTrainer.launchSolo(soloId, section, tempoPct);
    setGpPracticeN((n) => n + 1);
    setActiveSection('guitarpro');
    window.scrollTo(0, 0);
  };
  const teacherGp = { solos: lickTrainer.solos, openSolo };
  const teacherMetro = {
    running: metronome.isRunning,
    bpm: metronome.bpm,
    beat: metronome.currentBeat,
    start: (bpm, opts) => {
      // a lesson step with a groove plays drums (that style) instead of the click
      if (opts?.groove) {
        drums.setStyleKey(opts.groove);
        drums.setSoundSource('drum');
      } else if (drums.soundSource !== 'standard') drums.setSoundSource('standard');
      metronome.setBpm(bpm);
      metronome.start();
    },
    stop: () => {
      metronome.stop();
      if (drums.soundSource === 'drum') drums.setSoundSource('standard');
    },
  };
  const closeToolScreen = useCallback(() => {
    stopMetronome();
    setToolScreen(null);
    setHomeCard(toolCardRef.current);
  }, [stopMetronome]);

  // Singing has no metronome (and a click would reach the mic): stop it there.
  useEffect(() => {
    if (activeSection === 'vocal' && metronome.isRunning) stopMetronome();
  }, [activeSection, metronome.isRunning, stopMetronome]);

  // Shared by the app's settings drawer and the home screen's Settings page.
  const settingsProps = {
    theme,
    onThemeChange: setTheme,
    guitarProfile,
    onGuitarProfileChange: setGuitarProfile,
    pianoProfile,
    onPianoProfileChange: setPianoProfile,
    bassProfile,
    onBassProfileChange: setBassProfile,
    shortcuts,
  };

  // The home screen's "Next lesson" pill (guitar students the Teacher knows).
  const homeNextLesson = (() => {
    const st = getTeacher();
    if (!st.intake) return null;
    const l = teacherNextLesson(st);
    return l?.steps ? l : null;
  })();
  // The Guitar card's primary button (home redesign option 2, 2026-11-06):
  // straight into the next lesson.
  const openNextLesson = () => {
    if (instrument !== 'guitar') setInstrument('guitar');
    enteredCardRef.current = 'guitar';
    setTeacherStart((v) => ({ screen: 'lesson', lesson: homeNextLesson?.id ?? null, n: v.n + 1 }));
    setActiveSection('teacher');
    setHome(false);
    setLeftHome(true);
  };

  // The home cards' primary button = the teacher's next step (v1.0.160, user:
  // "it should continue my LEARNING, not the last screen"; and "the teacher
  // watches everything and sends me to strengthen each weakness"). In order:
  // guitar — a lesson in progress · the goal chosen with the teacher · a weak
  // spot found in the runs · the next lesson; piano — a weak spot · today's
  // pick for the level; bass — a weak spot · the next exercise for the level.
  // null = the card falls back to the last screen (as before).
  // Each = {kind, caption parts, go | open}; HomeMenu words it.
  const homeLearnFor = (inst) => {
    const perf = loadPerf();
    const enter = (i) => {
      if (instrument !== i) setInstrument(i);
    };
    const launchFor = (i, spec) => () => {
      enter(i);
      launchPractice(spec);
      enteredCardRef.current = i;
    };
    const weak = weakSpot(inst, perf);
    const weakItem = (() => {
      if (!weak) return null;
      if (weak.source === 'coach') return { kind: 'weak', title: weak.title, go: launchFor(inst, weak.launch) };
      if (weak.tool === 'bass') {
        const b = parseBassItem(weak.item);
        const ex = b && exerciseById(b.id);
        if (!ex) return null;
        return {
          kind: 'weak',
          name: ex.title,
          spot: weak,
          open: { instrument: 'bass', section: 'bassPractice', bassExercise: { id: ex.id, key: b.key, rootString: b.rootString } },
        };
      }
      return { kind: 'weak', nameKey: `ph.ex.${weak.tool}.title`, spot: weak, open: { instrument: 'piano', section: 'practice', practiceTab: weak.tool } };
    })();
    if (inst === 'guitar') {
      const st = getTeacher();
      // The teacher's daily session leads (v1.0.329), once the teacher knows the student.
      if (st.intake) {
        const plan = buildToday(st);
        if (plan.items.length) {
          const left = plan.items.filter((x) => !itemDone(x, todayDone(st)));
          return {
            kind: 'session',
            minutes: plan.items.reduce((n, x) => n + x.minutes, 0),
            count: plan.items.length,
            done: left.length === 0,
            started: left.length > 0 && left.length < plan.items.length,
            go: () => goTeacher(left.length === 0 ? 'today' : 'session'),
          };
        }
      }
      const l = homeNextLesson;
      const saved = l && st.lessons?.[l.id];
      const inProgress = l && saved && !saved.done && (saved.at ?? 0) > 0;
      if (inProgress) return { kind: 'lesson' };
      if (st.goal?.kind === 'solo') {
        const solo = lickTrainer.solos?.find((x) => x.id === st.goal.soloId);
        if (solo) return { kind: 'goal', title: solo.title, go: () => goTeacher() };
      }
      const cg = activeGoal(loadCoach());
      const def = cg ? goalByKey(cg.goalKey) : null;
      if (def) return { kind: 'goal', title: def.title, go: () => goTeacher() };
      if (weakItem) return weakItem;
      if (l) return { kind: 'lesson' };
      return null;
    }
    // the piano teacher's next lesson (v1.0.294), once the student started with it
    if (inst === 'piano') {
      const pst = pianoTeacherStore.getTeacher();
      const pl = pst.intake ? nextPianoLesson(pst) : null;
      if (pl)
        return {
          kind: 'pianoLesson',
          name: pl.title,
          minutes: pl.minutes,
          started: (pst.lessons?.[pl.id]?.at ?? 0) > 0 && !pst.lessons?.[pl.id]?.done,
          go: () => {
            enter('piano');
            enteredCardRef.current = 'piano';
            setTeacherStart((v) => ({ screen: 'lesson', n: v.n + 1 }));
            setActiveSection('teacher');
            setHome(false);
            setLeftHome(true);
          },
        };
    }
    if (weakItem) return weakItem;
    const today = new Date().toDateString();
    const doneToday = (tool) => perf.some((e) => e.tool === tool && new Date(e.at).toDateString() === today);
    if (inst === 'piano') {
      const TOOL = { chordRhythm: 'chordRhythm', fallingNotes: 'fallingNotes', 'ear-training': 'ear' };
      const pick = forYou('piano', studentLevel()).find((tab) => itemFor(tab) && !doneToday(TOOL[tab] ?? tab));
      if (pick) return { kind: 'today', nameKey: `ph.ex.${pick}.title`, open: { instrument: 'piano', section: 'practice', practiceTab: pick } };
      return null;
    }
    if (inst === 'bass') {
      let prefs = {};
      try {
        prefs = JSON.parse(localStorage.getItem('dudestar-p-bass-practice')) ?? {};
      } catch {
        /* defaults */
      }
      const level = { new: 0, few: 1, songs: 2 }[levelOf(loadOnboarding(), 'bass')] ?? 0;
      const nx = bassNext(level, perf, { key: Number.isFinite(prefs.key) ? prefs.key : 7, rootString: Number.isFinite(prefs.rootString) ? prefs.rootString : 0 });
      if (nx) return { kind: 'next', name: nx.ex.title, open: { instrument: 'bass', section: 'bassPractice', bassExercise: { id: nx.ex.id, key: nx.key, rootString: nx.rootString } } };
    }
    return null;
  };
  // The teacher's Library row -> the Theory course list (v1.0.329: Learn has
  // no Teacher | Theory switch any more).
  // Band › a song's ••• › Jam Over It: the Jam with that song's chords
  // (guitar), Back returns to the Band screen.
  const openJam = (song) => {
    // the bass neck for a bassist (or when the bass was the last instrument)
    const inst = song.inst ?? (instrument === 'bass' ? 'bass' : 'guitar');
    if (instrument !== inst) setInstrument(inst);
    enteredCardRef.current = 'stage';
    setJamSeed({ songId: song.songId, name: song.name, back: 'stage', n: Date.now() });
    setStageScreen(null);
    setActiveSection('improvise');
    setHome(false);
    setLeftHome(true);
  };

  const openLibrary = () => {
    setStudiesBrowse(true);
    setActiveSection('studies');
  };

  const goTeacher = (screen = 'today') => {
    if (instrument !== 'guitar') setInstrument('guitar');
    enteredCardRef.current = 'guitar';
    setTeacherStart((v) => ({ screen, n: v.n + 1 }));
    setActiveSection('teacher');
    setHome(false);
    setLeftHome(true);
  };

  if (onboarding) {
    return (
      <Onboarding
        onDone={({ action, card }) => {
          setOnboarding(false);
          if (action === 'lesson' || action === 'coach') {
            if (instrument !== 'guitar') setInstrument('guitar');
            enteredCardRef.current = 'guitar';
            setTeacherStart((v) => ({ screen: action === 'coach' ? 'coach' : 'today', n: v.n + 1 }));
            setActiveSection('teacher');
            setHome(false);
            setLeftHome(true);
            return;
          }
          setHomeCard(card ?? 'guitar');
          setHome(true);
        }}
      />
    );
  }

  if (needsAccount) return <AccountGate />;

  if (songwriter) {
    return (
      <>
        {settingsSheet && (
          <div className="settings-sheet">
            <ToolScreen tool="settings" asSheet onBack={() => setSettingsSheet(false)} settingsProps={settingsProps} metronome={metronome} drums={drums} />
          </div>
        )}
        <SongwriterScreen
          key={songwriter.n}
          start={songwriter.view}
          onBack={() => {
            setSongwriter(null);
            setHomeCard('songwriter');
          }}
          onSettings={() => setSettingsSheet(true)}
        />
      </>
    );
  }

  if (stageScreen) {
    return (
      <>
        {settingsSheet && (
          <div className="settings-sheet">
            <ToolScreen tool="settings" asSheet onBack={() => setSettingsSheet(false)} settingsProps={settingsProps} metronome={metronome} drums={drums} />
          </div>
        )}
        <StageScreen
          key={stageScreen.n}
          start={stageScreen.start}
          onBack={() => {
            setStageScreen(null);
            setHomeCard('stage');
          }}
          onAccount={() => setSettingsSheet(true)}
          onJam={openJam}
        />
      </>
    );
  }

  if (toolScreen) {
    return (
      <ToolScreen
        tool={toolScreen}
        onBack={closeToolScreen}
        tunerMode={tunerMode}
        onTunerModeChange={setTunerMode}
        settingsProps={settingsProps}
        metronome={metronome}
        drums={drums}
      />
    );
  }

  if (home) {
    return (
      <HomeMenu
        onOpen={({ instrument: nextInstrument, section, practiceTab: tab, tool, tunerMode: mode, card, vocalScreen, teacherScreen, songwriter: swView, bassExercise, stage: stageStart }) => {
          // The Stage has its own card and screen now (v1.0.206) — also when
          // an older "continue" still points at the section.
          if (stageStart || section === 'stage') {
            setStageScreen((v) => ({ start: stageStart ?? 'sets', n: (v?.n ?? 0) + 1 }));
            return;
          }
          if (swView) {
            stopMetronome();
            setSongwriter((v) => ({ view: swView, n: (v?.n ?? 0) + 1 }));
            return;
          }
          // Tools card (or the Bass card's tuner): the tool on its own
          // screen (home stays underneath).
          if (tool) {
            setTunerMode(mode ?? 'guitar');
            toolCardRef.current = card ?? 'tools';
            setToolScreen(tool);
            return;
          }
          setHomeCard(null);
          enteredCardRef.current = card ?? null;
          if (nextInstrument && nextInstrument !== instrument) setInstrument(nextInstrument);
          if (tab) setPracticeTab(tab);
          if (section === 'vocal') setVocalStart((v) => ({ screen: vocalScreen ?? 'home', n: v.n + 1 }));
          if (section === 'teacher') setTeacherStart((v) => ({ screen: teacherScreen ?? 'today', n: v.n + 1 }));
          if (bassExercise) setBassStart((v) => ({ ...bassExercise, n: (v?.n ?? 0) + 1 }));
          setActiveSection(section);
          setHome(false);
          setLeftHome(true);
        }}
        onContinue={leftHome ? () => setHome(false) : null}
        place={leftHome ? { instrument, section: activeSection, practiceTab } : null}
        nextLesson={
          homeNextLesson
            ? (() => {
                const st = getTeacher();
                const saved = st.lessons?.[homeNextLesson.id];
                return {
                  title: homeNextLesson.title,
                  minutes: homeNextLesson.minutes ?? null,
                  step: saved && !saved.done && (saved.at ?? 0) > 0 ? saved.at + 1 : 0,
                  steps: homeNextLesson.steps.length,
                  beginner: ['none', 'little'].includes(st.intake?.experience),
                };
              })()
            : null
        }
        onNextLesson={homeNextLesson ? openNextLesson : null}
        learnFor={homeLearnFor}
        initialCard={homeCard}
      />
    );
  }

  return (
    <>
    {settingsSheet && (
      <div className="settings-sheet">
        <ToolScreen tool="settings" asSheet onBack={() => setSettingsSheet(false)} settingsProps={settingsProps} metronome={metronome} drums={drums} />
      </div>
    )}
    <AppShell
      onSettings={() => setSettingsSheet(true)}
      onHome={() => {
        setHomeCard(enteredCardRef.current);
        setHome(true);
      }}
      activeSection={activeSection}
      onSectionChange={setActiveSection}
      // Tapping the tab you're on again = back to its root (iOS).
      onReselect={(key) => {
        if (key === 'practice') setPracticeTab('home');
        if (key === 'studies') setStudiesBrowse(true);
      }}
      toolsActive={metronome.isRunning}
      metronomeSlot={
        activeSection === 'vocal' ? null : (
          <>
            <MetronomeBar metronome={metronome} drums={drums} />
            <DrumsBar metronome={metronome} drums={drums} />
          </>
        )
      }
      stage={
        // The Vocal section draws the voice itself (no neck/keys under it).
        earTrainingOwnsInstrument ||
        activeSection === 'vocal' ||
        activeSection === 'freeplay' ||
        activeSection === 'coach' ||
        (activeSection === 'teacher' && (instrument === 'piano' ? !pianoTeacherStage : !teacherStage)) ||
        (activeSection === 'practice' && (practiceTab === 'minuteChanges' || practiceTab === 'home')) ||
        // Nothing to show on the neck yet (flow review 2026-11-06: an empty
        // neck took a third of a phone): it appears once there is.
        (activeSection === 'practice' && practiceTab === 'rhythm' && !rhythmGame.exercise) ||
        (activeSection === 'practice' && practiceTab === 'drills' && !drill.exercise) ||
        (activeSection === 'practice' && practiceTab === 'trainer' && !lickTrainer.licksShown) ||
        (activeSection === 'practice' && practiceTab === 'ear-training' && !earTraining.open) ||
        (activeSection === 'compose' && progression.length === 0) ||
        (activeSection === 'studies' && studiesBrowse) ||
        (activeSection === 'studies' && studiesCourse === 'triads' && !triadStage) ||
        // A PDF sheet open in GuitarPro / PianoPro: the page gets the room.
        (activeSection === 'guitarpro' && gpSheetOpen) ||
        activeSection === 'stage' ||
        (activeSection === 'bassPractice' && !bassPractice.built) ? null : (
          <Stage
            fretboardProps={stageCompact ? { ...stageFretboardProps, compact: true } : stageFretboardProps}
            pianoProps={stagePianoProps}
            legendSlot={activeSection === 'compose' && colorMode === 'function' ? <NoteColorLegend /> : null}
          />
        )
      }
    >
      {coachRunning && activeSection !== 'coach' && activeSection !== 'teacher' && (
        <CoachBanner
          onCoach={() => {
            setTeacherStart((v) => ({ screen: 'coach', n: v.n + 1 }));
            setActiveSection('teacher');
          }}
        />
      )}

      {activeSection === 'compose' && (
        <ComposeView
          progressionText={progressionText}
          setProgressionText={setProgressionText}
          progression={progression}
          activeIndex={activeIndex}
          setActiveIndex={setActiveIndex}
          handlePrevChord={handlePrevChord}
          handleNextChord={handleNextChord}
          mode={mode}
          setMode={setMode}
          labelMode={labelMode}
          setLabelMode={setLabelMode}
          colorMode={colorMode}
          setColorMode={setColorMode}
          activePianoInversion={activePianoInversion}
          selectChordInversion={selectChordInversion}
          pianoSmoothMode={pianoSmoothMode}
          setPianoSmoothMode={setPianoSmoothMode}
          twoHandView={twoHandView}
          setTwoHandView={setTwoHandView}
          pianoChordToneSummary={pianoChordToneSummary}
          showHeatMap={showHeatMap}
          setShowHeatMap={setShowHeatMap}
          autoPlay={autoPlay}
          setAutoPlay={setAutoPlay}
          handlePlay={handlePlay}
          currentPosition={currentPosition}
          isValid={isValid}
          hasPositions={hasPositions}
          positions={positions}
          currentIndex={currentIndex}
          chordColor={chordColor}
          stepPosition={stepPosition}
          selectPosition={selectPosition}
          bassNotInTriad={bassNotInTriad}
          landingNotes={landingNotes}
          roadmap={roadmap}
          roadmapShapes={roadmapShapes}
          onRoadmapPick={pickRoadmapShape}
          scaleAnalysis={scaleAnalysis}
          emphasizeMood={emotionKey ? emotionProfile(emotionKey)?.scaleMood ?? null : null}
          tension={tension}
          clickedNote={clickedNote}
          nextChordText={nextChordText}
          voiceLeadingMessage={voiceLeadingMessage}
          smoothMode={smoothMode}
          setSmoothMode={setSmoothMode}
          capoFret={capoFret}
          setCapoFret={setCapoFret}
          onCancelCapo={handleCancelCapo}
          soundingProgressionText={soundingProgressionText}
          savedProgressions={savedProgressions}
          soundingKey={soundingKey}
          onTranspose={transposeProgression}
          training={{
            groups: trainingGroups,
            flowOpen: trainingFlowOpen,
            onOpen: handleOpenTrainingFlow,
            onAddCurrent: handleAddCurrentTrainingGroup,
            onRemoveGroup: handleRemoveTrainingGroup,
            onSend: handleSendTrainingGroups,
            onCancel: handleCancelTrainingFlow,
          }}
        />
      )}

      {activeSection === 'improvise' && (
        <ImproviseView
          emotionKey={emotionKey}
          handleEmotionChange={handleEmotionChange}
          selectedArtist={selectedArtist}
          handleArtistChange={handleArtistChange}
          displayedLick={displayedLick}
          handleSelectLibraryLick={handleSelectLibraryLick}
          handlePlayLick={handlePlayLick}
          lickTempo={lickTempo}
          handleLickTempoChange={setLickTempo}
          currentPosition={currentPosition}
          motifKind={motifKind}
          handleMotifChange={handleMotifChange}
          playingNoteOrder={playingNoteOrder}
          phrase={phrase}
          flatPhraseNotes={flatPhraseNotes}
          handleBuildPhrase={handleBuildPhrase}
          handlePlayPhrase={handlePlayPhrase}
          phrasePlayingOrder={phrasePlayingOrder}
          callResponse={callResponse}
          handleBuildCallResponse={handleBuildCallResponse}
          handlePlayCall={handlePlayCall}
          handlePlayResponse={handlePlayResponse}
          handlePlayCallAndResponse={handlePlayCallAndResponse}
          crPlaying={crPlaying}
          progressionLength={progression.length}
          soloCoachSubject={soloCoachSubject}
          soloFeedback={soloFeedback}
          handleAnalyzeSolo={handleAnalyzeSolo}
          jamSeed={jamSeed}
          onJamStage={setJamStage}
          onJamBack={() => {
            setJamSeed(null);
            setStageScreen((v) => ({ start: 'songs', n: (v?.n ?? 0) + 1 }));
          }}
        />
      )}

      {activeSection === 'practice' && (
        <PracticeView
          drill={drill}
          earTraining={earTraining}
          rhythmGame={rhythmGame}
          bending={bending}
          soloOpener={soloOpener}
          pianoPractice={pianoPractice}
          fallingNotes={fallingNotes}
          chordRhythm={chordRhythm}
          guitarChordRhythm={guitarChordRhythm}
          scalePractice={scalePractice}
          scaleFree={scaleFree}
          scalePracticeSeed={scalePracticeSeed}
          minuteSeed={minuteSeed}
          onTriadNeckStage={setTriadNeckStage}
          onScalePracticeSeedConsumed={() => setScalePracticeSeed(null)}
          scalePracticeLabelMode={scalePracticeLabelMode}
          onScalePracticeLabelModeChange={setScalePracticeLabelMode}
          metronome={metronome}
          activeTab={practiceTab}
          onTabChange={setPracticeTab}
          lickTrainer={lickTrainer}
          onSetLevel={
            supportsInstrument('coach', instrument)
              ? () => {
                  // The goal lives in the teacher now (its Goal tab).
                  setTeacherStart((v) => ({ screen: 'coach', n: v.n + 1 }));
                  setActiveSection('teacher');
                }
              : null
          }
        />
      )}

      {activeSection === 'studies' && (
        <StudiesSection
          course={studiesCourse}
          onCourseChange={setStudiesCourse}
          browsing={studiesBrowse}
          onBrowse={setStudiesBrowse}
          onExit={supportsInstrument('teacher', instrument) ? () => setActiveSection('teacher') : null}
          onChordBuilderStage={setChordBuilderStage}
          onTriadStage={setTriadStage}
          triadMetro={teacherMetro}
          cagedLessonId={studiesLessonId}
          onSelectCagedLesson={setStudiesLessonId}
          cagedProgress={cagedProgress}
          cagedRoadmap={
            activeCagedLesson.kind === 'connecting' || activeCagedLesson.kind === 'inversionMap'
              ? stageFretboardProps.roadmap
              : null
          }
          cagedInversionStringSet={cagedInversionStringSet}
          cagedKey={cagedKey}
          onCagedKeyChange={setCagedKey}
          cagedLessonVars={cagedVars}
          cagedLessonFacts={cagedLessonFacts(activeCagedLesson, cagedKey, cagedPositions)}
          resolveCagedExercise={(lesson) => resolveCagedExercise(lesson, cagedTriadPositions, cagedKey)}
          shapeShift={shapeShift}
          shapeQuiz={shapeQuiz}
          progressionAreas={progressionAreas}
          progressionAreaIndex={safeProgressionArea}
          onProgressionAreaChange={setCagedProgressionArea}
          progressionPlayer={progressionPlayer}
          chordToneLabels={cagedChordToneLabels}
          onChordToneLabelsChange={setCagedChordToneLabels}
          onCagedInversionStringSetChange={setCagedInversionStringSet}
          scalesLesson={scalesLesson}
          scalesProgress={scalesProgress}
          drill={drill}
          metronome={metronome}
          onOpenScaleEarTraining={() => {
            earTraining.setModeKey('scaleid');
            earTraining.start();
            setPracticeTab('ear-training');
            setActiveSection('practice');
          }}
          onOpenScalePracticeTransition={() => {
            setScalePracticeSeed({
              scaleKey: activeScaleLesson.scaleKey,
              root: scalesLesson.rootPitchClass,
              positionIndex: Math.min(scalesLesson.positionIndex, 3),
            });
            setPracticeTab('scalePractice');
            setActiveSection('practice');
          }}
          techniqueVisualizer={techniqueVisualizer}
          circleLesson={circleLesson}
          circleProgress={circleProgress}
          harmonyLesson={harmonyLesson}
          harmonyProgress={harmonyProgress}
          chordsByEarLesson={chordsByEarLesson}
          chordsByEarProgress={chordsByEarProgress}
          pianoLesson={pianoLesson}
          pianoCurriculumProgress={pianoCurriculumProgress}
        />
      )}

      {activeSection === 'songs' && (
        <SongsView
          onSongActiveChordChange={setSongActiveChord}
          onSongTabLickChange={setSongTabLick}
          onSongTabPlayingOrderChange={setSongTabPlayingOrder}
          onTabModeChange={setSongsTabMode}
          onBack={() => setActiveSection('guitarpro')}
        />
      )}

      {activeSection === 'guitarpro' && (
        <GuitarProView trainer={lickTrainer} onSheetOpen={setGpSheetOpen} openPractice={gpPracticeN} pianoProfile={pianoProfile} bassProfile={bassProfile} onFindSongs={supportsInstrument('songs', instrument) ? () => setActiveSection('songs') : undefined} />
      )}

      {activeSection === 'stage' && <StageView onAccount={() => setSettingsSheet(true)} />}
      {activeSection === 'freeplay' && <FreePlayView pianoProps={stagePianoProps} />}
      {activeSection === 'chords' && instrument === 'piano' && (
        <PianoChordLibraryView onStage={setPianoChordKeys} onAddToCompose={addToCompose} onOpenCompose={() => setActiveSection('compose')} noteEventRef={pianoChordNoteRef} />
      )}
      {activeSection === 'chords' && instrument !== 'piano' && (
        <ChordLibraryView
          key={chordLibN}
          onStage={setChordLibStage}
          onAddToCompose={addToCompose}
          onOpenCompose={() => setActiveSection('compose')}
          onPracticeChanges={(chords) => launchPracticeRef.current({ tool: 'minuteChanges', chords })}
        />
      )}
      {activeSection === 'vocal' && <VocalTrainingView key={vocalStart.n} initialScreen={vocalStart.screen} />}
      {activeSection === 'coach' && <CoachView />}
      {activeSection === 'bassPractice' && <BassPracticeView bp={bassPractice} free={bassFree} metronome={metronome} start={bassStart} />}
      {activeSection === 'teacher' && instrument !== 'piano' && (
        <TeacherView key={teacherStart.n} initialScreen={teacherStart.screen} initialLesson={teacherStart.lesson ?? null} onStage={setTeacherStage} metro={teacherMetro} gp={teacherGp} onLibrary={openLibrary} />
      )}
      {activeSection === 'teacher' && instrument === 'piano' && (
        <PianoTeacherView key={teacherStart.n} initialScreen={teacherStart.screen} onStage={setPianoTeacherStage} noteRef={pianoTeacherNoteRef} metro={teacherMetro} onLibrary={openLibrary} />
      )}
    </AppShell>
    </>
  );
}

export default App;
