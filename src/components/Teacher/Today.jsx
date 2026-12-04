// "Today" — the guitar teacher's daily session (v1.0.329, learning
// redesign stage 1; mockup canvas https://claude.ai/artifact/AU4FJfznfcTNbT41sPFAbV):
// TodayCard = the plan on the teacher's screen (minutes, items, the
// teacher's line, ONE Start); TodaySession = the player, full screen, that
// runs the items one after another with the lesson player's own step views
// and ends with what the teacher heard and what comes tomorrow.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLanguage } from '../../i18n/LanguageContext';
import { useLeftHanded } from '../Fretboard/handedness';
import { LineIcon } from '../LineIcon/LineIcon';
import { Button, PlayGlyph, Segmented } from '../ui/controls';
import { StepView, stepCanNext, useFocusMode, useStepStage } from './LessonPlayer';
import { lessonById, skillById } from '../../teacher/curriculum/guitar';
import { finishLesson, reachStep, recordPass, useTeacher } from '../../teacher/teacherState';
import {
  TODAY_MINUTES,
  buildToday,
  doneToday,
  heardLines,
  itemDone,
  markTodayItem,
  setTodayMinutes,
  todayLine,
  todayMinutes,
  tomorrowItems,
} from '../../teacher/today';
import './Today.css';

export const KIND_LOOK = {
  warm: { color: '#FF9500', icon: 'hand' },
  review: { color: '#5856D6', icon: 'path' },
  new: { color: '#007AFF', icon: 'teacher' },
  practice: { color: '#34C759', icon: 'stopwatch' },
  song: { color: '#FF2D55', icon: 'note' },
};

function Tile({ kind, done }) {
  const look = KIND_LOOK[kind] ?? KIND_LOOK.new;
  return (
    <span className={'td-tile' + (done ? ' is-done' : '')} style={{ background: done ? undefined : look.color }} aria-hidden="true">
      <LineIcon name={done ? 'check' : look.icon} size={17} strokeWidth={2} />
    </span>
  );
}

// ---- the card on the teacher's screen ----------------------------------------

export function TodayCard({ state, tx, onStart }) {
  const { t } = useLanguage();
  const minutes = todayMinutes(state);
  const plan = useMemo(() => buildToday(state, { minutes }), [state, minutes]);
  const done = doneToday(state);
  if (!plan.items.length) return null;
  const left = plan.items.filter((x) => !itemDone(x, done));
  const allDone = left.length === 0;
  const line = todayLine(plan);
  const total = plan.items.reduce((n, x) => n + x.minutes, 0);
  return (
    <section className="td-card" aria-labelledby="td-card-title">
      <div className="td-card-head">
        <div>
          <span className="td-eyebrow">{t('today.eyebrow')}</span>
          <h2 id="td-card-title">{allDone ? t('today.allDone') : t('today.summary', { min: total, n: plan.items.length })}</h2>
        </div>
        <Segmented
          className="td-minutes"
          ariaLabel={t('today.length')}
          value={minutes}
          options={TODAY_MINUTES.map((m) => ({ value: m, label: String(m) }))}
          onChange={setTodayMinutes}
        />
      </div>
      <ol className="td-items">
        {plan.items.map((x) => {
          const isDone = itemDone(x, done);
          return (
            <li key={x.id} className={'td-item' + (isDone ? ' is-done' : '')}>
              <Tile kind={x.kind} done={isDone} />
              <span className="td-item-text">
                <span className="td-item-title">
                  {t('today.kind.' + x.kind)} · {tx(x.title)}
                </span>
                {x.sub && <span className="td-item-sub">{tx(x.sub)}</span>}
              </span>
              <span className="td-item-min">{t('today.min', { n: x.minutes })}</span>
            </li>
          );
        })}
      </ol>
      {line && !allDone && <p className="td-line">{tx(line)}</p>}
      <Button variant={allDone ? 'gray' : 'filled'} size="lg" className="td-start" icon={<PlayGlyph size={15} />} onClick={() => onStart(minutes)}>
        {allDone ? t('today.again') : done.length ? t('today.continue') : t('today.start')}
      </Button>
    </section>
  );
}

// ---- the player ------------------------------------------------------------------

