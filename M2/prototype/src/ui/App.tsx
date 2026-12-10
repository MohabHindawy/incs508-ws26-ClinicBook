import { useEffect, useRef, useState } from 'react'
import {
  ArrowLeft, CalendarDays, CalendarPlus, CircleCheck, CircleHelp, CircleX, Hourglass, LayoutList, LogIn, LogOut,
  RefreshCwOff, ShieldCheck, TriangleAlert, X,
} from 'lucide-react'
import { signIn } from '../domain/booking.ts'
import { userById } from '../domain/model.ts'
import type { Appointment, Lang, Result, Role, State, Text } from '../domain/model.ts'
import { acceptOffer } from '../domain/waitlist.ts'
import { Avatar, ROLE_NAMES } from './bits.tsx'
import { Logo } from './brand.tsx'
import { AppContext, NOTICE_MS, TOOL_PAGES, Trace, useApp } from './context.tsx'
import type { App as AppApi, LoginTarget, Notice, Page } from './context.tsx'
import { DemoBar, StepsPanel } from './DemoControls.tsx'
import { BookPage, HelpPage, HomePage, MyAppointmentsPage, PrivacyPage, SsoDialog } from './PatientScreens.tsx'
import { demoWorld, SCENARIOS, worldFor } from './scenarios.ts'
import { SchedulePage } from './StaffScreens.tsx'
import { EncryptionPage, MailPage, MediDeskPage, RolesPage, SendLogPage } from './SystemScreens.tsx'
import { AcceptPage, ReleasePage, WaitlistPage } from './WaitlistScreens.tsx'

const homeFor = (role?: Role): Page => (!role ? 'home' : role === 'patient' ? 'mine' : 'schedule')

