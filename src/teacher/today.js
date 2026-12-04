// "Today" (v1.0.329, learning redesign stage 1; review doc
// https://claude.ai/artifact/2DJ6t21vn5iNUpRYYkCYBJ, mockup canvas
// https://claude.ai/artifact/AU4FJfznfcTNbT41sPFAbV): the guitar teacher
// builds ONE daily session from what the student is on — the way a teacher
// hands out a practice routine with minutes per item (JustinGuitar's module
// routines): warm-up · a spaced review · the next part of the current lesson
// · the open homework (measured) · a song chart. Pure: state + perf log in,
// a plan out. Each item is a list of ordinary lesson steps, so the session
// player draws them with the lesson player's own step views.
import { localDay } from '../coach/perfLog';
import { LESSONS, SKILLS, lessonById, shapeName } from './curriculum/guitar';
import { homeworkStatus, nextLesson, openHomework, skillStatus } from './mastery';
import { getTeacher, updateTeacher } from './teacherState';

const L = (en, he) => ({ en, he });
const iso = (s) => '⁦' + s + '⁩';

export const TODAY_MINUTES = [10, 20, 30];

/** The session length: the one picked on the card, else the intake's (nearest). */
export function todayMinutes(state) {
  if (TODAY_MINUTES.includes(state.todayMinutes)) return state.todayMinutes;
  const m = state.intake?.minutes ?? 20;
  return TODAY_MINUTES.reduce((a, b) => (Math.abs(b - m) < Math.abs(a - m) ? b : a), 20);
}

export const setTodayMinutes = (m) => updateTeacher((s) => ({ ...s, todayMinutes: m }));

/** Items finished today (by id). */
export function doneToday(state, day = localDay()) {
  return state.today?.day === day ? state.today.done ?? [] : [];
}
/** Whether a plan item is finished today (any part of the lesson counts for "new"). */
export const itemDone = (item, done) => done.includes(item.id) || (item.kind === 'new' && done.some((d) => d.startsWith('new-')));

export const markTodayItem = (id, day = localDay()) =>
  updateTeacher((s) => {
    const cur = s.today?.day === day ? s.today : { day, done: [] };
    if (cur.done.includes(id)) return s;
    return { ...s, today: { ...cur, done: [...cur.done, id] } };
  });

const dayNum = (d) => Math.round(Date.parse(d + 'T12:00:00') / 864e5);

// The warm-up = the spider walk, as written in "Notes on the neck".
function warmStep() {
  for (const l of LESSONS) for (const st of l.steps ?? []) if (st.kind === 'play' && st.arp === 'spider-1') return st;
  return null;
}

// A chord already mastered comes back after 3, 7, then 21 days (spaced
// review), so it isn't forgotten; the most overdue one first.
function reviewChord(state, day) {
  const today = dayNum(day);
  let best = null;
  for (const s of SKILLS) {
    if (s.check?.kind !== 'chord' || !s.check.chord) continue;
    const days = state.passes?.[s.id] ?? [];
    if (days.length < 2 || skillStatus(s, state).status !== 'mastered') continue;
    const last = Math.max(...days.map(dayNum));
    const gap = days.length >= 4 ? 21 : days.length === 3 ? 7 : 3;
    const over = today - last - gap;
    if (over >= 0 && (!best || over > best.over)) best = { skill: s, over };
  }
  return best?.skill ?? null;
}

// The song = the newest chord chart of a finished lesson.
function songStep(state) {
  let pick = null;
  for (const l of LESSONS) {
    if (!state.lessons?.[l.id]?.done) continue;
    for (const st of l.steps ?? []) if (st.chart?.bars?.length >= 4) pick = { step: st, lesson: l };
  }
  return pick;
}

const minutesOf = (lesson) => (lesson.minutes ?? lesson.steps.length * 2.5) / lesson.steps.length;

/**
 * The plan for one day. Returns { minutes, items, lessonPart, waiting }:
 * items = [{ id, kind: warm|review|new|practice|song, title, sub, minutes,
 * steps, lessonId?, from? }] in the order they are played.
 */
