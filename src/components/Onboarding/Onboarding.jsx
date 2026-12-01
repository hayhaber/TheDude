// First run, once per profile: name + language, instrument, level, goals,
// and (guitarists who already play) a short mic check of the chords they
// know. Ends on one clear next step. Answers: onboarding/onboardingState.js.
import { useEffect, useMemo, useState } from 'react';
import { useLanguage } from '../../i18n/LanguageContext';
import { AppLogo } from '../AppLogo/AppLogo';
import { activeProfile, renameProfile } from '../../profile/profileStorage';
import { CHECK_CHORDS, INSTRUMENTS, KNOW, LEVELS, MINUTES, STYLES, finishOnboarding, goalsFor, skipOnboarding } from '../../onboarding/onboardingState';
import { goalByKey } from '../../coach/goals';
import { getTeacher } from '../../teacher/teacherState';
import { nextLesson } from '../../teacher/mastery';
import { ChordStep } from '../Teacher/LessonPlayer';
import { useLeftHanded } from '../Fretboard/handedness';
import '../ModeToggle/ModeToggle.css';
import '../Teacher/Teacher.css';
import './Onboarding.css';
import { Select } from '../ui/Select';
import { AccountPanel, useLinked } from '../../cloud/AccountGate';

const ART = {
  guitar: '/home/guitar-lp2.webp',
  piano: '/home/piano-grand.webp',
  bass: '/home/bass-pb2.webp',
  vocal: '/home/vocal-mic4.webp',
};