export function TodaySession({ minutes, onClose, onStage, metro }) {
  const { t, lang } = useLanguage();
  const tx = useCallback((x) => (x ? (typeof x === 'string' ? x : x[lang] ?? x.en) : ''), [lang]);
  const [leftHanded] = useLeftHanded();
  const [state] = useTeacher();
  // The plan is fixed when the session starts; finished items of today are skipped.
  const [plan] = useState(() => buildToday(state, { minutes }));
  const [order] = useState(() => {
    const done = doneToday(state);
    const rest = plan.items.filter((x) => !itemDone(x, done));
    return rest.length ? rest : plan.items; // "again": the whole session
  });
  const [idx, setIdx] = useState(0);
  const [k, setK] = useState(0); // step inside the item
  const [ticks, setTicks] = useState({});
  const [picked, setPicked] = useState(null);
  const [results, setResults] = useState({});
  const [intro, setIntro] = useState(true);
  const [finished, setFinished] = useState(false);
  const started = useRef(Date.now());
  const autoRef = useRef(null);
  useFocusMode();

  const item = order[idx];
  const step = item?.steps[k];
  useStepStage(finished ? null : step, onStage, finished);
  useEffect(() => () => onStage?.(null), [onStage]);

  // A short "up next" card as each item begins (Fitness's transition).
  useEffect(() => {
    setIntro(true);
    const id = setTimeout(() => setIntro(false), 1400);
    return () => clearTimeout(id);
  }, [idx]);

  // The lesson part remembers where the student is.
  useEffect(() => {
    if (item?.lessonId) reachStep(item.lessonId, item.from + k);
    setTicks({});
    setPicked(null);
    clearTimeout(autoRef.current);
  }, [item, k]);
  useEffect(() => () => clearTimeout(autoRef.current), []);

  const finishItem = useCallback(
    (res) => {
      if (res) setResults((r) => ({ ...r, [item.id]: { ...r[item.id], ...res } }));
      if (!res?.skipped) markTodayItem(item.id);
      if (idx < order.length - 1) {
        setIdx(idx + 1);
        setK(0);
      } else setFinished(true);
    },
    [item, idx, order.length]
  );

  const next = useCallback(() => {
    clearTimeout(autoRef.current);
    // a checked step passes its skill (measured ones pass only by the mic), as in a lesson
    if (step.skill && step.kind !== 'tune' && step.kind !== 'play' && skillById(step.skill)) recordPass(step.skill);
    if (item.lessonId) {
      const lesson = lessonById(item.lessonId);
      if (item.from + k >= lesson.steps.length - 1) finishLesson(item.lessonId);
    }
    if (k < item.steps.length - 1) setK(k + 1);
    else finishItem(results[item.id] ?? { kind: item.kind });
  }, [step, item, k, finishItem, results]);

  // A measured step (the mic heard it) moves on by itself, a moment later.
  const onMeasured = useCallback(
    (r) => {
      setResults((all) => ({ ...all, [item.id]: { ...all[item.id], kind: item.kind, passed: true, ...(r.count != null ? { count: r.count } : {}) } }));
      clearTimeout(autoRef.current);
      autoRef.current = setTimeout(() => nextRef.current?.(), r.kind === 'changes' ? 2200 : 1200);
    },
    [item]
  );
  const nextRef = useRef(next);
  nextRef.current = next;

  const skip = () => {
    clearTimeout(autoRef.current);
    finishItem({ kind: item.kind, skipped: true });
  };

  if (finished)
    return <TodaySummary plan={{ ...plan, items: order }} results={results} minutes={minutes} started={started.current} tx={tx} onClose={onClose} />;

  const leftMin = order.slice(idx).reduce((n, x, j) => n + (j === 0 ? Math.max(1, Math.round(x.minutes * (1 - k / x.steps.length))) : x.minutes), 0);
  const look = KIND_LOOK[item.kind] ?? KIND_LOOK.new;
  const canNext = stepCanNext(step, ticks, picked);
  const last = idx === order.length - 1 && k === item.steps.length - 1;

  return (
    <div className="td-session" dir={lang === 'he' ? 'rtl' : 'ltr'}>
      <header className="td-head">
        <button type="button" className="td-close" onClick={onClose} aria-label={t('today.close')}>
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true">
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>
        <div className="td-progress-wrap">
          <div className="td-progress" role="progressbar" aria-valuemin={0} aria-valuemax={order.length} aria-valuenow={idx} aria-label={t('today.itemOf', { n: idx + 1, m: order.length })}>
            {order.map((x, j) => (
              <span key={x.id}>
                <span style={{ inlineSize: j < idx ? '100%' : j === idx ? `${(k / x.steps.length) * 100}%` : '0%' }} />
              </span>
            ))}
          </div>
          <div className="td-progress-meta">
            <span>{t('today.itemOf', { n: idx + 1, m: order.length })}</span>
            <span>{t('today.left', { n: leftMin })}</span>
          </div>
        </div>
      </header>

      <div className="td-title">
        <span className="td-kind" style={{ color: look.color }}>
          {t('today.kind.' + item.kind)}
          {item.steps.length > 1 ? ' · ' + t('today.stepOf', { n: k + 1, m: item.steps.length }) : ''}
        </span>
        <h1>{tx(item.title)}</h1>
      </div>

      {intro ? (
        <button type="button" className="td-intro" onClick={() => setIntro(false)}>
          <Tile kind={item.kind} />
          <span className="td-intro-text">
            <span className="td-intro-eyebrow">{idx === 0 ? t('today.first') : t('today.upNext')}</span>
            <span className="td-intro-title">{tx(item.title)}</span>
            <span className="td-intro-sub">{t('today.min', { n: item.minutes })}</span>
          </span>
        </button>
      ) : (
        <div className="tc-card tc-step td-step" key={item.id + ':' + k}>
          {step.title && <h2>{tx(step.title)}</h2>}
          <StepView
            step={step}
            tx={tx}
            leftHanded={leftHanded}
            ticks={ticks}
            setTicks={setTicks}
            picked={picked}
            setPicked={setPicked}
            metro={metro}
            onStage={onStage}
            onMeasured={(r) => (r.kind === 'tune' ? next() : onMeasured(r))}
          />
        </div>
      )}

      <div className="td-nav is-row">
        <Button variant="plain" size="lg" onClick={skip}>
          {t('today.skip')}
        </Button>
        <Button variant="filled" size="lg" className="td-next" disabled={!intro && !canNext} onClick={intro ? () => setIntro(false) : next}>
          {intro ? t('today.go') : last ? t('today.finish') : t('today.next')}
        </Button>
      </div>
    </div>
  );
}

