// Registration is required (user's call 2026-11-30, a step toward a
// commercial app): everyone signs in or opens an account — new people at the
// END of the first run (after they've seen what the app will do for them,
// as Apple recommends: ask for an account only once there is a reason), and
// people who already used the app without one (every local profile) the
// next time they open it. Their device data moves into the account
// (cloudSync link(): upload / adopt / the Account | Device choice).
//
// Not a lock: the app is a PWA and its data lives on the device, so this
// only gates the UI. Anything paid later must be checked on the server.
import { useEffect, useState } from 'react';
import { useLanguage } from '../i18n/LanguageContext';
import { getLink, loadCloud, signingKey } from './cloudState';
import { useCloud } from './useCloud';
import { EmailAuth } from './EmailAuth';
import { GoogleG } from './CloudField';
import { detectPlatform } from '../install/pwaInstall';
import { AppLogo } from '../components/AppLogo/AppLogo';
import { ProfileChip } from '../profile/ProfileChip';
import '../components/Onboarding/Onboarding.css';
import './Cloud.css';

/** Test runs (smoke test) only — the gate is UI, not security. */
const GATE_OFF_KEY = 'dudestar-gate-off';

function gateOff() {
  try {
    return localStorage.getItem(GATE_OFF_KEY) === '1';
  } catch {
    return false;
  }
}

function useOnline() {
  const [online, setOnline] = useState(() => (typeof navigator === 'undefined' ? true : navigator.onLine !== false));
  useEffect(() => {
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    return () => {
      window.removeEventListener('online', on);
      window.removeEventListener('offline', off);
    };
  }, []);
  return online;
}

/** This profile is linked to an account (offline / a sync error still count). */
export function useLinked() {
  const cloud = useCloud();
  return !!getLink() && cloud.status !== 'signedOut';
}

/** The app should ask for an account now. Offline it never does: nobody can
    sign up without a connection, and a musician at a gig must not be locked
    out of his charts — the gate comes back once the device is online. */
export function useNeedsAccount() {
  const linked = useLinked();
  const online = useOnline();
  return !linked && online && !gateOff();
}

/** The sign-in / sign-up content: used as the first run's last step and by
    the full-screen gate. `kind` = 'new' (end of the first run) | 'signin' ("Already have an
    account?" on its first screen) | 'existing' (the gate). */
export function AccountPanel({ kind = 'new' }) {
  const { t } = useLanguage();
  const cloud = useCloud();
  const link = getLink();
  let returning = false;
  try {
    returning = !!localStorage.getItem(signingKey());
  } catch {
    /* ignore */
  }
  const expired = !!link?.email && cloud.status === 'signedOut';
  const inApp = /inapp/.test(detectPlatform());

  if (returning && cloud.status !== 'error') {
    return (
      <div className="acct-wait" role="status">
        <span className="acct-spin" aria-hidden="true" />
        {t('gate.signingIn')}
      </div>
    );
  }

  const KEY = { new: 'gate.new', signin: 'gate.signin', existing: 'gate.' };
  const k = KEY[kind] ?? KEY.existing;
  const title = expired ? t('gate.againTitle') : t(k + (kind === 'existing' ? 'title' : 'Title'));
  const lead = expired ? t('cloud.expired', { email: link.email }) : t(k + (kind === 'existing' ? 'lead' : 'Lead'));

  return (
    <div className="acct-panel">
      <div className="onb-logo">
        <AppLogo size={56} />
      </div>
      <h1>{title}</h1>
      <p className="onb-lead">{lead}</p>
      {cloud.error === 'signin' && <p className="cloud-form-error">{t('cloud.errorSignin')}</p>}
      <EmailAuth />
      {inApp ? (
        <p className="cloud-inapp">{t(/^ios/.test(detectPlatform()) ? 'cloud.inAppIos' : 'cloud.inAppAndroid')}</p>
      ) : (
        <div className="cloud-alt acct-alt">
          <span>{t('cloud.orGoogle')}</span>
          <button type="button" className="settings-install-btn cloud-google" onClick={() => loadCloud().then((m) => m.signIn())}>
            <GoogleG />
            {t('cloud.google')}
          </button>
        </div>
      )}
      <a className="cloud-privacy acct-privacy" href="/privacy">
        {t('cloud.privacy')}
      </a>
    </div>
  );
}

/** Full screen, in place of the app, until this profile has an account. */
export function AccountGate() {
  const { lang } = useLanguage();
  useEffect(() => {
    // A Google sign-in that comes back here, or a session kept on the
    // device: let the sync module finish what it started.
    loadCloud().then((m) => m.boot()).catch(() => {});
  }, []);
  return (
    <div className="onb acct-gate" dir={lang === 'he' ? 'rtl' : 'ltr'}>
      <div className="onb-card">
        <div className="acct-top">
          <ProfileChip compact />
        </div>
        <div className="onb-body">
          <AccountPanel kind="existing" />
        </div>
      </div>
    </div>
  );
}
