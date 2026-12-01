'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import HumorFlavorPicker, { type HumorFlavor } from './humor-flavor-picker'
import ToolDirectory from './tool-directory'
import { getAvailableWorkflows, type ToolWorkflow } from '@/utils/tool-workflows'

type Step = 1 | 2 | 3
const STEP_LABELS = ['Flavor', 'Workflow', 'Tool']
const BACK_CLASS = 'rounded-lg border border-[rgb(var(--primary)/0.35)] px-4 py-2 text-sm font-semibold text-[rgb(var(--accent-strong))] hover:bg-[rgb(var(--primary)/0.08)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[rgb(var(--accent-strong))]'

export default function FlavorWorkbench({ flavors }: { flavors: HumorFlavor[] }) {
  const [selected, setSelected] = useState<HumorFlavor | null>(null)
  const [workflow, setWorkflow] = useState<ToolWorkflow | null>(null)
  const [step, setStep] = useState<Step>(1)
  const heading = useRef<HTMLHeadingElement>(null)
  const navigated = useRef(false)
  const available = getAvailableWorkflows(selected?.direction)

  useEffect(() => {
    if (!navigated.current) return
    heading.current?.focus({ preventScroll: true })
    heading.current?.scrollIntoView({ block: 'start' })
  }, [step])

  const goTo = (next: Step) => {
    navigated.current = true
    setStep(next)
  }
  const title = step === 1 ? 'Pick a humor flavor' : step === 2 ? 'Choose a workflow' : 'Pick a tool'
  const description = step === 1
    ? 'A flavor is a prompt pipeline that shapes how your jokes are made. Choose one to get started.'
    : step === 2
      ? 'What would you like to start with? These workflows are available for your selection.'
      : 'Choose what you want to do. Your tool opens in a new tab, so you can return here anytime.'

  return (
    <div className="rounded-3xl border border-[rgb(var(--primary)/0.25)] bg-[rgb(var(--panel)/0.85)] p-6 shadow-sm lg:p-8">
      <nav aria-label="Setup progress" className="mb-8">
        <ol className="flex flex-wrap items-center gap-3">
          {STEP_LABELS.map((label, index) => (
            <li key={label} aria-current={step === index + 1 ? 'step' : undefined} className="flex items-center gap-3">
              {index > 0 ? <span aria-hidden="true" className="text-[rgb(var(--muted))]">→</span> : null}
              <span className={`flex items-center gap-2 rounded-full px-3 py-2 text-sm font-semibold ${step === index + 1 ? 'bg-[rgb(var(--primary))] text-[rgb(var(--on-primary))]' : 'bg-[rgb(var(--primary)/0.08)] text-[rgb(var(--muted))]'}`}>
                <span aria-hidden="true">{index + 1}.</span> {label}
              </span>
            </li>
          ))}
        </ol>
      </nav>

      <header className="mb-7">
        <p className="mb-2 text-xs font-bold uppercase tracking-[0.2em] text-[rgb(var(--accent-strong))]">Step {step} of 3</p>
        <h1 ref={heading} tabIndex={-1} className="scroll-mt-6 text-3xl font-bold tracking-tight outline-none lg:text-4xl">{title}</h1>
        <p className="mt-3 max-w-3xl text-base leading-relaxed text-[rgb(var(--muted))]">{description}</p>
      </header>

      {step > 1 ? (
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[rgb(var(--primary)/0.08)] p-4">
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-wide text-[rgb(var(--muted))]">{workflow?.needsFlavor === false && step === 3 ? 'No flavor needed' : 'Selected flavor'}</p>
            {workflow?.needsFlavor === false && step === 3 ? <p className="mt-1 font-semibold">Campus Context</p> : <p className="mt-1 break-words font-semibold">{selected?.slug}</p>}
            {step === 3 && workflow ? <p className="mt-1 text-sm text-[rgb(var(--muted))]">{workflow.title} · {workflow.journey}</p> : null}
          </div>
          <button type="button" onClick={() => goTo(1)} className={BACK_CLASS}>Change flavor</button>
        </div>
      ) : null}

      {/* Keep the picker mounted so returning retains search, favorites and sort. */}
      <section hidden={step !== 1} aria-label="Choose a humor flavor">
        <HumorFlavorPicker flavors={flavors} selectedId={selected?.id ?? null} showHeading={false}
          onSelect={(flavor) => { setSelected(flavor); setWorkflow(null); goTo(2) }} />
        <div className="mt-6 border-t border-[rgb(var(--ink)/0.1)] pt-5">
          <button type="button" className="text-sm font-semibold text-[rgb(var(--accent-strong))] underline underline-offset-4"
            onClick={() => {
              const campus = getAvailableWorkflows().find((entry) => entry.id === 'campus-context')
              if (!campus) return
              setSelected(null); setWorkflow(campus); goTo(3)
            }}>Explore Campus Context without a flavor →</button>
        </div>
      </section>

      {step === 2 ? (
        <section aria-label="Available workflows" className="space-y-6">
          <div className="grid gap-4 lg:grid-cols-3">
            {available.map((entry) => (
              <button key={entry.id} type="button" onClick={() => { setWorkflow(entry); goTo(3) }}
                className="group flex flex-col rounded-2xl border border-[rgb(var(--primary)/0.3)] bg-[rgb(var(--panel))] p-6 text-left transition hover:border-[rgb(var(--primary))] hover:shadow-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[rgb(var(--accent-strong))]">
                <h2 className="text-2xl font-semibold">{entry.title}</h2>
                <p className="mt-2 text-sm font-semibold text-[rgb(var(--accent-strong))]">{entry.journey}</p>
                <p className="mt-3 flex-1 text-sm leading-relaxed text-[rgb(var(--muted))]">{entry.description}</p>
                <span className="mt-5 text-sm font-semibold text-[rgb(var(--accent-strong))]">Choose workflow <span aria-hidden="true">→</span></span>
              </button>
            ))}
          </div>
          <button type="button" onClick={() => goTo(1)} className={BACK_CLASS}>← Back to flavors</button>
        </section>
      ) : null}

      {step === 3 && workflow ? (
        <section aria-label="Available tools" className="space-y-6">
          <ToolDirectory selected={selected} workflow={workflow} />
          <div className="flex flex-wrap items-center gap-4">
            <button type="button" onClick={() => goTo(selected ? 2 : 1)} className={BACK_CLASS}>
              ← {selected ? 'Back to workflows' : 'Back to flavors'}
            </button>
            {selected && workflow.needsFlavor ? <Link href={`/humor-flavor/${selected.id}`} target="_blank" rel="noreferrer" className="text-sm font-semibold text-[rgb(var(--accent-strong))] underline underline-offset-4">Open flavor overview ↗</Link> : null}
          </div>
        </section>
      ) : null}
    </div>
  )
}