export function App() {
  const world = useRef<State | null>(null)
  world.current ??= demoWorld()
  const [state, setState] = useState<State>(world.current)
  const [userId, setUserId] = useState<string>()
  const [page, setPage] = useState<Page>('home')
  const [guestLang, setGuestLang] = useState<Lang>('en')
  const [notice, setNotice] = useState<Notice>()
  const [focusAppt, setFocusAppt] = useState<string>()
  const [sso, setSso] = useState<{ then?: LoginTarget }>()
  const [offer, setOffer] = useState<Result<Appointment>>()
  const [scenarioId, setScenarioId] = useState<string>()
  const [stepsOpen, setStepsOpen] = useState(false)
  // Remounts the open page when a demo is loaded or reset, so no half-finished form survives.
  const [round, setRound] = useState(0)

  // Each new message restarts the timer. The R15 and R26 banners are not pop-ups and stay put.
  useEffect(() => {
    if (!notice) return
    const timer = setTimeout(() => setNotice(undefined), NOTICE_MS)
    return () => clearTimeout(timer)
  }, [notice])

  const run = <T,>(change: (draft: State) => T): T => {
    const draft = structuredClone(world.current!)
    const out = change(draft)
    world.current = draft
    setState(draft)
    return out
  }

  const lang: Lang = userId ? state.languages[userId] : guestLang
  const tr = (en: string, de: string) => (lang === 'de' ? de : en)
  const say = (text: Text) => text[lang]

  const go = (next: Page) => {
    setNotice(undefined)
    setPage(next)
    window.scrollTo({ top: 0 })
  }

  const signInAs = (id: string, next?: Page) => {
    const result = signIn(id)
    if (!result.ok) {
      setNotice({ tone: 'error', text: result.message[lang], screen: 'P-Login' })
      return
    }
    setFocusAppt(sso?.then?.apptId)
    setUserId(id)
    setSso(undefined)
    const token = sso?.then?.offerToken
    // R20: the Accept link takes effect only now, for the person who has just signed in.
    if (token) setOffer(run((s) => acceptOffer(s, id, token)))
    go(next ?? sso?.then?.page ?? homeFor(result.value.role))
  }

  const api: AppApi = {
    state, run, page, go, lang, tr, say, notice, setNotice, focusAppt, setFocusAppt, signInAs, offer,
    user: userId ? userById(userId) : undefined,
    requireLogin: (then) => {
      setNotice(undefined)
      setSso({ then })
    },
    signOut: () => {
      setUserId(undefined)
      setFocusAppt(undefined)
      go('home')
    },
    setLang: (next) => (userId ? run((s) => { s.languages[userId] = next }) : setGuestLang(next)),
    report: <T,>(result: Result<T>, success?: string) => {
      if (result.ok) setNotice(success ? { tone: 'ok', text: success } : undefined)
      else {
        setNotice({
          tone: 'error', text: result.message[lang],
          screen: result.code === 'ACCESS_DENIED' ? 'P-AccessDenied' : undefined,
        })
      }
      return result.ok
    },
  }

  const startOver = (nextWorld: State, nextUser: string | undefined, nextPage: Page) => {
    world.current = nextWorld
    setState(nextWorld)
    setUserId(nextUser)
    setFocusAppt(undefined)
    setSso(undefined)
    setRound((n) => n + 1)
    go(nextPage)
  }

  const loadScenario = (id: string) => {
    const scenario = SCENARIOS.find((s) => s.id === id)!
    startOver(worldFor(scenario), scenario.user, scenario.page)
    setScenarioId(id)
    setStepsOpen(true)
  }

  const reset = () => {
    startOver(demoWorld(), undefined, 'home')
    setScenarioId(undefined)
    setStepsOpen(false)
  }

  const tool = TOOL_PAGES.some(([id]) => id === page)
  const showSteps = stepsOpen && scenarioId !== undefined

  return (
    <AppContext.Provider value={api}>
      <DemoBar scenarioId={scenarioId} onScenario={loadScenario} onReset={reset} />
      <div className={showSteps ? 'stage with-steps' : 'stage'}>
        {showSteps && <StepsPanel scenarioId={scenarioId} onScenario={loadScenario} onClose={() => setStepsOpen(false)} />}
        <div className={tool ? 'surface tool' : 'surface'}>
          {tool ? <ToolHeader /> : <AppHeader />}
          <main>
            <SyncBanner />
            <CurrentPage key={round} />
          </main>
          {!tool && (
            <footer>
              <button className="link" onClick={() => go('help')}><CircleHelp size={16} />{tr('Help', 'Hilfe')}</button>
              <button className="link" onClick={() => go('privacy')}><ShieldCheck size={16} />{tr('Privacy notice', 'Datenschutzhinweis')}</button>
              <span>{tr('University Health Center, Berlin · Prototype with demo data', 'Universitäts-Gesundheitszentrum, Berlin · Prototyp mit Demodaten')}</span>
            </footer>
          )}
        </div>
      </div>
      <Toast />
      {sso && <SsoDialog onCancel={() => setSso(undefined)} />}
    </AppContext.Provider>
  )
}

function CurrentPage() {
  const { page, user } = useApp()
  if (page === 'mail') return <MailPage />
  if (page === 'sendlog') return <SendLogPage />
  if (page === 'roles') return <RolesPage />
  if (page === 'encryption') return <EncryptionPage />
  if (page === 'medidesk') return <MediDeskPage />
  if (page === 'release') return <ReleasePage />
  if (page === 'help') return <HelpPage />
  if (page === 'privacy') return <PrivacyPage />
  if (!user) return <HomePage />
  if (page === 'offer') return <AcceptPage />
  if (page === 'book' && (user.role === 'patient' || user.role === 'receptionist')) return <BookPage key={user.id} />
  if (page === 'waitlist' && (user.role === 'patient' || user.role === 'receptionist')) return <WaitlistPage key={user.id} />
  if (user.role === 'patient') return <MyAppointmentsPage />
  return <SchedulePage key={user.id} />
}

