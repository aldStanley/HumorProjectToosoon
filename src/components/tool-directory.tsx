import Link from 'next/link'
import type { HumorFlavor } from './humor-flavor-picker'
import { ADVANCED_FLAVOR_TOOLS, getToolHref, type ToolWorkflow } from '@/utils/tool-workflows'

const GLOBAL_VIEWS: { name: string; href: string; blurb: string }[] = [
  {
    name: 'Run archive',
    href: '/runs',
    blurb: 'All runs, all flavors, forward and reverse.',
  },
  {
    name: 'Daily jokes',
    href: '/daily-jokes',
    blurb: 'The daily joke feed.',
  },
  {
    name: 'Sidechat event clusters',
    href: '/sidechat-events',
    blurb: 'Recent Sidechat posts grouped by the specific event behind each one.',
  },
  {
    name: 'Sidechat topics',
    href: '/sidechat-topics',
    blurb: 'Recent Sidechat posts compared against the Student Brain\'s own topics.',
  },
  {
    name: 'Find Meme for Columbia Context',
    href: '/find-meme',
    blurb: 'Describe a moment, get the 3 best-fit meme templates with jokes.',
  },
]

export default function ToolDirectory({ selected, workflow }: {
  selected: HumorFlavor | null
  workflow: ToolWorkflow
}) {
  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2">
        {workflow.tools.map((tool) => {
          const href = getToolHref(tool, selected?.id)
          if (!href) return null
          const recommended = workflow.id === 'image-first' && tool.name === 'Batch Runner'
          return (
            <Link key={tool.name} href={href} target="_blank" rel="noreferrer"
              className={`group rounded-2xl border p-6 transition hover:shadow-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[rgb(var(--accent-strong))] ${recommended ? 'border-[rgb(var(--primary))] bg-[rgb(var(--primary))] text-[rgb(var(--on-primary))] hover:bg-[rgb(var(--primary-deep))]' : 'border-[rgb(var(--primary)/0.3)] bg-[rgb(var(--panel))] hover:border-[rgb(var(--primary))]'}`}>
              <div className="flex items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2"><h2 className="text-xl font-semibold">{tool.name}</h2>
                  {recommended ? <span className="rounded-full bg-white/20 px-2.5 py-0.5 text-[11px] font-semibold">Recommended</span> : null}</div>
                <span aria-hidden="true" className={`text-xl ${recommended ? 'text-[rgb(var(--on-primary))]' : 'text-[rgb(var(--primary-deep))]'}`}>↗</span>
              </div>
              <p className={`mt-2 text-sm leading-relaxed ${recommended ? 'text-[rgb(var(--on-primary))]' : 'text-[rgb(var(--muted))]'}`}>{tool.blurb}</p>
              <span className={`mt-4 inline-block text-xs font-semibold ${recommended ? 'text-[rgb(var(--on-primary))]' : 'text-[rgb(var(--accent-strong))]'}`}>Open tool <span className="font-normal">· new tab</span></span>
            </Link>
          )
        })}
      </div>
      {selected && workflow.needsFlavor ? (
        <details className="rounded-xl border border-[rgb(var(--ink)/0.12)] p-4">
          <summary className="cursor-pointer text-sm font-semibold">More flavor tools</summary>
          <p className="mt-2 text-sm text-[rgb(var(--muted))]">Additional editors and utilities for {selected.slug}.</p>
          <div className="mt-3 flex flex-wrap gap-3">
            {ADVANCED_FLAVOR_TOOLS.map((tool) => (
              <Link key={tool.path} href={`/humor-flavor/${selected.id}/${tool.path}`} target="_blank" rel="noreferrer"
                className="rounded-lg border border-[rgb(var(--primary)/0.3)] px-3 py-2 text-sm font-semibold text-[rgb(var(--accent-strong))] hover:underline">{tool.name} ↗</Link>
            ))}
          </div>
        </details>
      ) : null}
    </div>
  )
}

export function GlobalViewsMenu() {
  return (
    <details className="rounded-xl border border-[rgb(var(--ink)/0.12)] bg-[rgb(var(--panel)/0.6)] p-4">
      <summary className="cursor-pointer text-sm font-semibold">Other tools</summary>
      <nav aria-label="Other tools" className="mt-3 grid gap-1 sm:grid-cols-2 lg:grid-cols-3">
      {GLOBAL_VIEWS.map((view) => (
        <Link
          key={view.href}
          href={view.href}
          target="_blank"
          rel="noreferrer"
          title={view.blurb}
          className="block rounded-md px-1.5 py-1 text-[13px] text-[rgb(var(--ink))] transition hover:bg-[rgb(var(--panel)/0.8)] hover:text-[rgb(var(--accent-strong))] dark:hover:bg-[rgb(var(--panel)/0.15)]"
        >
          {view.name}
        </Link>
      ))}
      </nav>
    </details>
  )
}
