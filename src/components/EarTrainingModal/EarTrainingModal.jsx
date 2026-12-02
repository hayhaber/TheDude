import { useEffect, useState } from 'react';
import { useLanguage } from '../../i18n/LanguageContext';
import { InfoTooltip } from '../InfoTooltip/InfoTooltip';
import { useInstrument } from '../../instruments/useInstrument';
import { noteNameForMidi, loadLifetimeStats, loadBestStreak } from '../../music/earTraining';
import { LibraryRow } from '../PracticeView/PracticeHome';
import { Fretboard } from '../Fretboard/Fretboard';
import { PianoKeyboard } from '../PianoKeyboard/PianoKeyboard';
import { EarTrainingMicAnswer } from './EarTrainingMicAnswer';
import './EarTrainingModal.css';
import { Select } from '../ui/Select';
import { Button, PlayGlyph, RestartGlyph } from '../ui/controls';
import { LineIcon } from '../LineIcon/LineIcon';

// question.prompt/choices[].label come from music/earTraining.js as fixed
// English strings (also used internally there for nothing beyond display),
// so they're not read directly here — this reconstructs the same text from
// translated pieces instead, keeping the engine itself untouched.
function promptFor(t, question) {
  if (question.kind === 'pitch') return t('earTraining.prompt.pitch');
  if (question.kind === 'chord') return t(question.needsRoot ? 'earTraining.prompt.chordRootQuality' : 'earTraining.prompt.chord');
  if (question.kind === 'direction') return t(question.allowSame ? 'earTraining.prompt.directionSame' : 'earTraining.prompt.direction');
  if (question.kind === 'scaledegree') return t('earTraining.prompt.scaledegree');
  if (question.kind === 'interval') return t('earTraining.prompt.interval');
  if (question.kind === 'callresponse') return t('earTraining.prompt.callresponse', { length: question.targetMidiSequence.length });
  if (question.kind === 'triad') return t('earTraining.prompt.triad');
  if (question.kind === 'rhythm') return t('earTraining.prompt.rhythm');
  if (question.kind === 'scaleid') return t('earTraining.prompt.scaleid');
  return question.prompt;
}

function choiceLabel(t, question, choice) {
  if (question.kind === 'triad' || question.kind === 'chord') {
    const qualityText = t(`quality.${choice.label}`);
    // rootLetter only present on the intermediate tier's combo choices (e.g.
    // "C Major") — note letters are shown as plain, untranslated letters
    // everywhere else in the app too, so only the quality half is translated.
    return choice.rootLetter ? `${choice.rootLetter} ${qualityText}` : qualityText;
  }
  if (question.kind === 'direction') return t(`direction.${choice.label}`);
  if (question.kind === 'interval') return t(`interval.${choice.label}`);
  if (question.kind === 'scaleid') return t(choice.labelKey);
  return choice.label;
}

// Owns the quiz UI (mode/difficulty pills, scoreboard, prompt, choices) but
// not the neck itself — the quiz's cells/reveal markers/feedback come from
// useEarTraining and are rendered by the one shared Stage Fretboard (see
// App.jsx's stageFretboardProps resolver), the same neck every other
// section uses. "Exit Quiz" just calls onClose.
// `variant='inline'` embeds the same quiz UI directly in a tab (PracticeView)
// instead of as a fixed modal over everything. A quiz still needs an
// explicit "Start Quiz" tap either way — that's the user gesture that
// unlocks the AudioContext for the very first sound, so it can't be
// skipped/auto-started even inline.
// Piano: the notes of a melodic answer (higher/lower, a melodic interval, a
// scale) lit one at a time, in the order they were played, over and over —
// both keys lit at once can't show which way the melody went.
const REVEAL_STEP_MS = 650;
const REVEAL_PAUSE_MS = 700;

function useSequentialReveal(notes, active) {
  const [index, setIndex] = useState(-1);
  const count = notes?.length ?? 0;
  const key = active && count > 1 ? notes.map((n) => n.midi).join(',') : '';
  useEffect(() => {
    if (!key) {
      setIndex(-1);
      return undefined;
    }
    let i = 0;
    let timer;
    const tick = () => {
      setIndex(i < count ? i : -1); // -1 = a short pause before it repeats
      const wait = i < count ? REVEAL_STEP_MS : REVEAL_PAUSE_MS;
      i = i < count ? i + 1 : 0;
      timer = setTimeout(tick, wait);
    };
    tick();
    return () => clearTimeout(timer);
  }, [key, count]);
  return key ? index : null;
}

