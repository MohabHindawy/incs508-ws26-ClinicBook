// Everything here is for demonstrating and grading. None of it is part of ClinicBook.
import { useState } from 'react'
import {
  ChevronDown, ChevronLeft, ChevronRight, CirclePlay, Clock, FastForward, Hourglass, KeyRound, Lock, Mail, RotateCcw, Send,
  Server, Wrench, X,
} from 'lucide-react'
import { advance, nextEventAt } from '../domain/clock.ts'
import { formatDateTimeInput, parseDateTimeInput } from '../domain/dates.ts'
import { DateTimeField } from './bits.tsx'
import { formatDate, formatTime } from '../domain/messages.ts'
import { DAY, HOUR, MINUTE } from '../domain/model.ts'
import { TOOL_PAGES, useApp } from './context.tsx'
import type { Page } from './context.tsx'
import { FEATURES, SCENARIOS } from './scenarios.ts'

const TOOL_ICONS: Partial<Record<Page, typeof Mail>> = {
  mail: Mail, medidesk: Server, release: Hourglass, sendlog: Send, roles: KeyRound, encryption: Lock,
}

export function DemoBar({ scenarioId, onScenario, onReset }: {
  scenarioId?: string; onScenario: (id: string) => void; onReset: () => void
}) {
  const { state, run, page, go, setNotice } = useApp()
  const [menu, setMenu] = useState<'time' | 'tools'>()
  // Until the user types, the box shows the current demo time.
  const [typed, setTyped] = useState<string>()
  const next = nextEventAt(state)
  const jumpText = typed ?? formatDateTimeInput(state.now)
  const jumpTo = parseDateTimeInput(jumpText)

  const move = (to: number) => {
    setNotice(undefined)
    run((s) => advance(s, to))
  }
  const toggle = (name: 'time' | 'tools') => setMenu((open) => (open === name ? undefined : name))
  const canJump = jumpTo !== undefined && jumpTo > state.now
  const jump = () => {
    if (!canJump) return
    move(jumpTo)
    setTyped(undefined)
    setMenu(undefined)
  }

  return (
    <div className="demo-bar" role="region" aria-label="Demo controls"
      onKeyDown={(e) => { if (e.key === 'Escape') setMenu(undefined) }}>
      <div className="demo-group">
        <span className="group-label"><CirclePlay size={13} />Requirement tests</span>
        <select aria-label="Test a requirement" value={scenarioId ?? ''} onChange={(e) => e.target.value && onScenario(e.target.value)}>
          <option value="">Test a requirement…</option>
          {Object.entries(FEATURES).map(([feature, name]) => (
            <optgroup key={feature} label={`${feature} · ${name}`}>
              {SCENARIOS.filter((s) => s.feature === feature).map((s) => (
                <option key={s.id} value={s.id}>{s.id} · {s.title}</option>
              ))}
            </optgroup>
          ))}
        </select>
      </div>

      <div className="demo-group" data-screen="P-SimulateTime">
        <span className="group-label"><Clock size={13} />Demo clock</span>
        <div className="row">
          <span className="now" title="Simulated time (P-SimulateTime, R21)">
            <b data-testid="clock">{formatDate(state.now, 'en').replace(/ \d{4}$/, '')}, {formatTime(state.now)}</b>
          </span>
          <button onClick={() => move(state.now + MINUTE)}>+1 min</button>
          <button onClick={() => next && move(next)} disabled={!next}
            title={next ? `Jump to ${formatDate(next, 'en')} ${formatTime(next)}` : 'No timed event is waiting'}>
            <FastForward size={15} />Next event
          </button>
          <div className="menu">
            <button onClick={() => toggle('time')} aria-expanded={menu === 'time'}>Change time<ChevronDown size={15} /></button>
            {menu === 'time' && (
              <div className="popover">
                <p className="popover-title">Skip ahead</p>
                <div className="row">
                  <button onClick={() => move(state.now + 15 * MINUTE)}>+15 min</button>
                  <button onClick={() => move(state.now + HOUR)}>+1 hour</button>
                  <button onClick={() => move(state.now + DAY)}>+1 day</button>
                </div>
                <div className="field">
                  Jump to a later time (day/month/year)
                  <DateTimeField testId="jump-input" label="Jump to a later time" value={jumpText} onChange={setTyped} onEnter={jump} />
                </div>
                <button className="primary" disabled={!canJump} onClick={jump}>Jump</button>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="demo-group demo-end">
        <span className="group-label"><Wrench size={13} />Inspect</span>
        <div className="row">
          <div className="menu">
            <button onClick={() => toggle('tools')} aria-expanded={menu === 'tools'}>Behind the scenes<ChevronDown size={15} /></button>
            {menu === 'tools' && (
              <div className="popover right">
                <p className="popover-title">Simulated systems</p>
                {TOOL_PAGES.map(([id, label]) => {
                  const Icon = TOOL_ICONS[id]!
                  return (
                    <button key={id} className={page === id ? 'item active' : 'item'}
                      onClick={() => { go(id); setMenu(undefined) }}><Icon size={16} />{label}</button>
                  )
                })}
              </div>
            )}
          </div>
          <button onClick={() => { setMenu(undefined); onReset() }}><RotateCcw size={15} />Reset</button>
        </div>
      </div>
    </div>
  )
}

export function StepsPanel({ scenarioId, onScenario, onClose }: {
  scenarioId: string; onScenario: (id: string) => void; onClose: () => void
}) {
  const index = SCENARIOS.findIndex((s) => s.id === scenarioId)
  const scenario = SCENARIOS[index]
  const previous = SCENARIOS[index - 1]
  const next = SCENARIOS[index + 1]
  return (
    <aside className="steps" aria-label="Test steps">
      <header>
        <h2>{scenario.id} · {scenario.title}</h2>
        <button className="link" onClick={onClose}><X size={15} />Close</button>
      </header>
      <ol>{scenario.steps.map((step) => <li key={step}>{step}</li>)}</ol>
      <p className="trace">SRS 6: {scenario.screens}</p>
      <div className="steps-nav">
        <button onClick={() => onScenario(scenario.id)}><RotateCcw size={15} />Restart</button>
        <div className="row">
          <button disabled={!previous} onClick={() => onScenario(previous.id)}><ChevronLeft size={15} />Previous</button>
          <button className="primary" disabled={!next} onClick={() => onScenario(next.id)}>
            {next ? `Next: ${next.id}` : 'Last one'}<ChevronRight size={15} />
          </button>
        </div>
      </div>
    </aside>
  )
}
