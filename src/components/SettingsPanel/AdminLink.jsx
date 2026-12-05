import { useEffect, useState } from 'react';
import { useLanguage } from '../../i18n/LanguageContext';
import { useCloud } from '../../cloud/useCloud';

// Settings › Advanced (v1.0.341): a row to the admin screen — shown only
// when the server says this account is an admin (019_admin.sql).
export function AdminLink() {
  const { t } = useLanguage();
  const cloud = useCloud();
  const [admin, setAdmin] = useState(false);
  useEffect(() => {
    if (!cloud.email) return setAdmin(false);
    let live = true;
    import('../../cloud/cloudSync')
      .then(({ cloudClient }) => cloudClient().rpc('is_app_admin'))
      .then(({ data }) => live && setAdmin(data === true))
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [cloud.email]);
  if (!admin) return null;
  return (
    <a className="set-admin-row" href="/admin">
      <span className="set-admin-icon" aria-hidden="true">
        <svg viewBox="0 0 24 24" width="18" height="18">
          <path d="M4 20V10M10 20V4M16 20v-7M22 20H2" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
      </span>
      <span className="set-admin-text">
        <strong>{t('adm.row')}</strong>
        <span>{t('adm.rowSub')}</span>
      </span>
      <span className="set-admin-chev" aria-hidden="true">›</span>
    </a>
  );
}