export function EarTrainingModal({ earTraining, onClose, variant = 'modal' }) {
  const isInline = variant === 'inline';
  const { t } = useLanguage();
  const { instrument } = useInstrument();

  if (!earTraining.open) {
    if (!isInline) return null;
    // v1.0.325 (user: "the ear-training results aren't saved"): they were —
    // per answer, per mode — but shown only at the foot of a running
    // session, so on coming back nothing told you how you did. Now the
    // start screen lists every mode you've practised (latest first), the
    // way Fitness shows your history: accuracy, answers, best streak;
    // a tap continues that mode.
    const history = earTraining.modes
      .map((m) => ({ m, life: loadLifetimeStats(m.key), best: loadBestStreak(m.key) }))
      .filter((r) => r.life.total > 0)
      .sort((a, b) => (b.life.at ?? 0) - (a.life.at ?? 0));
    const startMode = (key) => {
      earTraining.setModeKey(key);
      earTraining.start();
    };
    return (
      <div className="ear-training-start">
      {history.length > 0 && (
        <section className="ph-section ear-training-history">
          <h2 className="ph-section-title">{t('earTraining.history')}</h2>
          <div className="ph-group">
            {history.map(({ m, life, best }) => (
              <LibraryRow
                key={m.key}
                color="#34C759"
                icon="ear"
                title={t(m.labelKey)}
                desc={t('earTraining.historyLine')
                  .replace('{pct}', Math.round((life.correct / life.total) * 100))
                  .replace('{n}', life.total) + (best > 0 ? ` · ${t('earTraining.bestStreak')} ${best}` : '')}
                onClick={() => startMode(m.key)}
              />
            ))}
          </div>
        </section>
      )}
      <div className="ear-training-start-card">
        <p className="ear-training-start-copy" dir="auto">
          {t(instrument === 'piano' ? 'earTraining.startCopyPiano' : 'earTraining.startCopy')}
        </p>
        <Button variant="filled" size="lg" icon={<PlayGlyph />} onClick={earTraining.start}>
          {t('earTraining.startQuiz').replace(/^▶\s*/, '')}
        </Button>
      </div>
      </div>
    );
  }

  const {
    modeKey,
    setModeKey,
    modes,
    difficultyKey,
    setDifficultyKey,
    difficulties,
    question,
    progress,
    feedback,
    answeredChoiceKey,
    score,
    accuracyPct,
    incorrectCount,
    streak,
    bestStreak,
    lifetimeAccuracyPct,
    practiceMode,
    setPracticeMode,
    practiceModes,
    timeRemaining,
    timerRunning,
    heard,
    restart,
    isTimedOver,
    isFinished,
    finish,
    sessionBestStreak,
    answered,
    autoAdvancePaused,
    next,
    replay,
    handleChoice,
    skip,
    isFretQuestion,
    quizCells,
    quizRevealCells,
    quizPianoKeys,
    quizRevealPianoKeys,
    handleFretClick,
    handlePianoKeyClick,
  } = earTraining;

  const isChoiceQuestion = !!question?.choices;
  const isTimed = practiceMode === 'timed';
  const isChordQuiz = question?.kind === 'chord';
  // Every mode now flows on its own (see useEarTraining's
  // AUTO_ADVANCE_QUESTION_KINDS — it covers every kind that exists), so
  // this is simply "is there a question at all": isFretQuestion (pitch/
  // call-&-response) and isChoiceQuestion (chord/triad/interval/scaleid)
  // together exhaust every kind by construction. One flag shared by the
  // Next-button logic below and the inline-instrument choice.
  const isAutoFlowQuestion = isFretQuestion || isChoiceQuestion;

  // The instrument is rendered right here in the card for every question
  // kind (App.jsx drops the pinned Stage instrument while a question is
  // active — see `earTrainingOwnsInstrument` there) instead of being pinned
  // far away at the bottom, disconnected from the prompt. For fret
  // questions it's also the answer input; for choice questions it's where
  // the revealed voicing/notes appear once answered. Rhythm is the one
  // exception — it's pure timing, no pitch/fretboard position involved at
  // all, so there's nothing meaningful to show; an empty neck would just
  // be wasted space.
  const showInlineInstrument = isAutoFlowQuestion && !!question && question.kind !== 'rhythm';
  // Chord Recognition names the actual chord (e.g. "Bb") above the neck,
  // positioned over its shape, styled like every other chord-name label
  // this app already draws there (Fretboard's roadmap-chord-label — see
  // Fretboard.jsx's own comment on quizChordLabel) — shown only once
  // answered, same timing as the revealed voicing itself.
  const quizChordLabel =
    isChordQuiz && answeredChoiceKey && question.chordText
      ? { text: question.chordText, fret: question.chordBaseFret ?? 0 }
      : null;
  const melodicReveal =
    instrument === 'piano' &&
    isChoiceQuestion &&
    !!answeredChoiceKey &&
    !question?.harmonic &&
    ['direction', 'interval', 'scaleid'].includes(question?.kind);
  const revealIndex = useSequentialReveal(question?.notesToPlay, melodicReveal);
  const pianoRevealKeys =
    revealIndex == null ? quizRevealPianoKeys : revealIndex < 0 ? [] : [{ midi: question.notesToPlay[revealIndex].midi }];
  const inlineInstrument = !showInlineInstrument ? null : instrument === 'piano' ? (
    <div className="ear-training-instrument">
      <PianoKeyboard
        notes={[]}
        quizKeys={quizPianoKeys}
        quizRevealKeys={pianoRevealKeys}
        quizFeedbackKey={
          feedback?.cell?.midi != null ? { midi: feedback.cell.midi, correct: feedback.correct } : null
        }
        onQuizKeyClick={handlePianoKeyClick}
      />
    </div>
  ) : (
    <div className="ear-training-instrument">
      <Fretboard
        position={null}
        quizCells={quizCells}
        quizRevealCells={quizRevealCells}
        quizFeedbackCell={feedback?.cell ? feedback : null}
        quizChordLabel={quizChordLabel}
        onQuizCellClick={handleFretClick}
      />
    </div>
  );

  if ((isTimed && isTimedOver) || isFinished) {
    return (
      <div className={isInline ? 'ear-training-modal ear-training-modal-inline' : 'ear-training-modal'} onClick={(e) => e.stopPropagation()}>
        <div className="ear-training-header">
          {!isInline && <h2 className="ear-training-title">{t('earTraining.title')}</h2>}
          {!isInline && (
            <Button variant="plain" className="ear-training-exit" onClick={onClose}>
              {t('earTraining.exit')}
            </Button>
          )}
        </div>
        <div className="ear-training-summary">
          <h3>{t(isFinished ? 'earTraining.summary.title' : 'earTraining.timedSummary.title')}</h3>
          <div className="ear-training-summary-stats">
            <span>
              {t('earTraining.timedSummary.correct')} <strong>{score.correct}</strong>
            </span>
            <span>
              {t('earTraining.timedSummary.attempts')} <strong>{score.total}</strong>
            </span>
            <span>
              {t('earTraining.timedSummary.accuracy')} <strong>{accuracyPct === null ? '—' : `${accuracyPct}%`}</strong>
            </span>
            <span>
              {t('earTraining.summary.bestStreak')} <strong>{sessionBestStreak}</strong>
            </span>
          </div>
          <Button variant="filled" icon={<PlayGlyph />} onClick={earTraining.start}>
            {t('vocal.again')}
          </Button>
        </div>
      </div>
    );
  }

  const content = (
    <div className={isInline ? 'ear-training-modal ear-training-modal-inline' : 'ear-training-modal'} onClick={(e) => e.stopPropagation()}>
        <div className="ear-training-header">
          {!isInline && <h2 className="ear-training-title">{t('earTraining.title')}</h2>}
          <div className="ear-training-header-actions">
            {/* Finish: end this session and see how it went. */}
            {score.total > 0 && !isInline && (
              <Button variant="gray" className="ear-training-finish" onClick={finish}>
                {t('earTraining.finish')}
              </Button>
            )}
            {!isInline && (
              <Button variant="plain" className="ear-training-exit" onClick={onClose}>
                {t('earTraining.exit')}
              </Button>
            )}
          </div>
        </div>

        <div className="ear-training-controls">
          {/* 4 modes — over the 3-option limit for a toggle, so this is a
              dropdown instead (same setModeKey state as before). */}
          <label className="ear-training-mode-field">
            {t('earTraining.modeLabel')}
            <Select value={modeKey} onChange={(e) => setModeKey(e.target.value)}>
              {modes.map((m) => (
                <option key={m.key} value={m.key}>
                  {t(m.labelKey)}
                </option>
              ))}
            </Select>
          </label>
          {/* Was a 3-button toggle — every other Practice difficulty filter
              (Drills' ExerciseDrawer included) is a dropdown, so this was the
              one inconsistent case. */}
          <label className="ear-training-mode-field">
            {t('earTraining.difficultyLabel')}
            <Select value={difficultyKey} onChange={(e) => setDifficultyKey(e.target.value)}>
              {difficulties.map((d) => (
                <option key={d.key} value={d.key}>
                  {t(`difficulty.${d.label}`)}
                </option>
              ))}
            </Select>
          </label>
          <span style={{ display: 'flex', alignItems: 'center' }}>
            <div className="mode-toggle" role="group" aria-label={t('earTraining.practiceModeLabel')}>
              {practiceModes.map((m) => (
                <button
                  key={m.key}
                  type="button"
                  className={practiceMode === m.key ? 'active' : ''}
                  onClick={() => setPracticeMode(m.key)}
                >
                  {t(m.labelKey)}
                </button>
              ))}
            </div>
            <InfoTooltip text={t('tip.practice.earPace')} />
          </span>
        </div>

        {/* What the selected mode is actually asking you to do — closed by
            default (a click-to-open disclosure, not clutter), but placed
            right under the mode picker so it's the first thing seen before
            diving into questions, not buried somewhere it could be missed.
            Per-mode content (theory + a couple of concrete examples),
            independent of the global ⓘ info-tooltips switch — this is core
            instructions for the exercise itself, not optional supplementary
            theory, so it stays available regardless of that setting. */}
        <details className="ear-training-explainer" key={modeKey}>
          <summary>{t('earTraining.explain.label')}</summary>
          <p dir="auto">{t(`earTraining.explain.${modeKey}`)}</p>
        </details>

        {question && (
          <>
            {/* Timed: the clock above the question, where the eye is — the
                time in the label colour (accent is for what you can tap),
                red in the last 10 s; Restart = a round icon key (v1.0.216). */}
            {isTimed && (
              <div className="ear-training-clock">
                <span className={'ear-training-clock-time' + (timerRunning && timeRemaining <= 10 ? ' is-low' : '')} role="timer" aria-label={t('earTraining.timeLeft') + ' ' + timeRemaining}>
                  <LineIcon name="stopwatch" size={18} strokeWidth={2} />
                  <span dir="ltr">{Math.floor(timeRemaining / 60)}:{String(timeRemaining % 60).padStart(2, '0')}</span>
                </span>
                {!timerRunning && score.total === 0 && <span className="ear-training-clock-wait">{t('earTraining.timerWaits')}</span>}
                {(timerRunning || score.total > 0) && (
                  <Button variant="gray" size="lg" iconOnly icon={<RestartGlyph />} className="ear-training-restart" onClick={restart} aria-label={t('earTraining.restart')} title={t('earTraining.restart')} />
                )}
              </div>
            )}

            <p className={'ear-training-prompt' + (feedback ? feedback.correct ? ' correct' : ' incorrect' : '')} dir="auto">
              {promptFor(t, question)}
            </p>

            {/* Names the actual answer in text once answered — previously
                the only confirmation was which choice button turned green,
                with no written "that was: X" anywhere despite the fretboard
                already revealing the notes. Triad questions also get their
                inversion here, its genuinely useful place (after the
                quality is known) rather than leaked in the prompt before
                anything is visible to correlate it against. */}
            {/* Always rendered for choice questions (empty until answered) so
                the instrument below never jumps when the answer appears. */}
            {isChoiceQuestion && !answeredChoiceKey && (
              <p className="ear-training-reveal is-pending" aria-hidden="true">
                {'\u00a0'}
              </p>
            )}
            {isChoiceQuestion && answeredChoiceKey && (
              <p className="ear-training-reveal" dir="auto">
                {t('earTraining.reveal', {
                  answer: choiceLabel(t, question, question.choices.find((c) => c.key === question.correctChoiceKey)),
                })}
                {question.kind === 'triad' && ` (${t(`earTraining.inversion.${question.inversionLabel}`)})`}
                {question.kind === 'interval' &&
                  ` (${t(question.descending ? 'earTraining.interval.descending' : 'earTraining.interval.ascending')} — ${t(
                    question.harmonic ? 'earTraining.interval.harmonic' : 'earTraining.interval.melodic'
                  )})`}
                {/* Names the actual note too — "That was: 3" alone doesn't
                    mean much; "3 (E — C Major)" ties the abstract degree
                    back to a real, nameable pitch. */}
                {question.kind === 'direction' && question.correctChoiceKey === 'same' && ` (${noteNameForMidi(question.notesToPlay[0].midi)})`}
                {question.kind === 'scaledegree' &&
                  ` (${noteNameForMidi(question.notesToPlay[0].midi)} — ${question.keyRootLetter} ${t(`quality.${question.keyMode}`)})`}
              </p>
            )}

            {inlineInstrument}

            <div className="ear-training-actions">
              {/* Not heard yet = the screen's one primary, "Play"; after
                  that a quiet "Play again" (v1.0.215). */}
              <Button variant={heard ? 'tinted' : 'filled'} icon={<PlayGlyph />} onClick={replay}>
                {heard ? t('earTraining.replay').replace(/^▶\s*/, '') : t('earTraining.play')}
              </Button>
              {question.kind === 'callresponse' && progress.length > 0 && (
                <span className="ear-training-progress-label">
                  {t('earTraining.progressLabel', { done: progress.length, total: question.targetMidiSequence.length })}
                </span>
              )}
              <div className="ear-training-trailing">
                {/* Fret/chord questions flow on their own (a tap on the neck
                    jumps ahead for fret questions). Pressing "Play again"
                    after answering pauses that and brings back a Next
                    button so you can re-listen/study as long as you want. */}
                {answered && ((isAutoFlowQuestion && autoAdvancePaused) || (!isTimed && !isAutoFlowQuestion)) && (
                  <Button variant="filled" className="ear-training-next" onClick={next}>
                    {t('earTraining.next')}
                  </Button>
                )}
                {!answered && (
                  <Button variant="plain" className="ear-training-skip" onClick={skip}>
                    {t('earTraining.skip')}
                  </Button>
                )}
              </div>
            </div>

            {/* Directly below Skip/Next, matching its right edge — a
                separate line, not sharing the actions row. */}

            {/* Answering by playing the note on a real guitar is a
                secondary path — tucked into a collapsed disclosure so it
                doesn't crowd out the neck (which is the primary way to
                answer) or push it down the page. */}
            {!isChoiceQuestion && (
              <details className="ear-training-mic-disclosure">
                <summary>{t('earTraining.mic.label')}</summary>
                <EarTrainingMicAnswer earTraining={earTraining} />
              </details>
            )}

            {isChoiceQuestion && (
              <div className="ear-training-choices">
                {question.choices.map((c) => {
                  const isAnswered = !!answeredChoiceKey;
                  const isCorrectChoice = c.key === question.correctChoiceKey;
                  const isPickedChoice = c.key === answeredChoiceKey;
                  const cls =
                    isAnswered && isCorrectChoice
                      ? 'correct'
                      : isAnswered && isPickedChoice
                        ? 'incorrect'
                        : '';
                  return (
                    <button
                      key={c.key}
                      type="button"
                      className={`ear-training-choice ${cls}`.trim()}
                      onClick={() => handleChoice(c.key)}
                      disabled={isAnswered && !isTimed}
                    >
                      {choiceLabel(t, question, c)}
                    </button>
                  );
                })}
              </div>
            )}
          </>
        )}
        {/* Six zeros before the first answer say nothing — the board shows
            once there is a score (this session or all-time), at the END so
            its appearing never moves the question / instrument (v1.0.217). */}
        {(score.total > 0 || lifetimeAccuracyPct !== null) && (
        <div className="ear-training-scoreboard">
          <span>
            {t('earTraining.correct')} <strong>{score.correct}</strong>
          </span>
          <span>
            {t('earTraining.incorrect')} <strong>{incorrectCount}</strong>
          </span>
          <span>
            {t('earTraining.streak')} <strong>{streak}</strong>
          </span>
          <span>
            {t('earTraining.accuracy')} <strong>{accuracyPct === null ? '—' : `${accuracyPct}%`}</strong>
          </span>
          <span>
            {t('earTraining.bestStreak')} <strong>{bestStreak}</strong>
          </span>
          {/* Everything above resets to 0 the moment a new session starts —
              this is the one tile that doesn't: accuracy on this mode,
              accumulated across every session ever, so there's an actual
              answer to "am I improving over time?". */}
          <span>
            {t('earTraining.lifetimeAccuracy')}
            <InfoTooltip text={t('tip.practice.earAllTime')} /> <strong>{lifetimeAccuracyPct === null ? '—' : `${lifetimeAccuracyPct}%`}</strong>
          </span>
        </div>
        )}
        {/* Inline: Finish sits with the score at the end (in the header its
            appearing after the first answer pushed everything down). */}
        {isInline && score.total > 0 && (
          <div className="ear-training-finish-row">
            <Button variant="gray" className="ear-training-finish" onClick={finish}>
              {t('earTraining.finish')}
            </Button>
          </div>
        )}
    </div>
  );

  if (isInline) return content;

  return (
    <div className="ear-training-backdrop" onClick={onClose}>
      {content}
    </div>
  );
}