export function buildToday(state, { minutes = todayMinutes(state), day = localDay() } = {}) {
  const items = [];
  if (!state.intake) return { minutes, items };
  const started = Object.keys(state.lessons ?? {}).some((id) => id !== 'g0-basics');
  const big = minutes >= 20;

  const warm = started ? warmStep() : null;
  if (warm)
    items.push({
      id: 'warm',
      kind: 'warm',
      title: L('The spider', 'הליכת העכביש'),
      minutes: 2,
      steps: [{ ...warm, title: L('Fingers 1-2-3-4 and back', `אצבעות ${iso('1-2-3-4')} ובחזרה`), text: L('Slow and even, every note clean. It wakes the fingers up.', 'לאט ובאופן אחיד, כל צליל נקי. זה מעיר את האצבעות.') }],
    });

  const review = big ? reviewChord(state, day) : null;
  if (review) {
    const name = shapeName(review.check.chord);
    items.push({
      id: 'review',
      kind: 'review',
      title: L(name, iso(name)),
      sub: L('so it stays in the fingers', 'כדי שיישאר באצבעות'),
      minutes: 2,
      steps: [{ kind: 'chord', chord: review.check.chord, title: L(`Play ${name}`, `נגן ${iso(name)}`), text: L('Set the shape from memory, strum, and let every string ring. The teacher listens.', 'שים את הצורה מהזיכרון, פרוט, ותן לכל מיתר לצלצל. המורה מקשיב.') }],
    });
  }

  // Open homework of finished lessons: the measured ones (one-minute
  // changes, played lines), the spider only when the warm-up isn't it.
  const hw = openHomework(state)
    .map(({ item, lesson }) => ({ item, lesson, st: homeworkStatus(item, state) }))
    .filter(({ item }) => (item.kind === 'changes' && item.pair) || (item.kind === 'play' && item.arp && !(warm && item.arp === 'spider-1')));
  const practice = hw.slice(0, big ? 2 : 1).map(({ item, st }, k) => {
    if (item.kind === 'changes') {
      const [a, b] = item.pair;
      return {
        id: 'hw-' + item.id,
        kind: 'practice',
        title: L(`One-minute changes ${a}–${b}`, `דקת החלפות ${iso(a + '–' + b)}`),
        sub: st.best != null ? L(`best ${st.best} · target ${item.min}`, `שיא ${st.best} · יעד ${item.min}`) : L(`target ${item.min} a minute`, `יעד ${item.min} בדקה`),
        minutes: 2,
        pair: item.pair,
        target: item.min,
        best: st.best,
        steps: [{ kind: 'changes', pair: item.pair, title: L(`${a} ⇄ ${b}`, `${iso(a)} ⇄ ${iso(b)}`), text: item.text }],
        order: k,
      };
    }
    return {
      id: 'hw-' + item.id,
      kind: 'practice',
      title: item.text,
      minutes: 2,
      steps: [{ kind: 'play', arp: item.arp, skill: item.skill, labels: 'finger', title: item.text, text: null }],
    };
  });

  // A task the teacher set that the mic can't measure (strumming at 60,
  // building a chord string by string…): one a day, from the newest lesson,
  // as a checklist with its metronome — so no homework is forgotten.
  const selfHw = openHomework(state)
    .filter(({ item }) => item.kind === 'self' && item.text)
    .reverse();
  if (selfHw.length && (big || !practice.length)) {
    const dayNo = dayNum(day);
    const { item } = selfHw[dayNo % selfHw.length];
    const bpm = Number(/(?:\bat|ב־|ב-)\s*\u2066?(\d{2,3})\b/.exec(item.text.en + ' ' + item.text.he)?.[1]) || null;
    practice.push({
      id: 'hw-' + item.id,
      kind: 'practice',
      title: L('From the teacher', 'משימה מהמורה'),
      sub: L(item.text.en.length > 60 ? item.text.en.slice(0, 57) + '…' : item.text.en, item.text.he.length > 60 ? item.text.he.slice(0, 57) + '…' : item.text.he),
      minutes: 3,
      steps: [
        {
          kind: 'checklist',
          title: L('Your task', 'המשימה שלך'),
          text: item.text,
          ...(bpm && bpm >= 40 && bpm <= 200 ? { metronome: bpm } : {}),
          items: [L('Done — as written above', 'בוצע — כמו שכתוב למעלה')],
        },
      ],
    });
  }

  const song = big ? songStep(state) : null;

  // The new part: the lesson in progress or the next one, from where it
  // stopped, as many steps as the minutes left allow (1..5). It waits while
  // two or more measured homework items are still open — a teacher has you
  // consolidate first — unless the lesson is already under way.
  const lesson = nextLesson(state);
  const saved = lesson && state.lessons?.[lesson.id];
  const inProgress = !!saved && !saved.done && (saved.at ?? 0) > 0;
  const used = items.reduce((n, x) => n + x.minutes, 0) + practice.reduce((n, x) => n + x.minutes, 0) + (song ? 5 : 0);
  const room = Math.max(3, minutes - used);
  const waiting = !!lesson?.steps && !inProgress && hw.length >= 2 && minutes < 30;
  let lessonPart = null;
  if (lesson?.steps && !waiting) {
    const from = inProgress ? Math.min(saved.at, lesson.steps.length - 1) : 0;
    const per = minutesOf(lesson);
    const count = Math.max(1, Math.min(5, Math.floor(room / per), lesson.steps.length - from));
    lessonPart = {
      id: 'new-' + lesson.id + '-' + from,
      kind: 'new',
      title: lesson.title,
      sub:
        count >= lesson.steps.length
          ? L(`${count} steps`, `${count} שלבים`)
          : L(`steps ${from + 1}–${from + count} of ${lesson.steps.length}`, `שלבים ${from + 1}–${from + count} מתוך ${lesson.steps.length}`),
      minutes: Math.max(2, Math.round(count * per)),
      lessonId: lesson.id,
      from,
      steps: lesson.steps.slice(from, from + count),
    };
    items.push(lessonPart);
  }
  items.push(...practice);
  if (song)
    items.push({
      id: 'song',
      kind: 'song',
      title: L(song.step.chart.bars.slice(0, 4).map(shapeName).join(' '), iso(song.step.chart.bars.slice(0, 4).map(shapeName).join(' '))),
      sub: L('from “' + song.lesson.title.en + '”', 'מתוך "' + song.lesson.title.he + '"'),
      minutes: 5,
      steps: [song.step],
    });
  return { minutes, items, lessonPart, waiting, lesson };
}

