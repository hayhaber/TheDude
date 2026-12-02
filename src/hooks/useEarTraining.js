import { useEffect, useRef, useState } from 'react';
import {
  EAR_TRAINING_MODES,
  EAR_TRAINING_DIFFICULTIES,
  EAR_TRAINING_PRACTICE_MODES,
  TIMED_CHALLENGE_DURATION_S,
  generateQuestion,
  midiForCell,
  pianoQuizKeys,
  loadBestStreak,
  saveBestStreak,
  loadLifetimeStats,
  saveLifetimeStats,
} from '../music/earTraining';
import { playQuestionAudio, playAnswerFeedbackAudio, setEarTrainingInstrument } from '../audio/earTrainingPlayer';
import { useInstrument } from '../instruments/useInstrument';
import { logPerf } from '../coach/perfLog';

const MISTAKE_FLASH_MS = 700;
// How long Timed mode holds the just-answered question's feedback on screen
// before loading the next one — the score/streak counters already update
// the instant an answer comes in (registerResult runs synchronously before
// this), so only the visible question/fretboard swap is delayed.
const FEEDBACK_HOLD_MS = 2000;
// Every question kind auto-advances in every mode — no "Next" button to
// press. A right answer just needs a beat to register; a wrong one holds
// longer so the reveal marker (and, for pitch/call-&-response, the picked-
// note → correct-note playback) both land before the next question wipes
// them. Applied uniformly across all modes per explicit request — Chord
// Recognition got this treatment first, then Interval/Triad/Scale ID
// (identical "listen, pick a button, see the reveal" shape) were brought in
// line with it too.
const AUTO_ADVANCE_QUESTION_KINDS = new Set([
  'pitch',
  'callresponse',
  'chord',
  'triad',
  'direction',
  'scaledegree',
  'interval',
  'rhythm',
  'scaleid',
]);
const AUTO_ADVANCE_CORRECT_MS = 1100;
const AUTO_ADVANCE_WRONG_MS = 2600;
// Timed mode is a race against the clock: the result is shown only briefly
// (a wrong answer a little longer, so the right one can be seen) — user's
// request 2026-11-03, same values in the singers' ear training.
export const TIMED_HOLD_CORRECT_MS = 500;
export const TIMED_HOLD_WRONG_MS = 1200;
// Performance log (coach/perfLog.js): answers are gathered per
// mode/difficulty/pace and logged when the session finishes (Finish, the
// Timed clock running out), when the mode/difficulty/pace changes mid-
// session (≥1 answer), or when the player leaves (Exit, the tab left —
// flushPerf) with at least MIN_ANSWERS_TO_LOG answers.
const MIN_ANSWERS_TO_LOG = 5;