function AppHeader() {
  const { user, page, go, tr, say, lang, setLang, requireLogin, signOut } = useApp()
  const links: [Page, string, typeof Hourglass][] = []
  if (user?.role === 'patient') {
    links.push(['mine', tr('My appointments', 'Meine Termine'), CalendarDays],
      ['book', tr('Book appointment', 'Termin buchen'), CalendarPlus], ['waitlist', tr('Waitlist', 'Warteliste'), Hourglass])
  } else if (user) {
    links.push(['schedule', tr('Schedule', 'Terminplan'), LayoutList])
    if (user.role === 'receptionist') {
      links.push(['book', tr('Book for a patient', 'Für Patient buchen'), CalendarPlus],
        ['waitlist', tr('Waitlist', 'Warteliste'), Hourglass])
    }
  }
  return (
    <header className="app-head">
      <button className="brand" aria-label={tr('ClinicBook home', 'ClinicBook Startseite')} onClick={() => go(homeFor(user?.role))}>
        <Logo tagline={tr('University Health Center', 'Universitäts-Gesundheitszentrum')} />
      </button>
      {links.length > 0 && (
        <nav aria-label="ClinicBook">
          {links.map(([id, label, Icon]) => (
            <button key={id} className={page === id ? 'tab active' : 'tab'} aria-current={page === id ? 'page' : undefined}
              onClick={() => go(id)}><Icon size={18} />{label}</button>
          ))}
        </nav>
      )}
      <div className="session">
        <div className="segmented" role="group" aria-label={tr('Language', 'Sprache')}>
          {(['en', 'de'] as Lang[]).map((code) => (
            <button key={code} aria-label={code === 'en' ? 'English' : 'Deutsch'} aria-pressed={lang === code}
              onClick={() => setLang(code)}>{code.toUpperCase()}</button>
          ))}
        </div>
        {user ? (
          <div className="account">
            <Avatar name={user.name} />
            <span className="who">{user.name}<small>{say(ROLE_NAMES[user.role])}</small></span>
            <button className="quiet" onClick={signOut}><LogOut size={16} />{tr('Sign out', 'Abmelden')}</button>
          </div>
        ) : (
          <button onClick={() => requireLogin()}><LogIn size={16} />{tr('Sign in', 'Anmelden')}</button>
        )}
      </div>
    </header>
  )
}

function ToolHeader() {
  const { page, user, go } = useApp()
  return (
    <header className="tool-head">
      <div>
        <b>Behind the scenes: {TOOL_PAGES.find(([id]) => id === page)?.[1]}</b>
        <small>A view into a simulated system. ClinicBook users do not see this page.</small>
      </div>
      <button className="primary" onClick={() => go(homeFor(user?.role))}><ArrowLeft size={16} />Back to ClinicBook</button>
    </header>
  )
}

/** R15 and R26: reception sees synchronisation errors and conflict alerts on every page. */
function SyncBanner() {
  const { user, state, run, tr, say, page, go } = useApp()
  if (user?.role !== 'receptionist') return null
  const alerts = state.alerts.filter((a) => !a.dismissed)
  return (
    <>
      {state.sync.errorShown && (
        <div className="banner error" role="alert" data-screen="P-SyncError">
          <RefreshCwOff size={20} />
          <span>{tr(
            `Synchronisation with MediDesk is failing. ${state.sync.pending.length} change(s) are waiting. ClinicBook keeps retrying.`,
            `Die Synchronisation mit MediDesk schlägt fehl. ${state.sync.pending.length} Änderung(en) warten. ClinicBook versucht es weiter.`,
          )}</span>
          <Trace id="P-SyncError" reqs="R15, R27" />
        </div>
      )}
      {alerts.map((alert) => (
        <div className="banner warn" role="alert" key={alert.id} data-screen="P-Conflict">
          <TriangleAlert size={20} />
          <span>{say(alert.message)}</span>
          <Trace id="P-Conflict" reqs="R26" />
          {page !== 'schedule' && <button onClick={() => go('schedule')}>{tr('Open schedule', 'Terminplan öffnen')}</button>}
          <button onClick={() => run((s) => { s.alerts.find((a) => a.id === alert.id)!.dismissed = true })}>
            {tr('Done', 'Erledigt')}
          </button>
        </div>
      ))}
    </>
  )
}

/** The result of the last action, fixed to the bottom of the window so it is never off screen. */
function Toast() {
  const { notice, setNotice, tr } = useApp()
  return (
    <div className="toast-area" aria-live="polite">
      {notice && notice.screen !== 'P-Login' && (
        <div className={`toast ${notice.tone}`} role="status" data-screen={notice.screen}>
          {notice.tone === 'ok' ? <CircleCheck size={22} /> : <CircleX size={22} />}
          <span>{notice.text}{notice.screen && <> <span className="trace">{notice.screen}</span></>}</span>
          <button onClick={() => setNotice(undefined)}><X size={16} />{tr('Close', 'Schließen')}</button>
        </div>
      )}
    </div>
  )
}