// ---- the end ----------------------------------------------------------------------

function TodaySummary({ plan, results, minutes, started, tx, onClose }) {
  const { t, lang } = useLanguage();
  const elapsed = Math.max(1, Math.round((Date.now() - started) / 60000));
  const doneCount = plan.items.filter((x) => results[x.id] && !results[x.id].skipped).length;
  const heard = heardLines(plan, results);
  const tomorrow = useMemo(() => tomorrowItems(minutes), [minutes]);

  // Up to three numbers the teacher measured today.
  const tiles = [];
  for (const x of plan.items) {
    const r = results[x.id];
    if (!r || r.skipped) continue;
    if (x.pair && r.count != null)
      tiles.push({ big: String(r.count), label: t('today.tile.changes', { pair: x.pair.join('–') }), delta: x.best != null && r.count > x.best ? t('today.tile.more', { n: r.count - x.best }) : null });
    else if (x.kind === 'new') tiles.push({ big: String(x.steps.length), label: t('today.tile.steps'), delta: null });
    else if (r.passed && x.kind === 'review') tiles.push({ big: '✓', label: tx(x.title), delta: t('today.tile.clean') });
  }

  return (
    <div className="td-session td-summary" dir={lang === 'he' ? 'rtl' : 'ltr'}>
      <div className="td-sum-head">
        <svg viewBox="0 0 72 72" width="72" height="72" aria-hidden="true">
          <circle cx="36" cy="36" r="36" fill="#34C759" />
          <path d="M22 37l9 9 19-20" fill="none" stroke="#fff" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <h1>{t('today.sum.title')}</h1>
        <p>{t('today.sum.meta', { min: elapsed, n: doneCount, m: plan.items.length })}</p>
      </div>
      {tiles.length > 0 && (
        <div className="td-tiles" style={{ gridTemplateColumns: `repeat(${Math.min(3, tiles.length)}, minmax(0, 1fr))` }}>
          {tiles.slice(0, 3).map((x, i) => (
            <div key={i} className="td-tile-card">
              <span className="td-tile-big">{x.big}</span>
              <span className="td-tile-label">{x.label}</span>
              {x.delta && <span className="td-tile-delta">{x.delta}</span>}
            </div>
          ))}
        </div>
      )}
      <section className="td-sum-card">
        <h2>{t('today.sum.heard')}</h2>
        {heard.length ? heard.map((line, i) => <p key={i}>{tx(line)}</p>) : <p>{t('today.sum.plain')}</p>}
      </section>
      {tomorrow.length > 0 && (
        <section className="td-sum-card">
          <h2 className="td-sum-tomorrow">{t('today.sum.tomorrow')}</h2>
          <ul>
            {tomorrow.map((x) => (
              <li key={x.id}>
                {t('today.kind.' + x.kind)} · {tx(x.title)}
              </li>
            ))}
          </ul>
        </section>
      )}
      <div className="td-nav">
        <Button variant="filled" size="lg" className="td-next" onClick={onClose}>
          {t('today.done')}
        </Button>
      </div>
    </div>
  );
}
