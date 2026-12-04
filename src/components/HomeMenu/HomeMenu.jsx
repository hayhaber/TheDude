import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useLanguage } from '../../i18n/LanguageContext';
import { useInstrument } from '../../instruments/useInstrument';
import { supportsInstrument } from '../../instruments/featureCapabilities';
import { AppLogo } from '../AppLogo/AppLogo';
import { INSTRUMENT_ART } from './instrumentArt';
import { ProfileChip } from '../../profile/ProfileChip';
import { LineIcon } from '../LineIcon/LineIcon';
import { NAV_GROUPS, SECTIONS, lastSectionIn, lastPlace } from '../AppShell/sections';
import { lastPracticeTab } from '../PracticeView/practiceLibrary';
import { lastSetlist } from '../Stage/StageView';
import { Button } from '../ui/controls';
import { resetCardOrder, useHomeCards } from './homeCards';
import { HomeCardsList } from './HomeCardsList';
import './HomeMenu.css';

// One card per instrument. `instrument: null` keeps whatever is selected
// (singing isn't an instrument mode of its own). Shortcuts an instrument
// doesn't support are left out (featureCapabilities).
const CARDS = [
  {
    key: 'guitar',
    instrument: 'guitar',
    titleKey: 'home.guitar.title',
    descKey: 'home.guitar.desc',
    // The same five goal groups as the in-app bar (sections.js NAV_GROUPS;
    // stage 2 of the redesign, 2026-11-03). `group` opens the section last
    // used inside it, else `section`.
    options: [
      { group: 'learn', section: 'teacher', icon: 'teacher', labelKey: 'nav.group.learn' },
      { section: 'practice', icon: 'practice' },
      { section: 'chords', icon: 'chords' },
      { group: 'play', section: 'guitarpro', icon: 'play', labelKey: 'nav.group.play' },
      { group: 'create', section: 'compose', icon: 'create', labelKey: 'nav.group.create' },
    ],
  },
  {
    key: 'piano',
    instrument: 'piano',
    titleKey: 'home.piano.title',
    descKey: 'home.piano.desc',
    options: [
      { group: 'learn', section: 'teacher', icon: 'teacher', labelKey: 'nav.group.learn' },
      { section: 'practice', icon: 'practice' },
      { section: 'chords', icon: 'pianoChords' },
      { group: 'play', section: 'guitarpro', icon: 'play', labelKey: 'nav.group.play' },
      { group: 'create', section: 'compose', icon: 'create', labelKey: 'nav.group.create' },
    ],
  },
  {
    key: 'bass',
    instrument: 'bass',
    titleKey: 'home.bass.title',
    descKey: 'home.bass.desc',
    options: [
      { section: 'bassPractice', icon: 'practice', labelKey: 'nav.practice' },
      { group: 'play', section: 'guitarpro', icon: 'play', labelKey: 'nav.group.play' },
      { group: 'create', section: 'compose', icon: 'create', labelKey: 'nav.group.create' },
    ],
  },
  {
    key: 'vocal',
    instrument: null,
    titleKey: 'home.vocal.title',
    descKey: 'home.vocal.desc',
    options: [
      { section: 'vocal', icon: 'vocal' },
      // The singers' own ear training (Vocal section's ear screen) — not
      // the instrument quiz on the guitar's Practice page.
      {
        section: 'vocal',
        vocalScreen: 'ear',
        icon: 'ear',
        labelKey: 'practice.tab.earTraining',
      },
    ],
  },
  {
    // The show (v1.0.206): songs as charts or words, setlists, the band.
    // Not an instrument — the singer and every player use it the same way.
    key: 'stage',
    instrument: null,
    titleKey: 'home.stage.title',
    descKey: 'home.stage.desc',
    options: [
      { stage: 'sets', icon: 'setlist', labelKey: 'stage.nav.sets' },
      { stage: 'songs', icon: 'lyrics', labelKey: 'stage.nav.songs' },
      { stage: 'band', icon: 'band', labelKey: 'stage.nav.band' },
      { tool: 'record', icon: 'record', labelKey: 'stage.nav.rehearse' },
    ],
  },
  {
    // Songwriting (not an instrument): lyrics + chords + the sung melody.
    key: 'songwriter',
    instrument: null,
    titleKey: 'home.songwriter.title',
    descKey: 'home.songwriter.desc',
    options: [
      { songwriter: 'list', icon: 'lyrics', labelKey: 'sw.nav.songs' },
      { songwriter: 'new', icon: 'newSong', labelKey: 'sw.nav.new' },
      { songwriter: 'idea', icon: 'idea', labelKey: 'sw.nav.idea' },
    ],
  },
  {
    // Not an instrument: metronome / tuner / amp / recorder / settings, each on a screen
    // of its own.
    key: 'tools',
    instrument: null,
    titleKey: 'home.tools.title',
    descKey: 'amp.homeDesc',
    options: [
      { tool: 'metronome', icon: 'metronome', labelKey: 'metronome.title' },
      { tool: 'drums', icon: 'drums', labelKey: 'drums.nav' },
      { tool: 'tuner', icon: 'tuner', labelKey: 'tunerBar.label' },
      { tool: 'amp', icon: 'amp', labelKey: 'amp.nav' },
      { tool: 'record', icon: 'record', labelKey: 'rec.nav' },
      { tool: 'settings', icon: 'settings', labelKey: 'settings.title' },
    ],
  },
];

