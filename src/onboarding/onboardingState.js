// First run (per profile): who you are, what you play, where you are, what
// you want — and, for guitarists who already play, a short mic check. The
// answers feed the Teacher and the Coach so neither asks again.
//
// Personal key 'dudestar-p-onboarding' (synced with the account):
// { done, at, skipped?, instrument, level: 'new'|'few'|'songs', goals: [],
//   style, minutes, heard: [chord…],
//   instruments: [...], levels: {guitar: 'few', vocal: 'new', …} }
// Several instruments (v1.0.312): `instruments` = everything the student
// plays or sings, `levels` = the level on each; `instrument` / `level` = the
// one picked to start with (older readers keep working).

import { saveIntake, recordPass, updateTeacher, pianoTeacherStore } from '../teacher/teacherState';
import { saveLevel as saveVocalLevel } from '../music/vocal/vocalProgress';
import { activeGoal, loadCoach } from '../coach/engine';
import { chooseGoal, setIntake } from '../coach/useCoach';

export const ONBOARDING_KEY = 'dudestar-p-onboarding';

export const INSTRUMENTS = ['guitar', 'piano', 'bass', 'vocal'];
export const LEVELS = ['new', 'few', 'songs'];
export const GOALS = {
  guitar: ['songs', 'accompany', 'solo', 'write', 'theory', 'band'],
  piano: ['songs', 'accompany', 'read', 'write', 'theory'],
  bass: ['songs', 'band', 'theory', 'write'],
  vocal: ['songs', 'range', 'ear', 'write'],
};
/** A guitarist who already plays songs gets goals about getting better, not basics. */
export const GOALS_PLAYER = ['barre', 'solo', 'blues', 'rhythm', 'speed', 'bends', 'ear', 'write'];
/** "What do you already play?" (guitar, plays songs) — said, not measured. */
export const KNOW = ['open', 'strum', 'barre', 'penta', 'solo', 'tab'];
export const goalsFor = (instrument, level) => (instrument === 'guitar' && level === 'songs' ? GOALS_PLAYER : GOALS[instrument] ?? GOALS.guitar);
export const STYLES = ['pop', 'rock', 'blues', 'country', 'israeli', 'folk', 'jazz', 'metal'];
export const MINUTES = [10, 15, 20, 25, 30, 45, 60];
/** Open chords a guitarist can show in the check (teacher skills chord-<X>). */
export const CHECK_CHORDS = ['D', 'A', 'E', 'Em', 'Am', 'G', 'C'];

export function loadOnboarding() {
  try {
    const v = JSON.parse(localStorage.getItem(ONBOARDING_KEY));
    return v && typeof v === 'object' ? v : null;
  } catch {
    return null;
  }
}

function save(v) {
  try {
    localStorage.setItem(ONBOARDING_KEY, JSON.stringify(v));
  } catch {
    /* storage unavailable */
  }
}

/** The level said for one instrument (null when it wasn't picked). */
export function levelOf(ob, inst) {
  if (!ob) return null;
  if (ob.levels && inst in ob.levels) return ob.levels[inst];
  return ob.instrument === inst ? ob.level ?? null : null;
}

export const needsOnboarding = () => !loadOnboarding()?.done;

export function skipOnboarding() {
  save({ ...(loadOnboarding() ?? {}), done: true, skipped: true, at: Date.now() });
}

export function restartOnboarding() {
  try {
    localStorage.removeItem(ONBOARDING_KEY);
  } catch {
    /* ignore */
  }
}

/** The home card the app opens on for this profile. */
export function homeCardFor(ob) {
  if (!ob?.done || ob.skipped) return 'guitar';
  // The Teacher card is gone (flow review 2026-11-06): it was the same door
  // as Guitar -> Learn; beginners land on Guitar, with the Next lesson pill.
  if (ob.instrument === 'guitar') return 'guitar';
  return ob.instrument ?? 'guitar';
}

const EXPERIENCE = { new: 'none', few: 'little', songs: 'some' };
const COACH_LEVEL = { new: 'new', few: 'beginner', songs: 'intermediate' };
const COACH_STYLE = { pop: 'pop', rock: 'rock', blues: 'blues', country: 'country', metal: 'metal', israeli: 'acoustic', folk: 'acoustic', jazz: 'blues' };
const TEACHER_GOALS = ['songs', 'accompany', 'solo', 'theory', 'band'];

