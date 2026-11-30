// Tell the app's owner when someone opens a DudeStar account (v1.0.310,
// user's request). The app calls this right after a profile links to an
// account (cloudSync link()); only a NEW account (created in the last 2 h)
// sends anything, so signing in on another device stays quiet.
//
//   POST /api/notify-signup   Authorization: Bearer <Supabase access token>
//   GET  /api/notify-signup   -> {email, push} = which channels are set up
//
// Vercel env vars (set by the owner, never in the repo):
//   SMTP_PASS          a Gmail app password for SMTP_USER  -> email
//   SMTP_USER          default dudestar365@gmail.com
//   NOTIFY_TO          where the email goes (default SMTP_USER)
//   NOTIFY_NTFY_TOPIC  an ntfy.sh topic -> a push on the phone (ntfy app)
import nodemailer from 'nodemailer';

const SUPABASE_URL = 'https://fcisgnpdpjgayptiurkc.supabase.co';
const SUPABASE_KEY = 'sb_publishable_TTarlNoOKBeFrNtXCc3vOg_stxjawpg';
const NEW_MS = 2 * 60 * 60 * 1000;
const sent = new Set(); // per warm instance: a retry of the same user stays quiet

async function userOf(token) {
  if (!token) return null;
  const r = await fetch(SUPABASE_URL + '/auth/v1/user', { headers: { apikey: SUPABASE_KEY, authorization: 'Bearer ' + token } });
  if (!r.ok) return null;
  const u = await r.json().catch(() => null);
  return u?.id ? u : null;
}

const clean = (s, n = 120) => String(s ?? '').replace(/[\u0000-\u001f<>]/g, ' ').slice(0, n);

export default async function handler(req, res) {
  const user0 = process.env.SMTP_USER || 'dudestar365@gmail.com';
  const pass = process.env.SMTP_PASS;
  const topic = process.env.NOTIFY_NTFY_TOPIC;
  if (req.method === 'GET') return res.status(200).json({ email: !!pass, push: !!topic });
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });

  const token = String(req.headers.authorization || '').replace(/^Bearer\s+/i, '');
  const user = await userOf(token).catch(() => null);
  if (!user) return res.status(401).json({ error: 'sign in' });
  const created = Date.parse(user.created_at || '');
  if (!(Date.now() - created < NEW_MS)) return res.status(200).json({ sent: false, reason: 'existing' });
  if (sent.has(user.id)) return res.status(200).json({ sent: false, reason: 'repeat' });
  sent.add(user.id);

  const meta = user.user_metadata || {};
  const email = clean(user.email);
  const name = clean(meta.full_name || meta.name || '');
  const provider = clean(user.app_metadata?.provider || 'email', 20);
  const when = new Date(created).toLocaleString('he-IL', { timeZone: 'Asia/Jerusalem' });
  const lang = clean(req.headers['accept-language'] || '', 40).split(',')[0];
  const lines = [
    `New DudeStar account / נרשם משתמש חדש`,
    '',
    `Email: ${email}`,
    name ? `Name: ${name}` : null,
    `Signed up with: ${provider === 'google' ? 'Google' : 'email + password'}`,
    `When: ${when}`,
    lang ? `Device language: ${lang}` : null,
  ].filter((l) => l !== null);

  const jobs = [];
  if (pass) {
    const mail = nodemailer.createTransport({ host: 'smtp.gmail.com', port: 465, secure: true, auth: { user: user0, pass } });
    jobs.push(
      mail.sendMail({
        from: `DudeStar <${user0}>`,
        to: process.env.NOTIFY_TO || user0,
        subject: `DudeStar: new account — ${name || email}`,
        text: lines.join('\n'),
      }),
    );
  }
  if (topic) {
    jobs.push(
      fetch('https://ntfy.sh/' + encodeURIComponent(topic), {
        method: 'POST',
        headers: { Title: 'DudeStar: new account', Tags: 'tada' },
        body: [name, email, provider === 'google' ? 'Google' : 'email'].filter(Boolean).join(' · '),
      }),
    );
  }
  const out = await Promise.allSettled(jobs);
  const failed = out.filter((o) => o.status === 'rejected').map((o) => clean(o.reason?.message, 200));
  if (failed.length) console.error('notify-signup', failed);
  return res.status(200).json({ sent: out.length - failed.length, setup: !jobs.length });
}