// Drawn, not a ‹ › character: those are mirrored in right-to-left text.
function Chevron({ dir }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width="18"
      height="18"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={dir === 'right' ? 'M9 5l7 7-7 7' : 'M15 5l-7 7 7 7'} />
    </svg>
  );
}

// The carousel is drawn, not scrolled: every card is placed by a transform
// from one continuous position `pos` (in cards). That makes it truly endless
// (each card sits at its distance from `pos` wrapped around the ring), moves
// exactly one card per swipe, and keeps the "drum" in step with the finger —
// native scrolling on iPhone (momentum, snap, a copy-jump for the loop)
// flickered, skipped several cards and ran out of copies.
// (the number of cards shown is per profile: homeCards.js)

// The drum: cards beside the centre turn away and recede.
const TURN_DEG = 33;
const TURN_DEG_PHONE = 33; // phones (<=640px) — same as desktop for now
const PHONE_MQ = '(max-width: 640px)';
const SHRINK = 0.092;
const FADE = 0.63;
const ANIM_MS = 420;
// A swipe past this share of a card, or this fast (px/ms), moves one card.
const SWIPE_SHARE = 0.12;
const SWIPE_SPEED = 0.35;

// Signed distance on the ring of n cards, in -n/2..n/2.
function ringDist(i, pos, N) {
  if (N <= 1) return i - pos;
  let d = (i - pos) % N;
  if (d < -N / 2) d += N;
  if (d >= N / 2) d -= N;
  return d;
}

/** The home screen's Edit sheet: show / hide / reorder the cards. */
function HomeEditSheet({ onClose, t }) {
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  return (
    <div className="hc-sheet-scrim" onPointerDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="hc-sheet" role="dialog" aria-label={t('home.cards.title')}>
        <header className="hc-head">
          <span />
          <strong>{t('home.cards.title')}</strong>
          <Button variant="filled" size="sm" onClick={onClose}>
            {t('settings.done')}
          </Button>
        </header>
        <p className="hc-text">{t('home.cards.text')}</p>
        <HomeCardsList reorder />
        <p className="hc-foot">{t('home.cards.foot')}</p>
        <Button variant="plain" size="sm" className="hc-reset" onClick={resetCardOrder}>
          {t('home.cards.reset')}
        </Button>
      </div>
    </div>
  );
}

const easeOut = (x) => 1 - Math.pow(1 - x, 3);

/**
 * The home screen: an endless carousel of instruments (swipe, wheel, arrows,
 * keys or the dots — one card per step), each card with a short description
 * and shortcuts into the app. Tapping the card itself opens its first
 * shortcut.
 */
