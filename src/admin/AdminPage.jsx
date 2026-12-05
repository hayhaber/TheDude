// /admin — the management screen for registered users (v1.0.341).
// Reads everything through the admin functions of supabase/migrations/
// 019_admin.sql (SECURITY DEFINER, refused unless the signed-in account is in
// app_admins). No secret key lives in the app: a non-admin who opens /admin
// gets "not an admin" from the server, nothing else.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLanguage } from '../i18n/LanguageContext';
import { useCloud } from '../cloud/useCloud';
import { useTheme } from '../hooks/useTheme';
import { Button, Segmented } from '../components/ui/controls';
import { Select } from '../components/ui/Select';
import '../components/ui/ui.css';
import './Admin.css';

const DAY = 86400000;

async function client() {
  const { cloudClient } = await import('../cloud/cloudSync');
  return cloudClient();
}
async function rpc(name, args) {
  const sb = await client();
  const { data, error } = await sb.rpc(name, args);
  if (error) throw error;
  return data;
}
const errKind = (e) => {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return 'offline';
  if (e?.code === '42501' || /not an admin/i.test(e?.message || '')) return 'notAdmin';
  if (['PGRST202', '42883', 'PGRST205', '42P01'].includes(e?.code) || /could not find the function/i.test(e?.message || '')) return 'setup';
  return 'error';
};

const TOOLS = {
  en: { lick: 'Lick trainer', rhythm: 'Rhythm', scale: 'Scales', scaleFree: 'Scales (free)', chordChanges: 'Chord changes', minuteChanges: 'One-minute changes', bending: 'Bends', ear: 'Ear training', drill: 'Finger drills', soloOpener: 'Solo openers', arpeggio: 'Arpeggios (teacher)', bass: 'Bass practice', bassFree: 'Bass (free)', chordRhythm: 'Piano chord rhythm', fallingNotes: 'Piano flow', triadNeck: 'Triads on the neck', pianoLesson: 'Piano lessons', jam: 'Jam', bassJam: 'Bass jam' },
  he: { lick: 'מאמן ליקים', rhythm: 'קצב', scale: 'סולמות', scaleFree: 'סולמות (חופשי)', chordChanges: 'החלפות אקורדים', minuteChanges: 'החלפות בדקה', bending: 'כפיפות', ear: 'אימון שמיעה', drill: 'תרגילי אצבעות', soloOpener: 'פתיחות סולו', arpeggio: 'ארפג׳יו (מורה)', bass: 'תרגול בס', bassFree: 'בס (חופשי)', chordRhythm: 'קצב אקורדים בפסנתר', fallingNotes: 'זרימה בפסנתר', triadNeck: 'משולשים על הצוואר', pianoLesson: 'שיעורי פסנתר', jam: 'ג׳אם', bassJam: 'ג׳אם בס' },
};
const PLANS = ['free', 'pro', 'gift', 'team'];

// isolated so "26 MB" keeps its order inside Hebrew text
const iso = (s) => `\u2066${s}\u2069`;
function mb(bytes) {
  return iso(mbRaw(bytes));
}
function mbRaw(bytes) {
  const n = Number(bytes) || 0;
  if (n < 1024 * 1024) return `${Math.round(n / 1024)} KB`;
  if (n < 1024 ** 3) return `${(n / 1024 ** 2).toFixed(n < 10 * 1024 ** 2 ? 1 : 0)} MB`;
  return `${(n / 1024 ** 3).toFixed(2)} GB`;
}
const pct = (a, b) => (b ? `${Math.round((100 * a) / b)}%` : '—');

function useFormat() {
  const { lang } = useLanguage();
  const loc = lang === 'he' ? 'he-IL' : 'en-GB';
  return useMemo(() => {
    const dateF = new Intl.DateTimeFormat(loc, { day: 'numeric', month: 'short', year: 'numeric' });
    const shortF = new Intl.DateTimeFormat(loc, { day: 'numeric', month: 'short' });
    const timeF = new Intl.DateTimeFormat(loc, { hour: '2-digit', minute: '2-digit' });
    const rel = new Intl.RelativeTimeFormat(loc, { numeric: 'auto' });
    const num = new Intl.NumberFormat(loc);
    return {
      date: (d) => (d ? dateF.format(new Date(d)) : '—'),
      short: (d) => (d ? shortF.format(new Date(d)) : '—'),
      time: (d) => timeF.format(new Date(d)),
      ago: (d) => {
        if (!d) return null;
        const ms = Date.now() - new Date(d).getTime();
        if (ms < 3600000) return rel.format(-Math.max(1, Math.round(ms / 60000)), 'minute');
        if (ms < DAY) return rel.format(-Math.round(ms / 3600000), 'hour');
        if (ms < 30 * DAY) return rel.format(-Math.round(ms / DAY), 'day');
        return shortF.format(new Date(d));
      },
      num: (n) => num.format(Number(n) || 0),
    };
  }, [loc]);
}