/** Every style the student picked (several allowed since 2026-11-06; old
 *  answers carry `style` alone). */
export function stylesOf(x) {
  if (Array.isArray(x?.styles) && x.styles.length) return x.styles;
  return x?.style ? [x.style] : [];
}
/** The teacher's styles in the goal planner's terms (deduplicated). */
export const coachStyles = (styles) => [...new Set(styles.map((s) => COACH_STYLE[s] ?? 'rock'))];

// The teacher's "about you" answers in the goal planner's terms, so the Goal
// tab never asks them again (flow review 2026-11-06: one teacher).
const LEVEL_OF_EXPERIENCE = { none: 'new', little: 'beginner', some: 'intermediate', lot: 'advanced' };
export function coachIntakeFromTeacher(intake) {
  if (!intake) return null;
  return {
    minutesPerDay: intake.minutes ?? 20,
    daysPerWeek: 5,
    level: LEVEL_OF_EXPERIENCE[intake.experience] ?? 'beginner',
    style: COACH_STYLE[stylesOf(intake)[0]] ?? 'rock',
    styles: coachStyles(stylesOf(intake)),
  };
}

const PLAYER_GOAL = { barre: 'barre', solo: 'pentatonic', blues: 'blues', rhythm: 'timing', speed: 'speed', bends: 'bending', ear: 'ear' };

/** The coach goal that fits the answers (null for a complete beginner). */
export function coachGoalFor({ level, goals = [], heard = [], know = [] }) {
  if (level === 'new') return null;
  if (level === 'songs') {
    const pick = GOALS_PLAYER.find((g) => goals.includes(g) && PLAYER_GOAL[g]);
    if (pick) return { key: PLAYER_GOAL[pick] };
    return { key: know.includes('barre') ? 'pentatonic' : 'barre' };
  }
  if (goals.includes('solo')) return { key: 'pentatonic' };
  if (goals.includes('band')) return { key: 'timing' };
  if (goals.includes('theory') && !goals.includes('songs') && !goals.includes('accompany')) return { key: 'ear' };
  const gcd = ['G', 'C', 'D'].every((c) => heard.includes(c));
  return { key: 'changes', params: { chordSet: gcd ? 'pop' : 'ADE' } };
}

/** Saves the answers and hands them to the Teacher and the Coach. */
export function finishOnboarding(answers) {
  const v = { ...answers, done: true, at: Date.now() };
  save(v);
  const levels = v.levels ?? { [v.instrument]: v.level };
  // Each instrument's level goes to where that instrument starts, so its own
  // teacher / library never asks again.
  if (levels.piano && !pianoTeacherStore.getTeacher().intake) pianoTeacherStore.saveIntake({ experience: EXPERIENCE[levels.piano] ?? 'none' });
  if (levels.vocal) saveVocalLevel(levels.vocal === 'songs' ? 2 : 1);
  const gl = levels.guitar;
  if (!gl) return v;
  const g = { ...v, level: gl };
  saveIntake({
    experience: EXPERIENCE[gl] ?? 'none',
    can: [...(v.heard ?? []), ...(gl === 'songs' ? v.know ?? [] : [])],
    goals: (v.goals ?? []).filter((g) => TEACHER_GOALS.includes(g)),
    style: stylesOf(v)[0] ?? 'pop',
    styles: stylesOf(v),
    minutes: v.minutes,
    songs: '',
  });
  for (const c of v.heard ?? []) recordPass(`chord-${c}`);
  // A lesson left open from before must not jump ahead of the new answers.
  updateTeacher((st) => ({ ...st, current: null }));
  setIntake({ minutesPerDay: v.minutes, daysPerWeek: 5, level: COACH_LEVEL[gl] ?? 'beginner', style: COACH_STYLE[stylesOf(v)[0]] ?? 'rock', styles: coachStyles(stylesOf(v)) });
  const goal = coachGoalFor(g);
  // The plan follows the latest answers (a re-run with another goal switches it).
  const cur = activeGoal(loadCoach());
  if (goal && (!cur || cur.goalKey !== goal.key)) chooseGoal(goal.key, goal.params ?? {});
  return { ...v, coachGoal: goal?.key ?? null };
}