/** The teacher's one line above Start. */
export function todayLine(plan) {
  const ch = plan.items.find((x) => x.pair);
  const pairName = ch ? ch.pair.join('–') : '';
  const lessonTitle = plan.lessonPart ? lessonById(plan.lessonPart.lessonId)?.title : null;
  if (plan.waiting && ch)
    return L(
      `First the homework: ${pairName} at ${ch.target} a minute. The next lesson waits until it's there.`,
      `קודם שיעורי הבית: ${iso(pairName)} ב־${ch.target} בדקה. השיעור הבא מחכה עד שזה יגיע.`
    );
  if (ch && ch.best != null && lessonTitle)
    return L(
      `Your best ${pairName} so far: ${ch.best} a minute (target ${ch.target}). Today we also go on with “${lessonTitle.en}”.`,
      `השיא שלך ב־${iso(pairName)}: ${ch.best} בדקה (היעד ${ch.target}). היום ממשיכים גם ב"${lessonTitle.he}".`
    );
  if (ch && ch.best != null)
    return L(`Your best ${pairName} so far: ${ch.best} a minute. Target ${ch.target}.`, `השיא שלך ב־${iso(pairName)}: ${ch.best} בדקה. היעד ${ch.target}.`);
  if (plan.lessonPart && plan.lessonPart.from > 0 && lessonTitle)
    return L(`We go on with “${lessonTitle.en}” from where you stopped.`, `ממשיכים ב"${lessonTitle.he}" מאיפה שעצרת.`);
  if (lessonTitle) return L(`Today something new: “${lessonTitle.en}”.`, `היום משהו חדש: "${lessonTitle.he}".`);
  return null;
}

/**
 * The teacher's words after a session, from what was measured:
 * results = { [itemId]: { kind, count?, passed?, skipped? } }.
 */
export function heardLines(plan, results) {
  const out = [];
  for (const item of plan.items) {
    const r = results[item.id];
    if (!r) continue;
    if (r.skipped) {
      out.push(L(`We skipped “${item.title.en}” — it comes back tomorrow.`, `דילגנו על "${item.title.he}" — זה יחזור מחר.`));
      continue;
    }
    if (item.pair && r.count != null) {
      const name = item.pair.join('–');
      if (item.best != null && r.count > item.best)
        out.push(L(`${name}: ${r.count} a minute — ${r.count - item.best} more than your best.`, `${iso(name)}: ${r.count} בדקה — ${r.count - item.best} יותר מהשיא שלך.`));
      else if (r.count >= item.target) out.push(L(`${name}: ${r.count} — the target is reached. Once more on another day and it's mastered.`, `${iso(name)}: ${r.count} — הגעת ליעד. עוד פעם ביום אחר והוא נשלט.`));
      else out.push(L(`${name}: ${r.count} a minute. ${item.target - r.count} to the target — slow, clean changes bring it.`, `${iso(name)}: ${r.count} בדקה. חסרות ${item.target - r.count} ליעד — החלפות איטיות ונקיות יביאו את זה.`));
    } else if (item.kind === 'review' && r.passed) out.push(L(`${item.title.en} still rings clean.`, `${item.title.he} עדיין מצלצל נקי.`));
    else if (item.kind === 'warm' && r.passed) out.push(L('The warm-up: every note heard.', 'החימום: כל הצלילים נשמעו.'));
  }
  return out;
}

/** What tomorrow holds (after today's results are in). */
export function tomorrowItems(minutes) {
  const day = localDay(Date.now() + 864e5);
  return buildToday(getTeacher(), { minutes, day }).items.filter((x) => x.kind !== 'warm').slice(0, 3);
}