export function Onboarding({ onDone }) {
  const { t, lang, setLang } = useLanguage();
  const dir = lang === 'he' ? 'rtl' : 'ltr';
  const [leftHanded] = useLeftHanded();
  const [name, setName] = useState(() => activeProfile()?.name ?? '');
  // Several instruments (v1.0.312): everything the student plays or sings,
  // a level for each, and the one to start with (`main`).
  const [a, setA] = useState({ instruments: [], levels: {}, main: null, goals: [], styles: [], minutes: 20, heard: [], know: [] });
  const [step, setStep] = useState('welcome');
  const [checking, setChecking] = useState(null); // chord being checked
  const [result, setResult] = useState(null); // after finish: {lesson}
  const set = (patch) => setA((x) => ({ ...x, ...patch }));
  // Registration is required (v1.0.309): the first run ends with the
  // account step, once the answers are in (or from "Already have an
  // account?" on the first screen). Linked -> on to the plan / questions.
  const linked = useLinked();
  useEffect(() => {
    if (step === 'account' && linked) setStep(result ? 'done' : 'instrument');
  }, [step, linked, result]);
  const tx = (x) => (x ? x[lang] ?? x.en : '');

  const many = a.instruments.length > 1;
  const main = a.instruments.includes(a.main) ? a.main : a.instruments[0] ?? null;
  const mainLevel = main ? a.levels[main] ?? null : null;
  // Guitar: a few chords -> show them to the mic; already plays songs -> say
  // what you play (no basic chord check); never played -> nothing to check.
  const withCheck = a.levels.guitar === 'few';
  const withKnow = a.levels.guitar === 'songs';
  const steps = useMemo(
    () => ['welcome', 'instrument', 'level', ...(many ? ['main'] : []), ...(withKnow ? ['know'] : []), 'goals', ...(withCheck ? ['check'] : [])],
    [withCheck, withKnow, many]
  );
  const at = steps.indexOf(step);

  const lv = (inst, key, part) => {
    const k = `onb.level.${inst}.${key}.${part}`;
    const v = t(k);
    return v === k ? t(`onb.level.guitar.${key}.${part}`) : v;
  };

  const finish = () => {
    if (name.trim() && name.trim() !== (activeProfile()?.name ?? '')) {
      const p = activeProfile();
      if (p) renameProfile(p.id, name);
    }
    const v = finishOnboarding({ ...a, main: undefined, instrument: main, level: mainLevel });
    if (v.instrument === 'guitar') {
      const lesson = nextLesson(getTeacher());
      // A player goes to the plan (it starts with measured placement tests);
      // a beginner to the first lesson.
      setResult({ lesson: v.level !== 'songs' && lesson?.steps ? lesson : null, plan: v.coachGoal ? goalByKey(v.coachGoal) : null });
    } else setResult({});
    setStep(linked ? 'done' : 'account');
  };

  const next = () => {
    if (at < steps.length - 1) setStep(steps.at(at + 1));
    else finish();
  };
  const back = () => at > 0 && setStep(steps.at(at - 1));
  const canNext =
    step === 'instrument' ? a.instruments.length > 0 : step === 'level' ? a.instruments.every((k) => a.levels[k]) : step === 'goals' ? a.goals.length > 0 : true;
  // Goals follow the instrument we start with and its level.
  const setLevel = (inst, level) =>
    setA((x) => ({ ...x, levels: { ...x.levels, [inst]: level }, goals: inst === main && x.levels[inst] !== level ? [] : x.goals, ...(inst === 'guitar' && x.levels.guitar !== level ? { heard: [], know: [] } : {}) }));
  const toggleInstrument = (k) =>
    setA((x) => {
      const on = x.instruments.includes(k);
      const levels = { ...x.levels };
      if (on) delete levels[k];
      return {
        ...x,
        instruments: on ? x.instruments.filter((i) => i !== k) : [...x.instruments, k],
        levels,
        goals: [],
        ...(k === 'guitar' && on ? { heard: [], know: [] } : {}),
      };
    });
  const instName = (k) => t(`onb.instrument.${k}`);
  const eyebrow = (k) => (many ? <span className="onb-eyebrow">{instName(k)}</span> : null);
  const lastStep = steps.at(-1) === step;

  const skip = () => {
    skipOnboarding();
    onDone({ action: 'home', card: 'guitar' });
  };

  let body = null;
  if (step === 'welcome') {
    body = (
      <>
        <div className="onb-logo">
          <AppLogo size={56} />
        </div>
        <h1>{t('onb.welcome.title')}</h1>
        <p className="onb-lead">{t('onb.welcome.text')}</p>
        <label className="onb-field">
          <span>{t('onb.welcome.name')}</span>
          <input type="text" dir="auto" value={name} maxLength={40} placeholder={t('onb.welcome.namePh')} onChange={(e) => setName(e.target.value)} />
        </label>
        <div className="onb-field">
          <span>{t('languageToggle.label')}</span>
          <div className="mode-toggle" role="group" dir="ltr">
            <button type="button" className={lang === 'he' ? 'active' : ''} onClick={() => setLang('he')}>
              עברית
            </button>
            <button type="button" className={lang === 'en' ? 'active' : ''} onClick={() => setLang('en')}>
              English
            </button>
          </div>
        </div>
        {!linked && (
          <button type="button" className="onb-signin" onClick={() => setStep('account')}>
            {t('gate.have')}
          </button>
        )}
      </>
    );
  } else if (step === 'instrument') {
    body = (
      <>
        <h1>{t('onb.instrument.title')}</h1>
        <p className="onb-lead">{t('onb.instrument.text')}</p>
        <div className="onb-tiles">
          {INSTRUMENTS.map((k) => (
            <button
              key={k}
              type="button"
              className={'onb-tile' + (a.instruments.includes(k) ? ' is-on' : '')}
              aria-pressed={a.instruments.includes(k)}
              onClick={() => toggleInstrument(k)}
            >
              <span className="onb-tile-check" aria-hidden="true">
                <svg viewBox="0 0 24 24" width="14" height="14">
                  <path d="M5 12.5l4.2 4.2L19 7" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </span>
              <span className={'onb-tile-art is-' + k}>
                <img src={ART[k]} alt="" draggable="false" />
              </span>
              <span className="onb-tile-name">{t(`onb.instrument.${k}`)}</span>
            </button>
          ))}
        </div>
      </>
    );
  } else if (step === 'level') {
    body = (
      <>
        <h1>{t('onb.level.title')}</h1>
        <p className="onb-lead">{t(many ? 'onb.level.textMany' : 'onb.level.text')}</p>
        {many ? (
          // One inset list per instrument, a checkmark on the chosen level
          // (iOS Settings' single-choice list).
          a.instruments.map((inst) => (
            <section key={inst} className="onb-lgroup" aria-label={instName(inst)}>
              <h2 className="onb-lgroup-head">{instName(inst)}</h2>
              <div className="onb-lgroup-list" role="radiogroup" aria-label={instName(inst)}>
                {LEVELS.map((k) => {
                  const on = a.levels[inst] === k;
                  return (
                    <button key={k} type="button" role="radio" aria-checked={on} className={'onb-lrow' + (on ? ' is-on' : '')} onClick={() => setLevel(inst, k)}>
                      <span>{lv(inst, k, 'title')}</span>
                      <svg className="onb-lrow-check" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
                        <path d="M5 12.5l4.2 4.2L19 7" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    </button>
                  );
                })}
              </div>
            </section>
          ))
        ) : (
          <div className="onb-rows">
            {LEVELS.map((k) => (
              <button key={k} type="button" className={'onb-row' + (mainLevel === k ? ' is-on' : '')} aria-pressed={mainLevel === k} onClick={() => setLevel(main, k)}>
                <strong>{lv(main, k, 'title')}</strong>
                <span>{lv(main, k, 'sub')}</span>
              </button>
            ))}
          </div>
        )}
      </>
    );
  } else if (step === 'main') {
    body = (
      <>
        <h1>{t('onb.main.title')}</h1>
        <p className="onb-lead">{t('onb.main.text')}</p>
        <div className="onb-lgroup-list" role="radiogroup" aria-label={t('onb.main.title')}>
          {a.instruments.map((k) => {
            const on = main === k;
            return (
              <button key={k} type="button" role="radio" aria-checked={on} className={'onb-lrow is-main' + (on ? ' is-on' : '')} onClick={() => setA((x) => ({ ...x, main: k, goals: x.main === k ? x.goals : [] }))}>
                <span className={'onb-main-art is-' + k}>
                  <img src={ART[k]} alt="" draggable="false" />
                </span>
                <span className="onb-main-text">
                  <strong>{instName(k)}</strong>
                  <span>{lv(k, a.levels[k], 'title')}</span>
                </span>
                <svg className="onb-lrow-check" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
                  <path d="M5 12.5l4.2 4.2L19 7" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
            );
          })}
        </div>
      </>
    );
  } else if (step === 'know') {
    const toggleKnow = (k) => set({ know: a.know.includes(k) ? a.know.filter((x) => x !== k) : [...a.know, k] });
    body = (
      <>
        {eyebrow('guitar')}
        <h1>{t('onb.know.title')}</h1>
        <p className="onb-lead">{t('onb.know.text')}</p>
        <div className="onb-chips">
          {KNOW.map((k) => (
            <button key={k} type="button" className={'onb-chip' + (a.know.includes(k) ? ' is-on' : '')} aria-pressed={a.know.includes(k)} onClick={() => toggleKnow(k)}>
              {t(`onb.know.${k}`)}
            </button>
          ))}
        </div>
      </>
    );
  } else if (step === 'goals') {
    const list = goalsFor(main, mainLevel);
    const toggle = (g) => set({ goals: a.goals.includes(g) ? a.goals.filter((x) => x !== g) : [...a.goals, g] });
    const toggleStyle = (x) => set({ styles: a.styles.includes(x) ? a.styles.filter((y) => y !== x) : [...a.styles, x] });
    body = (
      <>
        {eyebrow(main)}
        <h1>{t('onb.goals.title')}</h1>
        <p className="onb-lead">{t('onb.goals.text')}</p>
        <div className="onb-chips">
          {list.map((g) => (
            <button key={g} type="button" className={'onb-chip' + (a.goals.includes(g) ? ' is-on' : '')} aria-pressed={a.goals.includes(g)} onClick={() => toggle(g)}>
              {t(`onb.goal.${g}`)}
            </button>
          ))}
        </div>
        {/* Styles: as many as they like (2026-11-06; was one select). */}
        <p className="onb-sublabel">{t('onb.goals.style')}</p>
        <div className="onb-chips">
          {STYLES.map((x) => (
            <button key={x} type="button" className={'onb-chip' + (a.styles.includes(x) ? ' is-on' : '')} aria-pressed={a.styles.includes(x)} onClick={() => toggleStyle(x)}>
              {t(`teacher.style.${x}`)}
            </button>
          ))}
        </div>
        <div className="onb-pair">
          <label className="onb-field">
            <span>{t('onb.goals.minutes')}</span>
            <Select value={a.minutes} onChange={(e) => set({ minutes: Number(e.target.value) })}>
              {MINUTES.map((m) => (
                <option key={m} value={m}>
                  {t('teacher.min', { n: m })}
                </option>
              ))}
            </Select>
          </label>
        </div>
      </>
    );
  } else if (step === 'check') {
    body = (
      <>
        {eyebrow('guitar')}
        <h1>{t('onb.check.title')}</h1>
        <p className="onb-lead">{t('onb.check.text')}</p>
        <div className="onb-chips" dir="ltr">
          {CHECK_CHORDS.map((c) => (
            <button
              key={c}
              type="button"
              className={'onb-chip is-chord' + (checking === c ? ' is-on' : '') + (a.heard.includes(c) ? ' is-heard' : '')}
              aria-pressed={checking === c}
              onClick={() => setChecking(c)}
            >
              {a.heard.includes(c) ? '✓ ' : ''}
              {c}
            </button>
          ))}
        </div>
        {checking ? (
          <div className="onb-check tc-card">
            <ChordStep
              key={checking}
              step={{ chord: checking, text: { en: t('onb.check.play', { chord: checking }), he: t('onb.check.play', { chord: '⁦' + checking + '⁩' }) } }}
              tx={tx}
              leftHanded={leftHanded}
              passed={a.heard.includes(checking)}
              onPass={() => setA((x) => (x.heard.includes(checking) ? x : { ...x, heard: [...x.heard, checking] }))}
            />
          </div>
        ) : (
          <p className="onb-hint">{t('onb.check.pick')}</p>
        )}
        {a.heard.length > 0 && <p className="onb-heard">{t('onb.check.heard', { n: a.heard.length })}</p>}
      </>
    );
  } else if (step === 'account') {
    body = <AccountPanel kind={result ? 'new' : 'signin'} />;
  } else if (step === 'done') {
    const isGuitar = main === 'guitar';
    const lesson = result?.lesson;
    body = (
      <>
        <div className="onb-done-mark" aria-hidden="true">
          ✓
        </div>
        <h1>{t('onb.done.title', { name: name.trim() || t('profile.defaultName') })}</h1>
        {isGuitar && lesson ? (
          <div className="onb-next">
            <span className="onb-eyebrow">{t('onb.done.first')}</span>
            <strong>{tx(lesson.title)}</strong>
            {lesson.minutes ? <span className="onb-muted">{t('teacher.next.min', { n: lesson.minutes })}</span> : null}
          </div>
        ) : isGuitar ? (
          <>
            {result?.plan && (
              <div className="onb-next">
                <span className="onb-eyebrow">{t('onb.done.yourPlan')}</span>
                <strong>{tx(result.plan.title)}</strong>
              </div>
            )}
            <p className="onb-lead">{t('onb.done.plan')}</p>
          </>
        ) : (
          <p className="onb-lead">{t(`onb.done.${main}`)}</p>
        )}
      </>
    );
  }

  const isGuitar = main === 'guitar';
  const startAction = step === 'done' ? (isGuitar ? (result?.lesson ? 'lesson' : 'coach') : 'home') : null;
  const card = main === 'guitar' ? (mainLevel === 'songs' ? 'guitar' : 'teacher') : main;

  return (
    <div className="onb" dir={dir}>
      <div className="onb-card">
        {step !== 'done' && step !== 'account' && (
          <div className="onb-top">
            <div className="onb-dots" aria-hidden="true">
              {steps.map((s, i) => (
                <span key={s} className={i <= at ? 'is-on' : ''} />
              ))}
            </div>
            <button type="button" className="onb-skip" onClick={skip}>
              {t('onb.skip')}
            </button>
          </div>
        )}
        <div className="onb-body" key={step}>
          {body}
        </div>
        <div className="onb-actions">
          {step === 'account' ? (
            result ? null : (
              <button type="button" className="onb-btn is-quiet" onClick={() => setStep('welcome')}>
                {t('onb.back')}
              </button>
            )
          ) : step === 'done' ? (
            <>
              <button type="button" className="onb-btn is-quiet" onClick={() => onDone({ action: 'home', card })}>
                {t('onb.home')}
              </button>
              <button type="button" className="onb-btn is-primary" onClick={() => onDone({ action: startAction, card })}>
                {t('onb.start')}
              </button>
            </>
          ) : (
            <>
              {at > 0 ? (
                <button type="button" className="onb-btn is-quiet" onClick={back}>
                  {t('onb.back')}
                </button>
              ) : (
                <span />
              )}
              <button type="button" className="onb-btn is-primary" disabled={!canNext} onClick={next}>
                {lastStep ? t('onb.finish') : t('onb.next')}
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
