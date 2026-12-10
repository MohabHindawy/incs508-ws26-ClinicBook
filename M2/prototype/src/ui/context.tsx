// App-wide state: the simulated world, the signed-in user and the open page.
import { createContext, useContext, useEffect, useRef } from 'react'
import type { ReactNode } from 'react'
import type { Appointment, Lang, Result, State, Text, User } from '../domain/model.ts'

export type Page =
  | 'home' | 'book' | 'mine' | 'waitlist' | 'offer' | 'help' | 'privacy' | 'schedule'
  | 'mail' | 'sendlog' | 'roles' | 'encryption' | 'medidesk' | 'release'

/** Pages that look inside the simulated systems. They are not part of ClinicBook itself. */
export const TOOL_PAGES: [Page, string][] = [
  ['mail', 'Mail server'], ['medidesk', 'MediDesk'], ['release', 'Slot release'], ['sendlog', 'Reminder send log'],
  ['roles', 'Roles and access'], ['encryption', 'Encryption'],
]

/** How long a pop-up message stays before it closes by itself. */
export const NOTICE_MS = 8000

export interface Notice {
  tone: 'ok' | 'error'
  text: string
  screen?: string
}

/** What a link was asking for when it sent the visitor to the University sign-on. */
export interface LoginTarget {
  page: Page
  apptId?: string
  offerToken?: string
}

export interface App {
  state: State
  /** Runs a domain function on a copy of the world, then renders the new world. */
  run: <T>(change: (draft: State) => T) => T
  user?: User
  page: Page
  go: (page: Page) => void
  /** Opens the University sign-in. After it, the app continues to `then`. */
  requireLogin: (then?: LoginTarget) => void
  signInAs: (userId: string, page?: Page) => void
  signOut: () => void
  lang: Lang
  setLang: (lang: Lang) => void
  tr: (en: string, de: string) => string
  say: (text: Text) => string
  notice?: Notice
  setNotice: (notice?: Notice) => void
  /** Shows a failed result as a message. Returns true when the result succeeded. */
  report: <T>(result: Result<T>, success?: string) => boolean
  /** R20: the result of the last offer accepted after sign-on. */
  offer?: Result<Appointment>
  focusAppt?: string
  setFocusAppt: (id?: string) => void
}

export const AppContext = createContext<App | null>(null)

export function useApp(): App {
  const app = useContext(AppContext)
  if (!app) throw new Error('AppContext missing')
  return app
}

/** The small prototype ID that ties a screen to SRS 6. */
export const Trace = ({ id, reqs }: { id: string; reqs: string }) => (
  <span className="trace" title="Prototype ID and requirement from SRS 6">{id} · {reqs}</span>
)

/** Every demonstrable screen carries its SRS 6 prototype ID and requirement IDs. */
export function Screen({ id, reqs, title, intro, actions, children }: {
  id: string; reqs: string; title: string; intro?: ReactNode; actions?: ReactNode; children: ReactNode
}) {
  return (
    <section className="screen" id={id} data-screen={id}>
      <header className="screen-head">
        <div>
          <h2>{title}</h2>
          {intro && <p className="intro">{intro}</p>}
        </div>
        <div className="head-side">
          <Trace id={id} reqs={reqs} />
          {actions}
        </div>
      </header>
      {children}
    </section>
  )
}

/** A native modal dialog, so a task opens where the user is and keeps focus until it is done. */
export function Modal({ onClose, children, className }: { onClose: () => void; children: ReactNode; className?: string }) {
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    if (!dialog.current?.open) dialog.current?.showModal()
  }, [])
  return (
    <dialog ref={dialog} className={`modal ${className ?? ''}`}
      onCancel={(event) => { event.preventDefault(); onClose() }}>
      {children}
    </dialog>
  )
}