export function HomeMenu({ onOpen, onContinue, onNextLesson, nextLesson = null, place = null, initialCard, learnFor = null }) {
  const { t, lang } = useLanguage();
  const { instrument } = useInstrument();
  const homeCards = useHomeCards();
  const cards = homeCards.visible.map((k) => CARDS.find((c) => c.key === k)).filter(Boolean);
  const N = cards.length;
  const nRef = useRef(N);
  nRef.current = N;
  const [editing, setEditing] = useState(false);
  // Long press on a card (or right click) = a context menu with "Edit cards"
  // (v1.0.223; like the iPhone home screen — no Edit button in the header).
  const [ctxMenu, setCtxMenu] = useState(null); // {x, y} | null
  const pressRef = useRef(0);
  useEffect(() => () => clearTimeout(pressRef.current), []);
  const trackRef = useRef(null);
  const rootRef = useRef(null);
  const cardRefs = useRef([]);
  // Back from a tool screen = back on the Tools card; otherwise the
  // instrument in use.
  const startIndex = Math.max(
    0,
    cards.findIndex((c) => (initialCard ? c.key === initialCard : c.instrument === instrument)),
  );
  const [active, setActive] = useState(startIndex);
  const activeRef = useRef(startIndex);
  const posRef = useRef(startIndex); // where the ring is drawn now
  const targetRef = useRef(startIndex); // where it is heading (an integer)
  const animRef = useRef(0);
  const reduceMotion = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  // Place every card for the current position.
  const draw = useCallback(() => {
    const track = trackRef.current;
    if (!track) return;
    const pos = posRef.current;
    const N = nRef.current;
    const turnDeg = window.matchMedia?.(PHONE_MQ).matches ? TURN_DEG_PHONE : TURN_DEG;
    const first = cardRefs.current[0];
    const gap = parseFloat(getComputedStyle(track).getPropertyValue('--home-gap')) || 28;
    const cardW = first?.offsetWidth || 1;
    // Wider screens (iPad, desktop): the neighbours wait just OFF the screen
    // and slide in with the swipe — at rest only the chosen card shows (user,
    // 2026-11-01: the next cards' edges peeked in at the sides). Phones keep
    // the plain card + gap step.
    const phone = window.matchMedia?.(PHONE_MQ).matches;
    const viewW = rootRef.current?.clientWidth || window.innerWidth;
    const step = phone ? cardW + gap : Math.max(cardW + gap, viewW / 2 + (cardW * (1 - SHRINK)) / 2 + 24);
    cardRefs.current.forEach((el, i) => {
      if (!el) return;
      const d = ringDist(i, pos, N);
      const a = Math.min(1, Math.abs(d));
      // RTL: the next card waits on the left.
      const x = -d * step;
      const turn = reduceMotion ? 0 : Math.max(-1.5, Math.min(1.5, d)) * turnDeg;
      el.style.transform = `translateX(${x.toFixed(1)}px) perspective(1600px) rotateY(${turn.toFixed(2)}deg) scale(${(1 - a * SHRINK).toFixed(4)})`;
      el.style.opacity = (1 - a * FADE).toFixed(3);
      el.style.visibility = Math.abs(d) > 2.2 ? 'hidden' : '';
      el.style.zIndex = String(10 - Math.round(Math.abs(d) * 2));
    });
    const idx = ((Math.round(pos) % N) + N) % N;
    if (idx !== activeRef.current) {
      activeRef.current = idx;
      setActive(idx);
    }
  }, [reduceMotion]);

  // Glide from wherever the ring is to `target`.
  const animateTo = useCallback(
    (target) => {
      cancelAnimationFrame(animRef.current);
      targetRef.current = target;
      const from = posRef.current;
      const t0 = performance.now();
      const tick = (now) => {
        const k = Math.min(1, (now - t0) / ANIM_MS);
        posRef.current = from + (target - from) * easeOut(k);
        draw();
        if (k < 1) animRef.current = requestAnimationFrame(tick);
      };
      animRef.current = requestAnimationFrame(tick);
    },
    [draw],
  );

  // One card forward/back.
  const step = useCallback((dir) => animateTo(targetRef.current + dir), [animateTo]);

  // A dot / a side card: the shortest way round to it.
  const goToCard = useCallback((i) => animateTo(targetRef.current + ringDist(i, targetRef.current, nRef.current)), [animateTo]);

  // The cards shown changed (Edit): stay on the same card when it's still there.
  const shownKey = homeCards.visible.join(',');
  const lastKeysRef = useRef(shownKey);
  useLayoutEffect(() => {
    if (lastKeysRef.current === shownKey) return;
    const before = lastKeysRef.current.split(',');
    lastKeysRef.current = shownKey;
    const was = before[((Math.round(targetRef.current) % before.length) + before.length) % before.length];
    const at = Math.max(0, cards.findIndex((c) => c.key === was));
    cancelAnimationFrame(animRef.current);
    posRef.current = at;
    targetRef.current = at;
    activeRef.current = -1;
    draw();
  }, [shownKey]); // eslint-disable-line react-hooks/exhaustive-deps

  // While the home screen is up, the document itself can't scroll or
  // bounce either (iOS rubber-band).
  useEffect(() => {
    const root = document.documentElement;
    root.classList.add('home-locked');
    return () => root.classList.remove('home-locked');
  }, []);

  useLayoutEffect(() => {
    draw();
    const onResize = () => draw();
    window.addEventListener('resize', onResize);
    return () => {
      window.removeEventListener('resize', onResize);
      cancelAnimationFrame(animRef.current);
    };
  }, [draw]);

  // Swipe / drag: the ring follows the finger, then settles one card over
  // (or back) — never more than one per swipe.
  const dragRef = useRef(null);
  const suppressClickRef = useRef(false);
  const onPointerDown = (e) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    const first = cardRefs.current[0];
    const gap = parseFloat(getComputedStyle(trackRef.current).getPropertyValue('--home-gap')) || 28;
    dragRef.current = {
      id: e.pointerId,
      x0: e.clientX,
      y0: e.clientY,
      base: Math.round(targetRef.current),
      startPos: posRef.current,
      step: (first?.offsetWidth || 1) + gap,
      lastX: e.clientX,
      lastT: performance.now(),
      v: 0,
      dragging: false,
    };
    suppressClickRef.current = false;
    clearTimeout(pressRef.current);
    if (e.pointerType !== 'mouse') {
      const { clientX: x, clientY: y } = e;
      pressRef.current = setTimeout(() => {
        dragRef.current = null;
        suppressClickRef.current = true; // the finger's lift isn't a tap
        navigator.vibrate?.(10);
        setCtxMenu({ x, y });
      }, 500);
    }
  };
  const onPointerMove = (e) => {
    const g = dragRef.current;
    if (!g || g.id !== e.pointerId) return;
    const dx = e.clientX - g.x0;
    if (Math.abs(dx) > 6 || Math.abs(e.clientY - g.y0) > 6) clearTimeout(pressRef.current);
    if (!g.dragging) {
      if (Math.abs(dx) < 6) return;
      if (Math.abs(e.clientY - g.y0) > Math.abs(dx)) {
        dragRef.current = null; // a vertical gesture: nothing to do
        return;
      }
      g.dragging = true;
      suppressClickRef.current = true;
      cancelAnimationFrame(animRef.current);
      g.startPos = posRef.current;
      try {
        trackRef.current.setPointerCapture(e.pointerId);
      } catch {
        /* not capturable — still works */
      }
    }
    const now = performance.now();
    g.v = (e.clientX - g.lastX) / Math.max(1, now - g.lastT);
    g.lastX = e.clientX;
    g.lastT = now;
    // RTL: dragging right brings the next (left) card in. Held to one card
    // either side of where the swipe began.
    const raw = g.startPos + dx / g.step;
    posRef.current = Math.max(g.base - 1, Math.min(g.base + 1, raw));
    draw();
  };
  const onPointerUp = (e) => {
    clearTimeout(pressRef.current);
    const g = dragRef.current;
    dragRef.current = null;
    if (!g || g.id !== e.pointerId || !g.dragging) return;
    const moved = posRef.current - g.base;
    let target = g.base;
    if (moved > SWIPE_SHARE || g.v > SWIPE_SPEED) target = g.base + 1;
    else if (moved < -SWIPE_SHARE || g.v < -SWIPE_SPEED) target = g.base - 1;
    animateTo(target);
  };

  useEffect(() => {
    const onKey = (e) => {
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      if (document.querySelector('.hc-sheet-scrim')) return;
      // RTL: the next card is to the left.
      step(e.key === 'ArrowLeft' ? 1 : -1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [step]);

  // Mouse wheel / trackpad (desktop): ONE card per gesture, like a swipe on
  // the iPad. A trackpad swipe is a stream of small deltas followed by a
  // long inertia tail (well over a second on a Mac): after the gesture's one
  // step the tail is swallowed. A NEW gesture = a pause in the events
  // (GESTURE_GAP), or — when the next swipe starts while the tail is still
  // running, so there is no pause — the deltas RISING again (a tail only
  // decays). The first version only knew the pause, so a second swipe soon
  // after the first did nothing (user, 2026-10-31).
  useEffect(() => {
    const box = rootRef.current; // anywhere on the home screen
    if (!box) return undefined;
    const GESTURE_GAP = 220;
    let sum = 0;
    let lastAt = -Infinity;
    let stepped = false;
    let recent = []; // |delta| of the last events
    let peak = 0; // largest |delta| since the step
    let decayed = false; // the stream has fallen well below that peak
    const avg = (xs) => xs.reduce((a, b) => a + b, 0) / (xs.length || 1);
    const onWheel = (e) => {
      // The profile list scrolls by itself.
      if (e.target instanceof Element && e.target.closest('.profile-pop, .hc-sheet-scrim')) return;
      const horizontal = Math.abs(e.deltaX) > Math.abs(e.deltaY);
      e.preventDefault();
      const d = horizontal ? -e.deltaX : e.deltaY;
      const now = performance.now();
      let fresh = now - lastAt > GESTURE_GAP;
      lastAt = now;
      recent.push(Math.abs(d));
      if (recent.length > 8) recent = recent.slice(-8);
      if (stepped) {
        peak = Math.max(peak, Math.abs(d));
        if (Math.abs(d) < peak * 0.5) decayed = true;
      }
      if (!fresh && stepped && decayed && recent.length >= 6) {
        // still streaming: a clear rise over the decaying tail = a new swipe
        const older = avg(recent.slice(-6, -3));
        const newer = avg(recent.slice(-3));
        if (newer > 4 && newer > older * 1.6) fresh = true;
      }
      if (fresh) {
        sum = 0;
        stepped = false;
        recent = recent.slice(-3);
      }
      if (stepped) return;
      // Sideways: content follows the fingers (RTL: right = next).
      sum += d;
      if (Math.abs(sum) < 40) return;
      stepped = true;
      peak = 0;
      decayed = false;
      recent = [];
      step(sum > 0 ? 1 : -1);
    };
    box.addEventListener('wheel', onWheel, { passive: false });
    return () => box.removeEventListener('wheel', onWheel);
  }, [step]);

  // A group shortcut returns to the screen last used in that group (when it
  // exists on this instrument).
  const openSectionFor = (option, inst) => {
    if (!option.group) return option.section;
    const last = lastSectionIn(option.group);
    const g = NAV_GROUPS.find((x) => x.key === option.group);
    return last && g?.members.includes(last) && supportsInstrument(last, inst) ? last : option.section;
  };

  const open = (card, option) => {
    if (option.songwriter) {
      onOpen({ songwriter: option.songwriter, card: card.key });
      return;
    }
    if (option.stage) {
      onOpen({ stage: option.stage, card: card.key });
      return;
    }
    if (option.tool) {
      // The tool on its own screen.
      onOpen({ tool: option.tool, tunerMode: option.tunerMode, card: card.key });
      return;
    }
    onOpen({
      instrument: card.instrument ?? (instrument === 'bass' ? 'guitar' : instrument),
      section: openSectionFor(option, card.instrument ?? instrument),
      practiceTab: option.practiceTab ?? null,
      vocalScreen: option.vocalScreen ?? null,
      teacherScreen: option.teacherScreen ?? null,
      card: card.key,
    });
  };

  // The card's ONE primary action (home redesign, option 2 — user's choice
  // 2026-11-06): what you'd most likely do now. Continue where you were
  // (this visit, on this card's instrument), the next lesson for a guitar
  // student the teacher knows, else the instrument's last screen, else a
  // first step. The shortcuts under it stay, quieter.
  const placeName = (inst, section, tab) => {
    const sec = SECTIONS.find((x) => x.key === section);
    if (!sec) return null;
    const base = t(section === 'guitarpro' && inst === 'piano' ? 'nav.pianopro' : sec.labelKey);
    if (section === 'practice' && tab && tab !== 'home') return `${base} · ${t(`ph.ex.${tab}.title`)}`;
    return base;
  };
  // The card's primary action (option A, 2026-11-06): a one-word tinted
  // capsule (Start / Continue) + a grey caption saying what it opens.
  const CONT = t('home.primary.btnContinue');
  const START = t('home.primary.btnStart');
  const primaryFor = (card) => {
    const inst = card.instrument;
    if (card.key === 'stage') {
      const last = lastSetlist();
      if (last?.id && last.name) return { label: CONT, caption: t('home.stage.lastSet', { name: last.name }), go: () => onOpen({ stage: 'continue', card: card.key }) };
      return { label: START, caption: t('home.stage.first'), go: () => onOpen({ stage: 'sets', card: card.key }) };
    }
    if (!inst && card.key !== 'vocal') return null;
    // The teacher's next step for this instrument (v1.0.160) comes first.
    const learn = inst && learnFor ? learnFor(inst) : null;
    const loc = (x) => (typeof x === 'string' ? x : x?.[lang] ?? x?.en ?? '');
    const lessonPrimary = () => {
      const title = nextLesson.title?.[lang] ?? nextLesson.title?.en ?? '';
      const bits = [`${t('home.primary.lessonSub')}: ${title}`];
      if (nextLesson.minutes) bits.push(t('home.primary.min', { n: nextLesson.minutes }));
      if (nextLesson.step) bits.push(t('home.primary.step', { n: nextLesson.step, m: nextLesson.steps }));
      return { label: nextLesson.step ? CONT : START, caption: bits.join(' · '), go: onNextLesson };
    };
    if (learn) {
      const go = learn.go ?? (() => onOpen({ ...learn.open, card: card.key }));
      if (learn.kind === 'session')
        return learn.done
          ? { label: t('home.primary.btnOpen'), caption: t('home.primary.sessionDone'), go }
          : { label: learn.started ? CONT : START, caption: `${t('home.primary.session')} · ${t('today.summary', { min: learn.minutes, n: learn.count })}`, go };
      if (learn.kind === 'lesson' && nextLesson && onNextLesson) return lessonPrimary();
      if (learn.kind === 'goal') return { label: CONT, caption: `${t('home.primary.goal')}: ${loc(learn.title)} · ${t('home.primary.goalSub')}`, go };
      if (learn.kind === 'weak') {
        const what = learn.title ? loc(learn.title) : learn.name ? loc(learn.name) : t(learn.nameKey);
        const spot = learn.spot ? ` · ${t(`home.primary.spot.${learn.spot.kind}`, { n: learn.spot.pct ?? learn.spot.ms })}` : '';
        return { label: START, caption: `${t('home.primary.weak')}: ${what}${spot}`, go };
      }
      if (learn.kind === 'today') return { label: START, caption: `${t('home.primary.today')}: ${t(learn.nameKey)}`, go };
      if (learn.kind === 'pianoLesson')
        return {
          label: learn.started ? CONT : START,
          caption: [`${t('home.primary.lessonSub')}: ${loc(learn.name)}`, learn.minutes ? t('home.primary.min', { n: learn.minutes }) : null].filter(Boolean).join(' · '),
          go,
        };
      if (learn.kind === 'next') return { label: START, caption: `${t('home.primary.next')}: ${loc(learn.name)}`, go };
    }
    const here = place && (card.key === 'vocal' ? place.section === 'vocal' : place.instrument === inst && place.section !== 'vocal');
    if (here && onContinue) {
      const name = placeName(place.instrument, place.section, place.practiceTab);
      if (name) return { label: CONT, caption: `${name} · ${t('home.primary.where')}`, go: onContinue };
    }
    if (card.key === 'vocal') return { label: START, caption: `${t('home.primary.vocal')} · ${t('home.primary.vocalSub')}`, go: () => open(card, card.options[0]) };
    const lessonFirst = inst === 'guitar' && nextLesson && onNextLesson;
    const last = lastPlace(inst);
    const lastOk = last && last !== 'vocal' && supportsInstrument(last, inst);
    if (lessonFirst && (nextLesson.beginner || !lastOk)) return lessonPrimary();
    if (lastOk) {
      const tab = last === 'practice' ? lastPracticeTab() : null;
      const name = placeName(inst, last, tab);
      return {
        label: CONT,
        caption: `${name} · ${t('home.primary.last')}`,
        go: () => onOpen({ instrument: inst, section: last, practiceTab: tab ?? null, card: card.key }),
      };
    }
    if (inst === 'guitar') return { label: START, caption: t('home.primary.teacherCap'), go: () => onOpen({ instrument: 'guitar', section: 'teacher', card: card.key }) };
    const practice = inst === 'bass' ? 'bassPractice' : 'practice';
    return { label: START, caption: t('home.primary.practiceSub'), go: () => onOpen({ instrument: inst, section: practice, card: card.key }) };
  };

  // A tap at the end of a drag isn't a click.
  const guard = (fn) => (e) => {
    if (suppressClickRef.current) {
      e.preventDefault();
      return;
    }
    fn();
  };

  return (
    <div className="home-menu" dir="rtl" ref={rootRef}>
      {editing && <HomeEditSheet onClose={() => setEditing(false)} t={t} />}
      {ctxMenu && (
        <div
          className="home-ctx-scrim"
          onPointerDown={(e) => e.target === e.currentTarget && setCtxMenu(null)}
          onContextMenu={(e) => {
            e.preventDefault();
            setCtxMenu(null);
          }}
        >
          <div
            className="home-ctx"
            role="menu"
            dir={lang === 'he' ? 'rtl' : 'ltr'}
            style={{
              left: Math.max(12, Math.min(ctxMenu.x - 120, window.innerWidth - 252)),
              top: Math.max(12, Math.min(ctxMenu.y + 12, window.innerHeight - 76)),
            }}
          >
            <button
              type="button"
              role="menuitem"
              className="home-ctx-item"
              autoFocus
              onClick={() => {
                setCtxMenu(null);
                setEditing(true);
              }}
              onKeyDown={(e) => e.key === 'Escape' && setCtxMenu(null)}
            >
              <span>{t('home.editCards')}</span>
              <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
                <rect x="4" y="4" width="6.5" height="6.5" rx="1.6" />
                <rect x="13.5" y="4" width="6.5" height="6.5" rx="1.6" />
                <rect x="4" y="13.5" width="6.5" height="6.5" rx="1.6" />
                <rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.6" />
              </svg>
            </button>
          </div>
        </div>
      )}
      <header className="home-top">
        <div className="home-brand">
          <AppLogo size={40} />
          <span dir="ltr">{t('app.name')}</span>
        </div>
        <div className="home-top-end">
          {/* Who's practising (local profiles), at the far right. */}
          <ProfileChip onSettings={() => onOpen({ tool: 'settings', card: cards[((Math.round(targetRef.current) % N) + N) % N]?.key })} />
        </div>
      </header>

      <div className="home-carousel">
        <div
          className="home-track"
          ref={trackRef}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          onContextMenu={(e) => {
            e.preventDefault();
            clearTimeout(pressRef.current);
            if (e.nativeEvent.pointerType && e.nativeEvent.pointerType !== 'mouse') return; // touch: the timer handles it
            setCtxMenu({ x: e.clientX, y: e.clientY });
          }}
        >
          {cards.map((card, i) => {
            const opts = card.options.filter((o) => {
              if (o.tool || o.songwriter || o.stage) return true;
              const inst = card.instrument ?? (instrument === 'bass' ? 'guitar' : instrument);
              return supportsInstrument(o.section, inst);
            });
            const isActive = i === active;
            const primary = primaryFor(card);
            return (
              <article
                key={card.key}
                ref={(el) => (cardRefs.current[i] = el)}
                className={'home-card' + (isActive ? ' is-active' : '')}
                aria-current={isActive ? 'true' : undefined}
                aria-hidden={isActive ? undefined : 'true'}
              >
                <button
                  type="button"
                  className={'home-card-main' + (primary ? ' has-primary' : '')}
                  onClick={guard(() => (isActive ? open(card, opts[0]) : goToCard(i)))}
                  tabIndex={isActive ? 0 : -1}
                >
                  <span className={`home-art home-art-${card.key}`} dangerouslySetInnerHTML={{ __html: INSTRUMENT_ART[card.key] }} />
                  <span className="home-text" dir="auto">
                    <span className="home-title">{t(card.titleKey)}</span>
                    <span className="home-desc">{t(card.descKey)}</span>
                  </span>
                </button>
                {primary && (
                  // Under the text column (a spacer the width of the art keeps
                  // it there on wide cards); centred on phones.
                  // No dir here: the row must run the same way as the card's art |
                  // text row above it (the home page's own direction, in either
                  // language) — in English a dir="ltr" put the capsule under the art.
                  <div className="home-primary-row">
                    <span className="home-primary-spacer" aria-hidden="true" />
                    <span className="home-primary-col" dir={lang === 'he' ? 'rtl' : 'ltr'}>
                      <button
                        type="button"
                        className="home-primary"
                        onClick={guard(() => (isActive ? primary.go() : goToCard(i)))}
                        tabIndex={isActive ? 0 : -1}
                        aria-describedby={`home-primary-cap-${card.key}`}
                      >
                        {/* The play triangle never mirrors (iOS media controls). */}
                        <svg viewBox="0 0 24 24" width="13" height="13" aria-hidden="true">
                          <path d="M7 4l13 8-13 8z" fill="currentColor" />
                        </svg>
                        {primary.label}
                      </button>
                      <span className="home-primary-caption" id={`home-primary-cap-${card.key}`} dir="auto">
                        {primary.caption}
                      </span>
                    </span>
                  </div>
                )}
                {/* Shortcuts in reading order, like the in-app bar. */}
                <div className={'home-options' + (primary ? ' is-quiet' : '')} dir={lang === 'he' ? 'rtl' : 'ltr'}>
                  {opts.map((o) => (
                    <button
                      key={o.stage ?? o.tool ?? o.songwriter ?? o.section + (o.practiceTab ?? '') + (o.vocalScreen ?? '') + (o.teacherScreen ?? '')}
                      type="button"
                      className="home-option"
                      onClick={guard(() => (isActive ? open(card, o) : goToCard(i)))}
                      tabIndex={isActive ? 0 : -1}
                    >
                      <LineIcon name={o.icon} />
                      <span>{t(o.labelKey ?? `nav.${o.section}`)}</span>
                    </button>
                  ))}
                </div>
              </article>
            );
          })}
        </div>
      </div>

      {/* Arrows flank the dots, under the cards (hidden on phones). */}
      <div className="home-nav">
        <button type="button" className="home-arrow home-arrow-prev" onClick={() => step(-1)} aria-label={t('home.prev')}>
          <Chevron dir="right" />
        </button>
        <div className="home-dots" role="tablist" aria-label={t('home.instruments')}>
          {cards.map((card, i) => (
            <button
              key={card.key}
              type="button"
              role="tab"
              aria-selected={i === active}
              aria-label={t(card.titleKey)}
              className={i === active ? 'on' : ''}
              onClick={() => goToCard(i)}
            />
          ))}
        </div>
        <button type="button" className="home-arrow home-arrow-next" onClick={() => step(1)} aria-label={t('home.next')}>
          <Chevron dir="left" />
        </button>
      </div>
    </div>
  );
}
