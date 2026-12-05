// Must stay the first import: per-profile localStorage (src/profile/).
import './profile/install.js'
import { StrictMode, useState, lazy, Suspense } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import './styles/liquid-glass.css'
import App from './App.jsx'
import { LanguageProvider } from './i18n/LanguageContext.jsx'
import { InstrumentProvider } from './instruments/InstrumentContext.jsx'
import { InfoTooltipsProvider } from './hooks/InfoTooltipsProvider.jsx'
import { unlockAudioContextOnFirstGesture } from './audio/audioContext.js'
import { installMicSessionGuard } from './audio/micSession.js'
import { captureInstallPrompt, detectPlatform } from './install/pwaInstall.js'
import { captureJoinCode } from './music/sheets/joinLink.js'
import { InstallPage } from './install/InstallPage.jsx'
import { startCloud } from './cloud/cloudState.js'
import { CloudPrompt } from './cloud/CloudPrompt.jsx'
import { PrivacyPage } from './privacy/PrivacyPage.jsx'
const AdminPage = lazy(() => import('./admin/AdminPage.jsx'))
import { installErrorLog } from './debug/errorLog.js'
import { ErrorBoundary } from './debug/ErrorBoundary.jsx'

// The browser's "install this app" event fires once, early: keep it for the
// Install buttons (install/pwaInstall.js).
// errors on this device, for Settings › Advanced (debug/errorLog.js)
installErrorLog()

captureInstallPrompt()
captureJoinCode()

// iOS: a 'playback' audio session (set by the Recorder) silences the mic —
// every getUserMedia switches it back first (audio/micSession.js).
installMicSessionGuard()

// See audioContext.js's own comment — iOS Safari needs an explicit unlock
// tied to the very first real touch/click the page receives, not just a
// later .resume() call from inside a note-playing handler.
unlockAudioContextOnFirstGesture()

// A new deploy must reach the user on their next visit, not the one after.
// The service worker (vite-plugin-pwa, skipWaiting + clientsClaim) serves the
// cached old build first and installs the new one in the background; when
// the new one takes over, reload once so the page actually runs it. Also
// look for a new deploy whenever the app comes back to the foreground (a
// PWA on a phone/tablet is rarely reloaded otherwise).
if ('serviceWorker' in navigator) {
  const hadController = !!navigator.serviceWorker.controller
  let reloading = false
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hadController || reloading) return
    reloading = true
    window.location.reload()
  })
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible') return
    navigator.serviceWorker.getRegistration().then((r) => r?.update()).catch(() => {})
  })
}

// /install = the install guide instead of the app (install/InstallPage.jsx).
// On iPhone / iPad "Add to Home Screen" may bookmark the CURRENT address, so
// the address is set back to "/" at once (the guide stays on screen) — the
// icon then opens the app, not this page.
const startOnInstall = /^\/install\/?$/.test(window.location.pathname)
if (startOnInstall && detectPlatform().startsWith('ios')) window.history.replaceState(null, '', '/')

// Sync with the user's account (cloud/): only loads when this profile is
// linked, or when the Google sign-in redirect comes back.
startCloud()

// /privacy = the privacy policy (privacy/PrivacyPage.jsx); Back -> the app.
const startOnPrivacy = /^\/privacy\/?$/.test(window.location.pathname)
// /admin = the management screen (admin/AdminPage.jsx, its own chunk; the
// server refuses everything unless the account is in app_admins).
const startOnAdmin = /^\/admin\/?$/.test(window.location.pathname)

function Root() {
  const [install, setInstall] = useState(startOnInstall)
  const [privacy, setPrivacy] = useState(startOnPrivacy)
  const [admin, setAdmin] = useState(startOnAdmin)
  if (admin)
    return (
      <Suspense fallback={null}>
        <AdminPage
          onBack={() => {
            window.history.replaceState(null, '', '/')
            setAdmin(false)
          }}
        />
      </Suspense>
    )
  if (privacy)
    return (
      <PrivacyPage
        onBack={() => {
          window.history.replaceState(null, '', '/')
          setPrivacy(false)
        }}
      />
    )
  if (install)
    return (
      <InstallPage
        onOpen={() => {
          window.history.replaceState(null, '', '/')
          setInstall(false)
        }}
      />
    )
  return (
    <InstrumentProvider>
      <InfoTooltipsProvider>
        <App />
        <CloudPrompt />
      </InfoTooltipsProvider>
    </InstrumentProvider>
  )
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <LanguageProvider>
      <ErrorBoundary>
        <Root />
      </ErrorBoundary>
    </LanguageProvider>
  </StrictMode>,
)