// Owns the whole quiz session (mode/difficulty, current question, click/
// choice progress, feedback flashes, score/streak). Talks to the Fretboard
// only through plain data (quiz cells + a click callback) — see
// components/EarTrainingModal for how it wires into a dedicated Fretboard
// instance, entirely separate from the main chord-progression fretboard.
export function useEarTraining() {
  const { instrument } = useInstrument();
  setEarTrainingInstrument(instrument);
  const [open, setOpen] = useState(false);
  const [modeKey, setModeKey] = useState(EAR_TRAINING_MODES[0].key);
  const [difficultyKey, setDifficultyKey] = useState(EAR_TRAINING_DIFFICULTIES[0].key);
  const [question, setQuestion] = useState(null);
  const [progress, setProgress] = useState([]); // call & response: cells clicked correctly so far
  const [mistakeMade, setMistakeMade] = useState(false);
  const [feedback, setFeedback] = useState(null); // { correct, cell? } | null
  const [answeredChoiceKey, setAnsweredChoiceKey] = useState(null);
  // Set when the player hits "Play again" after answering a fret question —
  // cancels the auto-advance so they can re-listen / study the reveal for
  // as long as they want, and a Next button appears to move on manually.
  const [autoAdvancePaused, setAutoAdvancePaused] = useState(false);
  const [score, setScore] = useState({ correct: 0, total: 0 });
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  // Cross-session accuracy per mode — unlike score/streak above (which
  // reset to 0 every time a session starts), this accumulates forever, so
  // there's an actual answer to "am I getting better at this over time?".
  const [lifetimeStats, setLifetimeStats] = useState({ correct: 0, total: 0 });
  const lifetimeStatsRef = useRef({ correct: 0, total: 0 });
  const [practiceMode, setPracticeMode] = useState(EAR_TRAINING_PRACTICE_MODES[0].key);
  const [timeRemaining, setTimeRemaining] = useState(TIMED_CHALLENGE_DURATION_S);
  const [isTimedOver, setIsTimedOver] = useState(false);
  // Has this question's sound been played yet? (the key reads Play, then Play again)
  const [heard, setHeard] = useState(false);
  // "Finish" ends a session by choice and shows its summary.
  const [isFinished, setIsFinished] = useState(false);
  const [sessionBestStreak, setSessionBestStreak] = useState(0);
  // True once the current question has a terminal answer — in Standard mode
  // this holds the fretboard/feedback on screen until the player clicks
  // Next (see next() below); in Timed mode it's set and immediately
  // consumed by advance()'s own newQuestion() call in the same render.
  const [answered, setAnswered] = useState(false);

  const mistakeTimeoutRef = useRef(null);
  const timerIntervalRef = useRef(null);
  const timerDeadlineRef = useRef(null); // wall-clock ms timestamp the countdown ends at
  const feedbackHoldTimeoutRef = useRef(null);
  const bestStreakRef = useRef(0);
  // Set by start(), consumed by the very next newQuestion() — the player
  // just tapped "Start Quiz" and hasn't necessarily settled in yet (picking
  // a mode/difficulty, getting instruments ready, reading the "what is this
  // exercise?" explainer, ...), so the first question must NOT play itself;
  // it waits for an explicit Play tap. Every question after that (auto-
  // advance, Next, Skip, switching mode/difficulty mid-session) still
  // autoplays as before — by then the player is already actively practicing.
  const suppressAutoplayOnceRef = useRef(false);
  // Answers not yet written to the performance log (see MIN_ANSWERS_TO_LOG).
  const perfRunRef = useRef(null); // { mode, difficulty, practiceMode, correct, total, streak, bestStreak, startedAt }

  // keepIfShort: too few answers to log yet — keep gathering them (the
  // session is still open; the player may come back to it).
  function flushPerf(minAnswers = MIN_ANSWERS_TO_LOG, { keepIfShort = false } = {}) {
    const run = perfRunRef.current;
    if (keepIfShort && run && run.total < minAnswers) return;
    perfRunRef.current = null;
    if (!run || run.total === 0 || run.total < minAnswers) return;
    logPerf({
      tool: 'ear',
      item: run.mode,
      durationMs: Date.now() - run.startedAt,
      metrics: {
        correct: run.correct,
        total: run.total,
        accuracyPct: Math.round((run.correct / run.total) * 100),
        difficulty: run.difficulty,
        practiceMode: run.practiceMode,
        bestStreak: run.bestStreak,
        instrument,
      },
    });
  }

  const difficulty = EAR_TRAINING_DIFFICULTIES.find((d) => d.key === difficultyKey) ?? EAR_TRAINING_DIFFICULTIES[0];

  useEffect(() => {
    const best = loadBestStreak(modeKey);
    bestStreakRef.current = best;
    setBestStreak(best);
    const lifetime = loadLifetimeStats(modeKey);
    lifetimeStatsRef.current = lifetime;
    setLifetimeStats(lifetime);
  }, [modeKey]);

  // Any change of pace (including the very first mount) leaves the timer
  // fully reset and paused at the full duration — it only ever starts
  // inside start() itself, never as a side effect of toggling the switch.
  // This is also what makes Timed -> Standard -> Timed a genuinely fresh
  // 60s run instead of the interval quietly continuing in the background:
  // without clearing it here, an interval started under 'timed' kept
  // ticking after switching to 'standard' (invisible, since the countdown
  // UI is hidden outside Timed mode) and would resume mid-count — or even
  // fire isTimedOver — the moment the user switched back.
  useEffect(() => {
    if (timerIntervalRef.current) {
      clearInterval(timerIntervalRef.current);
      timerIntervalRef.current = null;
    }
    timerDeadlineRef.current = null;
    if (feedbackHoldTimeoutRef.current) {
      clearTimeout(feedbackHoldTimeoutRef.current);
      feedbackHoldTimeoutRef.current = null;
    }
    setTimeRemaining(TIMED_CHALLENGE_DURATION_S);
    setIsTimedOver(false);
    setScore({ correct: 0, total: 0 });
    setStreak(0);
    setAnswered(false);
    setFeedback(null);
    setAnsweredChoiceKey(null);
  }, [practiceMode]);

  useEffect(() => () => clearTimers(), []);

  // A plain "decrement once per tick" counter drifts or outright stalls
  // whenever the browser throttles setInterval — which it aggressively does
  // for backgrounded/inactive tabs — so a player who switches tabs mid-run
  // comes back to a countdown that's frozen or wildly behind real elapsed
  // time. Recomputing from a fixed wall-clock deadline every tick makes the
  // displayed number self-correct regardless of how irregularly the
  // interval actually fires. This listener forces one extra recompute the
  // moment the tab becomes visible again, so the number snaps back in sync
  // immediately rather than waiting for the next (possibly still-delayed)
  // tick.
  useEffect(() => {
    function handleVisibility() {
      if (document.visibilityState === 'visible' && timerIntervalRef.current) {
        tickTimer();
      }
    }
    document.addEventListener('visibilitychange', handleVisibility);
    return () => document.removeEventListener('visibilitychange', handleVisibility);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function clearTimers() {
    if (mistakeTimeoutRef.current) clearTimeout(mistakeTimeoutRef.current);
    if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
    if (feedbackHoldTimeoutRef.current) clearTimeout(feedbackHoldTimeoutRef.current);
  }

  function newQuestion() {
    if (mistakeTimeoutRef.current) clearTimeout(mistakeTimeoutRef.current);
    const q = generateQuestion(modeKey, difficulty);
    setQuestion(q);
    setProgress([]);
    setMistakeMade(false);
    setFeedback(null);
    setAnsweredChoiceKey(null);
    setAnswered(false);
    setAutoAdvancePaused(false);
    // Auto-play the instant a question loads — every reference ear-training
    // app (EarMaster, Tenuto, ...) does this once the player is actually
    // mid-session, so they never have to remember to press Play just to
    // hear the next attempt. The one exception is the very first question
    // right after "Start Quiz" (see suppressAutoplayOnceRef's own comment)
    // — the player isn't necessarily ready yet, so that one waits for an
    // explicit Play tap instead. Safe re: autoplay policy either way — this
    // only ever runs after the "Start Quiz" tap has already unlocked the
    // AudioContext (see EarTrainingModal.jsx's own comment on that).
    if (suppressAutoplayOnceRef.current) {
      suppressAutoplayOnceRef.current = false;
      setHeard(false);
    } else {
      playQuestionAudio(q);
      setHeard(true);
    }
  }

  // Covers both the initial question on start() and regenerating one
  // whenever mode/difficulty changes mid-session.
  // v1.0.218: a new mode / difficulty is a fresh start too — its first
  // question waits for Play (key "Play", not "Play again"; the Timed clock
  // starts with that play) instead of sounding the moment the menu closes.
  useEffect(() => {
    if (!open) return;
    suppressAutoplayOnceRef.current = true;
    newQuestion();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, modeKey, difficultyKey]);

  // Actually starts the 60s interval — pulled out of start() so any
  // interaction (pressing Play, or answering directly) can trigger it too.
  // Switching to Timed mid-session (the toggle lives inside the controls
  // row, only reachable once a session is already open) leaves the
  // countdown paused at the full duration with no "Start" button on screen
  // to press — without this, the only way to actually begin it was to Exit
  // and re-Start the whole session, which looked exactly like "the timer
  // is broken" since the number just sat there.
  // Recomputes remaining seconds from timerDeadlineRef (wall clock), not by
  // trusting that this tick fired exactly 1000ms after the last one — see
  // the visibilitychange effect above for why that distinction matters.
  function tickTimer() {
    const remaining = Math.max(0, Math.ceil((timerDeadlineRef.current - Date.now()) / 1000));
    setTimeRemaining(remaining);
    if (remaining <= 0) {
      clearInterval(timerIntervalRef.current);
      timerIntervalRef.current = null;
      timerDeadlineRef.current = null;
      if (feedbackHoldTimeoutRef.current) {
        clearTimeout(feedbackHoldTimeoutRef.current);
        feedbackHoldTimeoutRef.current = null;
      }
      setIsTimedOver(true);
      flushPerf(1);
    }
  }

  function beginTimedCountdown() {
    if (timerIntervalRef.current) return; // already running
    timerDeadlineRef.current = Date.now() + TIMED_CHALLENGE_DURATION_S * 1000;
    // Ticking faster than 1000ms doesn't change what's displayed (still
    // whole seconds, via Math.ceil above) — it just means a throttled tab
    // catches back up to the real deadline sooner once it wakes up.
    timerIntervalRef.current = setInterval(tickTimer, 250);
  }

  // Called from every "the player just engaged with this question" path
  // (Play, or answering directly without pressing Play first) — starts the
  // countdown on first contact rather than requiring a specific button.
  function ensureTimerRunning() {
    if (practiceMode === 'timed' && !isTimedOver && !timerIntervalRef.current) {
      beginTimedCountdown();
    }
  }

  function start() {
    // Only arm the suppression on a real closed->open transition (tapping
    // "Start Quiz" fresh) — start() is also reused by the Timed summary
    // screen's "Play again" button, where `open` is already true and this
    // must keep behaving exactly as it already did.
    if (!open) suppressAutoplayOnceRef.current = true;
    setOpen(true);
    setScore({ correct: 0, total: 0 });
    setStreak(0);
    setIsTimedOver(false);
    setIsFinished(false);
    setSessionBestStreak(0);
    if (timerIntervalRef.current) {
      clearInterval(timerIntervalRef.current);
      timerIntervalRef.current = null;
    }
    timerDeadlineRef.current = null;

    // v1.0.214 (user: "the clock starts the moment I enter Timed, no way
    // to start over"): the clock waits at the full minute and starts on the
    // first Play / answer (ensureTimerRunning) — the first question doesn't
    // auto-play, so the player starts it when ready. Again (summary) = the
    // same: the next question plays, so the clock starts with it.
    if (practiceMode === 'timed') setTimeRemaining(TIMED_CHALLENGE_DURATION_S);
  }

  // Start over in the middle of a run: a fresh score and a full, waiting
  // clock; the new question waits for Play (its sound starts the clock).
  function restart() {
    flushPerf(1);
    clearTimers();
    timerIntervalRef.current = null;
    timerDeadlineRef.current = null;
    feedbackHoldTimeoutRef.current = null;
    setScore({ correct: 0, total: 0 });
    setStreak(0);
    setSessionBestStreak(0);
    setIsTimedOver(false);
    setIsFinished(false);
    setTimeRemaining(TIMED_CHALLENGE_DURATION_S);
    suppressAutoplayOnceRef.current = true;
    newQuestion();
  }

  function finish() {
    flushPerf(1);
    clearTimers();
    timerIntervalRef.current = null;
    setIsFinished(true);
  }

  function exit() {
    flushPerf();
    clearTimers();
    setOpen(false);
    setQuestion(null);
  }

  // Terminal point for every answer path (pitch click, completed
  // call-response phrase, choice pick). Standard mode just marks the
  // question as answered and stops there — the fretboard/feedback stays
  // exactly as-is until next() is called. Timed mode holds the same
  // correct/incorrect feedback on screen for FEEDBACK_HOLD_MS (score/streak
  // are already updated by this point, by the caller) before swapping in
  // the next question, so the player actually sees the result of a fast
  // answer instead of it flashing away instantly.
  function advance(wasCorrect) {
    setAnswered(true);
    // Fret questions (pitch / call-&-response) and Chord Recognition flow on
    // their own in every mode — the player never presses Next (see
    // AUTO_ADVANCE_QUESTION_KINDS's own comment). Every other choice question
    // still waits for Next in Standard mode (so the revealed interval/scale
    // can be studied), and auto-advances only under the Timed clock.
    const autoFlows = AUTO_ADVANCE_QUESTION_KINDS.has(question?.kind);
    if (!autoFlows && practiceMode !== 'timed') return;
    const timed = practiceMode === 'timed';
    const holdMs = timed
      ? wasCorrect
        ? TIMED_HOLD_CORRECT_MS
        : TIMED_HOLD_WRONG_MS
      : autoFlows
      ? wasCorrect
        ? AUTO_ADVANCE_CORRECT_MS
        : AUTO_ADVANCE_WRONG_MS
      : FEEDBACK_HOLD_MS;
    // Piano: a melodic answer is shown one key at a time (EarTrainingModal's
    // useSequentialReveal, 650 ms per note) — stay long enough to see it.
    const melodic =
      !timed &&
      instrument === 'piano' &&
      !question?.harmonic &&
      ['direction', 'interval', 'scaleid'].includes(question?.kind) &&
      (question?.notesToPlay?.length ?? 0) > 1;
    const shownMs = melodic ? holdMs + question.notesToPlay.length * 650 : holdMs;
    if (feedbackHoldTimeoutRef.current) clearTimeout(feedbackHoldTimeoutRef.current);
    feedbackHoldTimeoutRef.current = setTimeout(() => {
      feedbackHoldTimeoutRef.current = null;
      newQuestion();
    }, shownMs);
  }

  function next() {
    if (!answered) return;
    newQuestion();
  }

  // Timed mode's version of "next question" while a click/answer arrives
  // during the FEEDBACK_HOLD_MS flash: rather than silently dropping that
  // input (the old behavior — the fretboard/choices give no visual sign
  // they're temporarily inert, so a fast player firing off another answer
  // right away just saw nothing happen), treat it as "I've seen the result,
  // move on now" — cuts the hold short instead of forcing the full wait.
  // Doesn't re-score the still-displayed question a second time; the next
  // question becomes answerable immediately after, so a fast player is
  // never held up by a fixed delay — the effective feedback display time is
  // exactly as long as their own reaction time.
  function skipAheadFromHold() {
    if (feedbackHoldTimeoutRef.current) {
      clearTimeout(feedbackHoldTimeoutRef.current);
      feedbackHoldTimeoutRef.current = null;
    }
    newQuestion();
  }

  function replay() {
    playQuestionAudio(question);
    setHeard(true);
    ensureTimerRunning();
    // Asking to hear it again after answering means "don't rush me" — stop
    // the pending auto-advance and hand control back via the Next button.
    if (answered && feedbackHoldTimeoutRef.current) {
      clearTimeout(feedbackHoldTimeoutRef.current);
      feedbackHoldTimeoutRef.current = null;
      setAutoAdvancePaused(true);
    }
  }

  function registerResult(wasCorrect) {
    let run = perfRunRef.current;
    if (run && (run.mode !== modeKey || run.difficulty !== difficultyKey || run.practiceMode !== practiceMode)) {
      flushPerf(1);
      run = null;
    }
    if (!run) {
      run = { mode: modeKey, difficulty: difficultyKey, practiceMode, correct: 0, total: 0, streak: 0, bestStreak: 0, startedAt: Date.now() };
      perfRunRef.current = run;
    }
    run.total += 1;
    if (wasCorrect) run.correct += 1;
    run.streak = wasCorrect ? run.streak + 1 : 0;
    run.bestStreak = Math.max(run.bestStreak, run.streak);
    setScore((s) => ({ correct: s.correct + (wasCorrect ? 1 : 0), total: s.total + 1 }));
    setStreak((s) => {
      const next = wasCorrect ? s + 1 : 0;
      setSessionBestStreak((b) => Math.max(b, next));
      if (next > bestStreakRef.current) {
        bestStreakRef.current = next;
        setBestStreak(next);
        saveBestStreak(modeKey, next);
      }
      return next;
    });
    // Persisted immediately (not just held in state) so it survives closing
    // the quiz or the tab mid-session, same as best streak above.
    const nextLifetime = {
      correct: lifetimeStatsRef.current.correct + (wasCorrect ? 1 : 0),
      total: lifetimeStatsRef.current.total + 1,
      at: Date.now(), // when this mode was last practised (the start card's order)
    };
    lifetimeStatsRef.current = nextLifetime;
    setLifetimeStats(nextLifetime);
    saveLifetimeStats(modeKey, nextLifetime);
  }

  // Shared by handleFretClick (guitar: cell -> midi) and handlePianoKeyClick
  // (piano: already a midi) — both fret-question kinds ('pitch',
  // 'callresponse') are answered purely in terms of the clicked MIDI note,
  // the cell/key coordinate is only carried along for the reveal-marker UI.
  function handleAnsweredMidi(midi, cellForFeedback) {
    if (!question || isTimedOver) return;
    if (answered) {
      // A tap during the post-answer hold means "I've seen it, move on".
      if (feedbackHoldTimeoutRef.current) skipAheadFromHold();
      return;
    }
    ensureTimerRunning();

    if (question.kind === 'pitch') {
      const correct = question.targetMidiSet.includes(midi);
      setFeedback({ correct, cell: cellForFeedback });
      registerResult(correct);
      // Sound the note they picked — and on a miss, the correct note right
      // after it, so the ear hears the gap it got wrong.
      playAnswerFeedbackAudio(midi, correct ? null : question.notesToPlay[0].midi);
      advance(correct);
      return;
    }

    if (question.kind === 'callresponse') {
      const expectedMidi = question.targetMidiSequence[progress.length];
      const correct = midi === expectedMidi;
      setFeedback({ correct, cell: cellForFeedback });
      playAnswerFeedbackAudio(midi, correct ? null : expectedMidi);

      if (correct) {
        const nextProgress = [...progress, { ...cellForFeedback, midi }];
        setProgress(nextProgress);
        if (nextProgress.length === question.targetMidiSequence.length) {
          registerResult(!mistakeMade);
          advance(!mistakeMade);
        }
      } else {
        setMistakeMade(true);
        if (mistakeTimeoutRef.current) clearTimeout(mistakeTimeoutRef.current);
        mistakeTimeoutRef.current = setTimeout(() => setFeedback(null), MISTAKE_FLASH_MS);
      }
    }
  }

  function handleFretClick(stringIndex, fret) {
    handleAnsweredMidi(midiForCell(stringIndex, fret), { stringIndex, fret });
  }

  // Public alias for handleAnsweredMidi, with no fretboard cell to flash —
  // used by the mic-based "play it on your guitar" answer mode (see
  // hooks/useMicAnswerDetector.js), so a mic-detected note is graded through
  // the exact same pitch/callresponse logic a click already uses, rather
  // than a second, divergent copy of it.
  function submitMidiAnswer(midi) {
    handleAnsweredMidi(midi, null);
  }

  // Piano equivalent of handleFretClick — a key IS a MIDI note already, no
  // cell-to-pitch lookup needed. See PianoKeyboard's quiz props.
  function handlePianoKeyClick(midi) {
    handleAnsweredMidi(midi, { midi });
  }

  function handleChoice(choiceKey) {
    if (!question || !question.choices || isTimedOver) return;
    if (answeredChoiceKey) {
      if (feedbackHoldTimeoutRef.current) skipAheadFromHold();
      return;
    }
    ensureTimerRunning();
    const correct = choiceKey === question.correctChoiceKey;
    setAnsweredChoiceKey(choiceKey);
    setFeedback({ correct });
    registerResult(correct);
    advance(correct);
  }

  const accuracyPct = score.total > 0 ? Math.round((score.correct / score.total) * 100) : null;
  const incorrectCount = score.total - score.correct;
  const lifetimeAccuracyPct =
    lifetimeStats.total > 0 ? Math.round((lifetimeStats.correct / lifetimeStats.total) * 100) : null;

  const isChoiceQuestion = !!question?.choices;
  const isFretQuestion = !!question && !question.choices;

  // Quiz-answerable cells: the current difficulty's full grid for fret
  // questions, nothing for choice questions (those are answered via
  // buttons, not the neck). Single source of truth — consumed by both the
  // shared Stage Fretboard (App.jsx) and EarTrainingModal's own UI.
  const quizCells = !isFretQuestion
    ? []
    : // Pitch questions carry their own answer grid (see generatePitchQuestion):
      // the string(s) offered depend on the difficulty AND, at the easier
      // tiers, on which string this particular note was played on.
      question.kind === 'pitch'
      ? question.answerStringIndices.flatMap((stringIndex) =>
          Array.from({ length: question.answerFretMax + 1 }, (_, fret) => ({ stringIndex, fret }))
        )
      : difficulty.stringIndices.flatMap((stringIndex) =>
          Array.from({ length: difficulty.fretMax - difficulty.fretMin + 1 }, (_, i) => ({
            stringIndex,
            fret: difficulty.fretMin + i,
          }))
        );

  // Call & response: show already-correct notes as reveal markers so the
  // player can see how far through the phrase they are (each one only ever
  // lands in `progress` after being answered correctly, so always green).
  // Choice questions (triad/chord/interval/scaleid): once answered, reveal
  // the actual chord/interval/scale that was played — `correct` carries the
  // just-submitted answer's result so Fretboard can color it green (got it)
  // or gold (missed it, here's what it actually was) instead of one fixed
  // color regardless of outcome.
  const quizRevealCells =
    question?.kind === 'callresponse'
      ? progress.map((p) => ({ ...p, correct: true }))
      : isChoiceQuestion && answeredChoiceKey
        ? question.notesToPlay.map((n) => ({ stringIndex: n.stringIndex, fret: n.fret, correct: feedback?.correct }))
        : // Pitch: on a wrong answer, reveal where the note actually was
          // (gold) so the player can see what they missed.
          question?.kind === 'pitch' && feedback && !feedback.correct
          ? question.notesToPlay.map((n) => ({ stringIndex: n.stringIndex, fret: n.fret, correct: false }))
          : [];

  // Piano-mode equivalents of quizCells/quizRevealCells above — same
  // question/progress state, just expressed as MIDI keys instead of
  // fretboard cells (see pianoQuizKeys's comment for why the pool is
  // derived from the difficulty's guitar ranges rather than a separate
  // piano-specific range).
  // Piano's click pool mirrors the guitar quizCells exactly — for pitch
  // that means the MIDI notes of whatever string(s)/frets the answer grid
  // is currently offering, not the difficulty's static guitar ranges.
  const quizPianoKeys = !isFretQuestion
    ? []
    : question.kind === 'pitch'
      ? Array.from(new Set(quizCells.map((c) => midiForCell(c.stringIndex, c.fret))))
          .sort((a, b) => a - b)
          .map((midi) => ({ midi }))
      : pianoQuizKeys(difficulty);
  const quizRevealPianoKeys =
    question?.kind === 'callresponse'
      ? progress.map((p) => ({ midi: p.midi }))
      : isChoiceQuestion && answeredChoiceKey
        ? question.notesToPlay.map((n) => ({ midi: n.midi }))
        : [];

  return {
    open,
    start,
    exit,
    modeKey,
    setModeKey,
    modes: EAR_TRAINING_MODES,
    difficultyKey,
    setDifficultyKey,
    difficulties: EAR_TRAINING_DIFFICULTIES,
    difficulty,
    question,
    progress,
    feedback,
    answeredChoiceKey,
    score,
    accuracyPct,
    incorrectCount,
    streak,
    bestStreak,
    lifetimeStats,
    lifetimeAccuracyPct,
    practiceMode,
    setPracticeMode,
    practiceModes: EAR_TRAINING_PRACTICE_MODES,
    timeRemaining,
    timerRunning: !!timerIntervalRef.current,
    heard,
    restart,
    timedDurationS: TIMED_CHALLENGE_DURATION_S,
    isTimedOver,
    isFinished,
    finish,
    sessionBestStreak,
    answered,
    autoAdvancePaused,
    next,
    replay,
    handleFretClick,
    handlePianoKeyClick,
    handleChoice,
    submitMidiAnswer,
    isFretQuestion,
    quizCells,
    quizRevealCells,
    quizPianoKeys,
    quizRevealPianoKeys,
    // Record the session so far (e.g. the tab was left) — see MIN_ANSWERS_TO_LOG.
    flushPerf: () => flushPerf(MIN_ANSWERS_TO_LOG, { keepIfShort: true }),
    skip: () => {
      if (isTimedOver || answered) return;
      registerResult(false);
      newQuestion();
    },
  };
}