// ---------------------------------------------------------------------------
// charts: one series, one hue (the accent); bars anchored to the baseline
// ---------------------------------------------------------------------------
function DayBars({ title, series, days, onDays }) {
  const { t } = useLanguage();
  const f = useFormat();
  const data = (series ?? []).slice(-days);
  const max = Math.max(1, ...data.map((d) => d[1]));
  const total = data.reduce((a, d) => a + d[1], 0);
  const [hover, setHover] = useState(null);
  const [table, setTable] = useState(false);
  const boxRef = useRef(null);
  const pick = (e) => {
    const r = boxRef.current?.getBoundingClientRect();
    if (!r || !data.length) return;
    const i = Math.min(data.length - 1, Math.max(0, Math.floor(((e.clientX - r.left) / r.width) * data.length)));
    setHover(i);
  };
  const top = Math.ceil(max / 4) * 4 || 4;
  return (
    <section className="adm-card adm-chart">
      <header className="adm-card-head">
        <div>
          <h3>{title}</h3>
          <p className="adm-sub">
            {t('adm.ch.total', { n: f.num(total) })} · {t('adm.ch.avg', { n: (total / Math.max(1, data.length)).toFixed(1) })}
          </p>
        </div>
        <Segmented
          className="adm-range"
          ariaLabel={t('adm.ch.range')}
          value={days}
          onChange={onDays}
          options={[30, 90].map((n) => ({ value: n, label: t('adm.ch.days', { n }) }))}
        />
      </header>
      {table ? (
        <div className="adm-table-wrap is-small">
          <table className="adm-table">
            <thead>
              <tr>
                <th>{t('adm.ch.date')}</th>
                <th>{t('adm.ch.count')}</th>
              </tr>
            </thead>
            <tbody>
              {[...data].reverse().map(([d, n]) => (
                <tr key={d}>
                  <td>{f.date(d)}</td>
                  <td className="is-num">{n}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="adm-plot" dir="ltr">
          <div className="adm-yaxis" aria-hidden="true">
            <span>{top}</span>
            <span>{top / 2}</span>
            <span>0</span>
          </div>
          <div className="adm-bars-box">
            <div className="adm-grid" aria-hidden="true">
              <span />
              <span />
              <span />
            </div>
            <div
              ref={boxRef}
              className="adm-bars"
              onPointerMove={pick}
              onPointerDown={pick}
              onPointerLeave={() => setHover(null)}
              role="img"
              aria-label={`${title}: ${t('adm.ch.total', { n: total })}`}
            >
              {data.map(([d, n], i) => (
                <span key={d} className={'adm-bar' + (hover === i ? ' is-hover' : '')}>
                  <i style={{ height: `${(100 * n) / top}%` }} />
                </span>
              ))}
            </div>
            {hover != null && data[hover] && (
              <div className="adm-tip" style={{ left: `${((hover + 0.5) / data.length) * 100}%` }}>
                <strong>{data[hover][1]}</strong>
                <span>{f.short(data[hover][0])}</span>
              </div>
            )}
            <div className="adm-xaxis" aria-hidden="true">
              <span>{data[0] && f.short(data[0][0])}</span>
              <span>{data.length && f.short(data[data.length - 1][0])}</span>
            </div>
          </div>
        </div>
      )}
      <button type="button" className="adm-link" onClick={() => setTable((v) => !v)}>
        {table ? title : t('adm.ch.table')}
      </button>
    </section>
  );
}

function Breakdown({ title, counts, label, base, note }) {
  const { t } = useLanguage();
  const rows = Object.entries(counts ?? {})
    .filter(([k]) => k && k !== 'null')
    .sort((a, b) => b[1] - a[1]);
  const max = Math.max(1, ...rows.map((r) => r[1]));
  return (
    <section className="adm-card">
      <header className="adm-card-head">
        <h3>{title}</h3>
      </header>
      {rows.length ? (
        <ul className="adm-hbars">
          {rows.map(([k, n]) => (
            <li key={k}>
              <span className="adm-hbar-label">{label(k)}</span>
              <span className="adm-hbar-track" aria-hidden="true">
                <i style={{ width: `${(100 * n) / max}%` }} />
              </span>
              <span className="adm-hbar-val">
                {n}
                {base ? <small> · {pct(n, base)}</small> : null}
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="adm-empty">{t('adm.b.none')}</p>
      )}
      {note && rows.length > 0 && <p className="adm-foot">{note}</p>}
    </section>
  );
}

function Kpi({ label, value, sub, tone }) {
  return (
    <div className="adm-kpi">
      <span className="adm-kpi-label">{label}</span>
      <strong className="adm-kpi-value">{value}</strong>
      {sub && <span className={'adm-kpi-sub' + (tone ? ' is-' + tone : '')}>{sub}</span>}
    </div>
  );
}

function Overview({ o }) {
  const { t, lang } = useLanguage();
  const f = useFormat();
  const [days, setDays] = useState(30);
  const delta = o.new7 - o.newPrev7;
  const toolName = (k) => TOOLS[lang]?.[k] ?? TOOLS.en[k] ?? k;
  const storageTotal = Object.values(o.storage ?? {}).reduce((a, b) => a + (Number(b) || 0), 0);
  const label = {
    inst: (k) => t(`onb.instrument.${k}`),
    level: (k) => t(`adm.level.${k}`),
    goal: (k) => t(`onb.goal.${k}`),
    style: (k) => t(`adm.style.${k}`),
    prov: (k) => (t(`adm.prov.${k}`) === `adm.prov.${k}` ? k : t(`adm.prov.${k}`)),
    plan: (k) => t(`adm.plan.${k}`),
  };
  const onb = o.onboarded || 0;
  return (
    <>
      <div className="adm-kpis">
        <Kpi label={t('adm.k.users')} value={f.num(o.users)} sub={t('adm.k.new', { n: o.new7 }) + (o.newPrev7 || delta ? ` · ${t('adm.k.vs', { d: (delta > 0 ? '+' : '') + delta })}` : '')} tone={delta > 0 ? 'up' : delta < 0 ? 'down' : ''} />
        <Kpi label={t('adm.k.today')} value={f.num(o.active1)} sub={t('adm.k.ofUsers', { p: pct(o.active1, o.users) })} />
        <Kpi label={t('adm.k.week')} value={f.num(o.active7)} sub={t('adm.k.ofUsers', { p: pct(o.active7, o.users) })} />
        <Kpi label={t('adm.k.month')} value={f.num(o.active30)} sub={t('adm.k.ofUsers', { p: pct(o.active30, o.users) })} />
        <Kpi label={t('adm.k.retention')} value={pct(o.retained, o.retainBase)} sub={t('adm.k.retentionSub', { a: o.retained, b: o.retainBase })} />
        <Kpi label={t('adm.k.onboarded')} value={pct(onb, o.users)} sub={o.suspended ? t('adm.k.suspended', { n: o.suspended }) : `${onb} / ${o.users}`} />
      </div>

      <div className="adm-row2">
        <DayBars title={t('adm.ch.signups')} series={o.signups} days={days} onDays={setDays} />
        <DayBars title={t('adm.ch.active')} series={o.activeDays} days={days} onDays={setDays} />
      </div>

      <div className="adm-row3">
        <Breakdown title={t('adm.b.instruments')} counts={o.instruments} label={label.inst} base={onb} note={t('adm.b.note')} />
        <Breakdown title={t('adm.b.levels')} counts={o.levels} label={label.level} base={onb} />
        <Breakdown title={t('adm.b.goals')} counts={o.goals} label={label.goal} base={onb} />
        <Breakdown title={t('adm.b.styles')} counts={o.styles} label={label.style} base={onb} />
        <Breakdown title={t('adm.b.providers')} counts={o.providers} label={label.prov} base={o.users} />
        <Breakdown title={t('adm.b.plans')} counts={o.plans} label={label.plan} base={o.users} />
      </div>

      <div className="adm-row3">
        <section className="adm-card">
          <header className="adm-card-head">
            <h3>{t('adm.p.title')}</h3>
          </header>
          <dl className="adm-facts">
            <div>
              <dt>{t('adm.p.runs')}</dt>
              <dd>{f.num(o.practice?.runs)}</dd>
            </div>
            <div>
              <dt>{t('adm.p.users')}</dt>
              <dd>{f.num(o.practice?.users)}</dd>
            </div>
            <div>
              <dt>{t('adm.p.minutes')}</dt>
              <dd>{f.num(o.practice?.minutes)}</dd>
            </div>
          </dl>
          <h4 className="adm-mini-head">{t('adm.p.tools')}</h4>
          <ul className="adm-hbars">
            {Object.entries(o.practice?.tools ?? {})
              .sort((a, b) => b[1] - a[1])
              .slice(0, 8)
              .map(([k, n], _, all) => (
                <li key={k}>
                  <span className="adm-hbar-label">{toolName(k)}</span>
                  <span className="adm-hbar-track" aria-hidden="true">
                    <i style={{ width: `${(100 * n) / Math.max(1, all[0][1])}%` }} />
                  </span>
                  <span className="adm-hbar-val">{n}</span>
                </li>
              ))}
          </ul>
          <p className="adm-foot">{t('adm.p.note')}</p>
        </section>
        <section className="adm-card">
          <header className="adm-card-head">
            <h3>{t('adm.f.title')}</h3>
          </header>
          <dl className="adm-facts">
            {['bands', 'bandMembers', 'charts', 'setlists', 'takes', 'suggestions', 'gpFiles', 'songwriters', 'teacher', 'pianoTeacher'].map((k) => (
              <div key={k}>
                <dt>{t(`adm.f.${k}`)}</dt>
                <dd>{f.num(o.features?.[k])}</dd>
              </div>
            ))}
          </dl>
        </section>
        <section className="adm-card">
          <header className="adm-card-head">
            <h3>{t('adm.s.title')}</h3>
          </header>
          <p className="adm-big">{mb(storageTotal)}</p>
          <dl className="adm-facts">
            {[
              ['charts', 'adm.s.charts'],
              ['takes', 'adm.s.takes'],
              ['gp', 'adm.s.gp'],
            ].map(([k, key]) => (
              <div key={k}>
                <dt>{t(key)}</dt>
                <dd>{mb(o.storage?.[k])}</dd>
              </div>
            ))}
          </dl>
        </section>
      </div>
    </>
  );
}

// ---------------------------------------------------------------------------
// users
// ---------------------------------------------------------------------------
const instrumentsOf = (u) => {
  const o = u.onboarding;
  if (!o) return [];
  if (Array.isArray(o.instruments)) return o.instruments;
  return o.instrument ? [o.instrument] : [];
};
const lastActiveMs = (u) => (u.last_active ? new Date(u.last_active).getTime() : 0);

function Avatar({ u }) {
  const ch = (u.name || u.email || '?').trim().charAt(0).toUpperCase();
  let h = 0;
  for (const c of u.id) h = (h * 31 + c.charCodeAt(0)) % 360;
  return (
    <span className="adm-avatar" style={{ '--h': h }} aria-hidden="true">
      {ch}
    </span>
  );
}

function csvOf(users, t) {
  const head = ['email', 'name', 'plan', 'provider', 'joined', 'last_active', 'instruments', 'level', 'practice_30d', 'bands', 'charts', 'takes', 'storage_mb', 'suspended', 'note'];
  const esc = (v) => {
    const s = v == null ? '' : String(v);
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const rows = users.map((u) =>
    [u.email, u.name, u.plan, u.provider, u.created_at, u.last_active, instrumentsOf(u).join(' '), u.onboarding?.level, u.runs30, u.bands, u.charts, u.takes, ((u.storage || 0) / 1024 ** 2).toFixed(2), u.suspended ? 'yes' : '', u.note].map(esc).join(',')
  );
  void t;
  return '﻿' + [head.join(','), ...rows].join('\n');
}

function Users({ users, meId, onOpen }) {
  const { t } = useLanguage();
  const f = useFormat();
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState('all');
  const [sort, setSort] = useState('joined');
  const now = Date.now();
  const shown = useMemo(() => {
    const needle = q.trim().toLowerCase();
    let list = users.filter((u) => !needle || (u.email || '').toLowerCase().includes(needle) || (u.name || '').toLowerCase().includes(needle));
    if (filter === 'active') list = list.filter((u) => now - lastActiveMs(u) < 7 * DAY);
    if (filter === 'new') list = list.filter((u) => now - new Date(u.created_at).getTime() < 7 * DAY);
    if (filter === 'idle') list = list.filter((u) => now - lastActiveMs(u) >= 30 * DAY);
    if (filter === 'suspended') list = list.filter((u) => u.suspended);
    const by = {
      joined: (a, b) => new Date(b.created_at) - new Date(a.created_at),
      active: (a, b) => lastActiveMs(b) - lastActiveMs(a),
      practice: (a, b) => (b.runs30 || 0) - (a.runs30 || 0),
      storage: (a, b) => (b.storage || 0) - (a.storage || 0),
      name: (a, b) => (a.name || a.email || '').localeCompare(b.name || b.email || ''),
    }[sort];
    return [...list].sort(by);
  }, [users, q, filter, sort, now]);

  const exportCsv = () => {
    const blob = new Blob([csvOf(shown, t)], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `dudestar-users-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  };

  return (
    <>
      <div className="adm-tools">
        <label className="adm-search">
          <svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true">
            <circle cx="10.5" cy="10.5" r="6.5" fill="none" stroke="currentColor" strokeWidth="2" />
            <path d="M15.5 15.5 20 20" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('adm.u.search')} aria-label={t('adm.u.search')} />
        </label>
        <Segmented
          className="adm-filter"
          value={filter}
          onChange={setFilter}
          options={['all', 'active', 'new', 'idle', 'suspended'].map((k) => ({ value: k, label: t(`adm.u.f.${k}`) }))}
        />
        <div className="adm-tools-end">
          <Select value={sort} onChange={(e) => setSort(e.target.value)} aria-label={t('adm.u.sort')}>
            {['joined', 'active', 'practice', 'storage', 'name'].map((k) => (
              <option key={k} value={k}>
                {t(`adm.u.s.${k}`)}
              </option>
            ))}
          </Select>
          <Button size="sm" onClick={exportCsv} disabled={!shown.length}>
            {t('adm.u.export')}
          </Button>
        </div>
      </div>
      <p className="adm-count">{t('adm.u.count', { n: f.num(shown.length) })}</p>
      {!shown.length ? (
        <p className="adm-empty">{t('adm.u.none')}</p>
      ) : (
        <div className="adm-table-wrap">
          <table className="adm-table adm-users">
            <thead>
              <tr>
                <th>{t('adm.u.col.user')}</th>
                <th className="is-wide">{t('adm.u.col.plays')}</th>
                <th>{t('adm.u.col.plan')}</th>
                <th className="is-wide">{t('adm.u.col.joined')}</th>
                <th className="is-mid">{t('adm.u.col.active')}</th>
                <th className="is-wide is-num">{t('adm.u.col.practice')}</th>
                <th className="is-wide is-num">{t('adm.u.col.bands')}</th>
                <th className="is-wide is-num">{t('adm.u.col.storage')}</th>
              </tr>
            </thead>
            <tbody>
              {shown.map((u) => (
                <tr key={u.id} tabIndex={0} onClick={() => onOpen(u)} onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), onOpen(u))}>
                  <td>
                    <span className="adm-user">
                      <Avatar u={u} />
                      <span className="adm-user-text">
                        <span className="adm-user-name" dir="auto">
                          {u.name || t('adm.u.noName')}
                          {u.id === meId && ' ★'}
                        </span>
                        <span className="adm-user-mail" dir="ltr">
                          {u.email}
                        </span>
                        <span className="adm-user-meta">{f.ago(u.last_active) ?? t('adm.u.never')}</span>
                      </span>
                    </span>
                  </td>
                  <td className="is-wide">{instrumentsOf(u).map((k) => t(`onb.instrument.${k}`)).join(' · ') || '—'}</td>
                  <td>
                    {u.suspended ? <span className="adm-tag is-red">{t('adm.u.suspendedTag')}</span> : <span className={'adm-tag is-' + u.plan}>{t(`adm.plan.${u.plan}`)}</span>}
                  </td>
                  <td className="is-wide">{f.date(u.created_at)}</td>
                  <td className="is-mid">{f.ago(u.last_active) ?? t('adm.u.never')}</td>
                  <td className="is-wide is-num">{u.runs30 || '—'}</td>
                  <td className="is-wide is-num">{u.bands || '—'}</td>
                  <td className="is-wide is-num">{u.storage ? mb(u.storage) : '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}

// ---------------------------------------------------------------------------
// one user (a sheet)
// ---------------------------------------------------------------------------
function UserSheet({ user, meId, onClose, onChanged }) {
  const { t, lang } = useLanguage();
  const f = useFormat();
  const [d, setD] = useState(null);
  const [plan, setPlan] = useState(user.plan);
  const [note, setNote] = useState(user.note ?? '');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null);
  const [del, setDel] = useState(false);
  const [confirm, setConfirm] = useState('');
  const [copied, setCopied] = useState(false);
  const self = user.id === meId;
  const toolName = (k) => TOOLS[lang]?.[k] ?? TOOLS.en[k] ?? k;
  const dir = lang === 'he' ? 'rtl' : 'ltr';

  useEffect(() => {
    let live = true;
    rpc('admin_user', { u: user.id })
      .then((r) => live && setD(r))
      .catch((e) => live && setMsg(t('adm.d.failed', { msg: e?.message || '' })));
    return () => {
      live = false;
    };
  }, [user.id, t]);
  useEffect(() => {
    const k = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [onClose]);

  const act = async (fn, after) => {
    setBusy(true);
    setMsg(null);
    try {
      await fn();
      after?.();
      await onChanged();
    } catch (e) {
      setMsg(t('adm.d.failed', { msg: e?.message || '' }));
    }
    setBusy(false);
  };
  const dirty = plan !== user.plan || (note || '') !== (user.note || '');
  const o = user.onboarding;
  const doneCount = (m) => Object.values(m ?? {}).filter((x) => x?.done).length;

  return (
    <div className="adm-scrim" onPointerDown={(e) => e.target === e.currentTarget && onClose()}>
      <aside className="adm-sheet" dir={dir} role="dialog" aria-modal="true" aria-label={user.name || user.email}>
        <header className="adm-sheet-head">
          <span />
          <h2>{user.name || t('adm.u.noName')}</h2>
          <button type="button" className="adm-done" onClick={onClose}>
            {t('adm.d.close')}
          </button>
        </header>
        <div className="adm-sheet-body">
          <div className="adm-hero">
            <Avatar u={user} />
            <span className="adm-hero-mail" dir="ltr">
              {user.email}
            </span>
            <span className="adm-hero-tags">
              <span className={'adm-tag is-' + user.plan}>{t(`adm.plan.${user.plan}`)}</span>
              {user.suspended && <span className="adm-tag is-red">{t('adm.u.suspendedTag')}</span>}
              {!user.confirmed && <span className="adm-tag is-orange">{t('adm.u.unconfirmed')}</span>}
            </span>
            <span className="adm-hero-actions">
              <Button
                size="sm"
                onClick={() => {
                  navigator.clipboard?.writeText(user.email).then(() => {
                    setCopied(true);
                    setTimeout(() => setCopied(false), 1500);
                  });
                }}
              >
                {copied ? t('adm.d.copied') : t('adm.d.copy')}
              </Button>
              <a className="ui-btn is-gray is-sm" href={`mailto:${user.email}`}>
                <span className="ui-btn-label">{t('adm.d.mail')}</span>
              </a>
            </span>
          </div>

          <h4 className="adm-group-head">{t('adm.d.account')}</h4>
          <dl className="adm-list">
            <div>
              <dt>{t('adm.d.provider')}</dt>
              <dd>{t(`adm.prov.${user.provider}`) === `adm.prov.${user.provider}` ? user.provider : t(`adm.prov.${user.provider}`)}</dd>
            </div>
            <div>
              <dt>{t('adm.d.joined')}</dt>
              <dd>{f.date(user.created_at)}</dd>
            </div>
            <div>
              <dt>{t('adm.d.lastSign')}</dt>
              <dd>{f.ago(user.last_sign_in_at) ?? t('adm.u.never')}</dd>
            </div>
            <div>
              <dt>{t('adm.d.lastActive')}</dt>
              <dd>{f.ago(user.last_active) ?? t('adm.u.never')}</dd>
            </div>
            <div>
              <dt>{t('adm.d.keys')}</dt>
              <dd>{d ? d.keys : '…'}</dd>
            </div>
            <div>
              <dt>{t('adm.d.storage')}</dt>
              <dd>{mb(user.storage)}</dd>
            </div>
          </dl>

          <h4 className="adm-group-head">{t('adm.d.first')}</h4>
          {o ? (
            <dl className="adm-list">
              <div>
                <dt>{t('adm.d.plays')}</dt>
                <dd>
                  {instrumentsOf(user)
                    .map((k) => {
                      const lv = o.levels?.[k] ?? (k === o.instrument ? o.level : null);
                      return t(`onb.instrument.${k}`) + (lv ? ` (${t(`adm.level.${lv}`)})` : '');
                    })
                    .join(' · ') || '—'}
                </dd>
              </div>
              <div>
                <dt>{t('adm.d.goals')}</dt>
                <dd>{(o.goals ?? []).map((g) => t(`onb.goal.${g}`)).join(' · ') || '—'}</dd>
              </div>
              <div>
                <dt>{t('adm.d.styles')}</dt>
                <dd>{(o.styles ?? (o.style ? [o.style] : [])).map((s) => t(`adm.style.${s}`)).join(' · ') || '—'}</dd>
              </div>
              <div>
                <dt>{t('adm.d.minutes')}</dt>
                <dd>{o.minutes ?? '—'}</dd>
              </div>
            </dl>
          ) : (
            <p className="adm-empty">{t('adm.d.noAnswers')}</p>
          )}

          <h4 className="adm-group-head">{t('adm.d.learning')}</h4>
          <dl className="adm-list">
            <div>
              <dt>{t('adm.d.guitarLessons')}</dt>
              <dd>{d ? doneCount(d.teacher) : '…'}</dd>
            </div>
            <div>
              <dt>{t('adm.d.pianoLessons')}</dt>
              <dd>{d ? doneCount(d.pianoTeacher) : '…'}</dd>
            </div>
          </dl>

          <h4 className="adm-group-head">{t('adm.d.practice')}</h4>
          {d && !d.practiceAll ? (
            <p className="adm-empty">{t('adm.d.noRuns')}</p>
          ) : (
            <>
              <dl className="adm-list">
                <div>
                  <dt>{t('adm.d.days30')}</dt>
                  <dd>{d ? d.practiceDays30 : '…'}</dd>
                </div>
                <div>
                  <dt>{t('adm.d.runsAll')}</dt>
                  <dd>{d ? f.num(d.practiceAll) : '…'}</dd>
                </div>
                {d &&
                  Object.entries(d.tools30 ?? {})
                    .sort((a, b) => b[1] - a[1])
                    .map(([k, n]) => (
                      <div key={k}>
                        <dt>{toolName(k)}</dt>
                        <dd>{n}</dd>
                      </div>
                    ))}
              </dl>
              {d?.recent?.length > 0 && (
                <>
                  <h4 className="adm-group-head">{t('adm.d.recent')}</h4>
                  <ul className="adm-list adm-recent">
                    {d.recent.slice(0, 8).map((e, i) => (
                      <li key={e.id ?? i}>
                        <span>{toolName(e.tool)}</span>
                        <span className="adm-muted">{e.at > 1e12 ? f.ago(e.at) : '—'}</span>
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </>
          )}

          <h4 className="adm-group-head">{t('adm.d.bands')}</h4>
          {d && !d.bandList?.length ? (
            <p className="adm-empty">{t('adm.d.noBands')}</p>
          ) : (
            <ul className="adm-list adm-recent">
              {(d?.bandList ?? []).map((b, i) => (
                <li key={i}>
                  <span dir="auto">
                    {b.name}
                    {b.owner && <span className="adm-tag is-free"> {t('adm.d.owner')}</span>}
                  </span>
                  <span className="adm-muted">{t('adm.d.members', { n: b.members })}</span>
                </li>
              ))}
            </ul>
          )}

          <h4 className="adm-group-head">{t('adm.d.manage')}</h4>
          <div className="adm-list adm-form">
            <label className="adm-form-row">
              <span>{t('adm.d.plan')}</span>
              <Select value={plan} onChange={(e) => setPlan(e.target.value)} disabled={busy}>
                {PLANS.map((p) => (
                  <option key={p} value={p}>
                    {t(`adm.plan.${p}`)}
                  </option>
                ))}
              </Select>
            </label>
            <label className="adm-form-col">
              <span>{t('adm.d.note')}</span>
              <textarea value={note} rows={3} maxLength={2000} dir="auto" placeholder={t('adm.d.notePh')} onChange={(e) => setNote(e.target.value)} disabled={busy} />
            </label>
            <div className="adm-form-end">
              <Button variant="tinted" size="sm" disabled={!dirty || busy} onClick={() => act(() => rpc('admin_set_user', { u: user.id, p_plan: plan, p_note: note }), () => setMsg(t('adm.d.saved')))}>
                {t('adm.d.save')}
              </Button>
            </div>
          </div>
          {msg && <p className="adm-msg">{msg}</p>}

          {self ? (
            <p className="adm-foot">{t('adm.d.self')}</p>
          ) : (
            <>
              <div className="adm-list">
                <button type="button" className={'adm-action' + (user.suspended ? '' : ' is-danger')} disabled={busy} onClick={() => act(() => rpc('admin_suspend', { u: user.id, on_off: !user.suspended }))}>
                  {user.suspended ? t('adm.d.unsuspend') : t('adm.d.suspend')}
                </button>
              </div>
              <p className="adm-foot">{t('adm.d.suspendNote')}</p>
              <div className="adm-list">
                {!del ? (
                  <button type="button" className="adm-action is-danger" disabled={busy} onClick={() => setDel(true)}>
                    {t('adm.d.delete')}
                  </button>
                ) : (
                  <div className="adm-delete">
                    <p>{t('adm.d.deleteNote')}</p>
                    <label>
                      <span>{t('adm.d.deleteType')}</span>
                      <input type="email" dir="ltr" value={confirm} onChange={(e) => setConfirm(e.target.value)} placeholder={user.email} autoComplete="off" />
                    </label>
                    <Button
                      danger
                      variant="filled"
                      size="md"
                      disabled={busy || confirm.trim().toLowerCase() !== (user.email || '').toLowerCase()}
                      onClick={() => act(() => rpc('admin_delete_user', { u: user.id, confirm_email: confirm }), onClose)}
                    >
                      {t('adm.d.deleteGo')}
                    </Button>
                  </div>
                )}
              </div>
            </>
          )}

          {d?.log?.length > 0 && (
            <>
              <h4 className="adm-group-head">{t('adm.d.log')}</h4>
              <ul className="adm-list adm-recent">
                {d.log.map((l, i) => (
                  <li key={i}>
                    <span>
                      {t(`adm.l.${l.action}`)}
                      {l.details?.plan ? ` · ${t(`adm.plan.${l.details.plan}`)}` : ''}
                    </span>
                    <span className="adm-muted">{f.ago(l.at)}</span>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      </aside>
    </div>
  );
}

function Log({ log, users }) {
  const { t } = useLanguage();
  const f = useFormat();
  const byId = useMemo(() => Object.fromEntries(users.map((u) => [u.id, u])), [users]);
  if (!log.length) return <p className="adm-empty">{t('adm.l.none')}</p>;
  return (
    <ul className="adm-list adm-recent adm-log">
      {log.map((l, i) => (
        <li key={i}>
          <span>
            <strong>{t(`adm.l.${l.action}`)}</strong>
            {l.details?.plan ? ` · ${t(`adm.plan.${l.details.plan}`)}` : ''}
            <span className="adm-muted" dir="ltr">
              {' '}
              {byId[l.target]?.email ?? l.details?.email ?? ''}
            </span>
          </span>
          <span className="adm-muted">
            <span dir="ltr">{l.admin}</span> · {f.date(l.at)} {f.time(l.at)}
          </span>
        </li>
      ))}
    </ul>
  );
}

// ---------------------------------------------------------------------------
export default function AdminPage({ onBack }) {
  const { t, lang } = useLanguage();
  useTheme();
  const cloud = useCloud();
  const f = useFormat();
  const signedIn = !!cloud.email;
  const [tab, setTab] = useState('overview');
  const [state, setState] = useState({ busy: false, o: null, users: [], log: [], me: null, err: null, at: null });
  const [open, setOpen] = useState(null);
  const dir = lang === 'he' ? 'rtl' : 'ltr';

  useEffect(() => {
    document.title = 'DudeStar · Admin';
  }, []);

  const load = useCallback(async () => {
    setState((s) => ({ ...s, busy: true, err: null }));
    try {
      const sb = await client();
      const { data: sess } = await sb.auth.getSession();
      const [o, users, log] = await Promise.all([rpc('admin_overview'), rpc('admin_users'), rpc('admin_log')]);
      setState({ busy: false, o, users: users ?? [], log: log ?? [], me: sess?.session?.user?.id ?? null, err: null, at: Date.now() });
    } catch (e) {
      setState((s) => ({ ...s, busy: false, err: { kind: errKind(e), msg: e?.message || '' } }));
    }
  }, []);

  useEffect(() => {
    if (signedIn) load();
  }, [signedIn, load]);

  const openUser = useMemo(() => (open ? state.users.find((u) => u.id === open) ?? null : null), [open, state.users]);

  let body;
  if (!signedIn)
    body = (
      <div className="adm-card adm-gate">
        <p>{t('adm.signIn')}</p>
        <Button variant="filled" size="lg" onClick={onBack}>
          {t('adm.openApp')}
        </Button>
      </div>
    );
  else if (state.err)
    body = (
      <div className="adm-card adm-gate">
        <p>
          {state.err.kind === 'notAdmin'
            ? t('adm.notAdmin', { email: cloud.email })
            : state.err.kind === 'setup'
              ? t('adm.setup')
              : state.err.kind === 'offline'
                ? t('adm.offline')
                : t('adm.error', { msg: state.err.msg })}
        </p>
        {state.err.kind !== 'notAdmin' && <Button onClick={load}>{t('adm.refresh')}</Button>}
      </div>
    );
  else if (!state.o) body = <p className="adm-empty">{t('adm.loading')}</p>;
  else
    body = (
      <>
        {tab === 'overview' && <Overview o={state.o} />}
        {tab === 'users' && <Users users={state.users} meId={state.me} onOpen={(u) => setOpen(u.id)} />}
        {tab === 'log' && <Log log={state.log} users={state.users} />}
      </>
    );

  return (
    <div className="adm" dir={dir}>
      <header className="adm-top">
        <button type="button" className="adm-back" onClick={onBack} aria-label={t('adm.back')}>
          <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
            <path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
        <div className="adm-top-title">
          <h1>{t('adm.title')}</h1>
          {state.at && <span className="adm-sub">{t('adm.updated', { time: f.time(state.at) })}</span>}
        </div>
        {signedIn && (
          <Button size="sm" onClick={load} disabled={state.busy}>
            {state.busy ? t('adm.loading') : t('adm.refresh')}
          </Button>
        )}
      </header>
      {signedIn && state.o && !state.err && (
        <Segmented
          className="adm-tabs"
          value={tab}
          onChange={setTab}
          options={[
            { value: 'overview', label: t('adm.tab.overview') },
            { value: 'users', label: t('adm.tab.users') + ` (${state.users.length})` },
            { value: 'log', label: t('adm.tab.log') },
          ]}
        />
      )}
      <main className="adm-main">{body}</main>
      {openUser && <UserSheet user={openUser} meId={state.me} onClose={() => setOpen(null)} onChanged={load} />}
    </div>
  );
}
